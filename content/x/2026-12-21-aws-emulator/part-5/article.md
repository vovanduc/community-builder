---
channel: X Article (@leebin89)
source: ../../../drafts/2026-12-21-aws-emulator-bai-5-en.md
cover: cover.png (1500x600)
status: draft
---

# 123 drone positions in, 9 stored: IoT Core and Location geofences on AWS Emulator

[VIDEO: video-16x9.mp4]

I wired the obvious design first. An IoT Core rule listens on `drones/+/telemetry` and uses the `location` rule action to put every position into an Amazon Location tracker. The emulator accepted the rule. I published 123 positions, the altitude alerts arrived, and `get-device-position-history` stayed empty. The same rule with a plain SQS action delivered its message, so the rule had fired. The `location` action had silently stored nothing.

A Lambda that calls `BatchUpdateDevicePosition` fails too, for a different reason. So the positions in this lab go through a queue and a small script on my Mac. Once they reached the tracker, the rest worked: one `ENTER` and one `EXIT` for the drone, 12 altitude alerts for the 12 points above 120 m, and a tracker history of 9 positions out of the 123 I sent. That last number is the documented default behavior, and I wanted to see whether the emulator matches it.

Everything is synthetic. The drone is a Python script and `DEMO-ZONE` is a rectangle I drew over Ho Chi Minh City. It is a demo zone, not an airport and not an official no-fly area. The 120 m limit is a number this lab picked.

This is part 5 of a series on AWS Emulator, the official local emulator of the AWS APIs. I ran everything on 2026-12-21 against version 1.0.1348, in the Docker image, on an Apple-silicon Mac. No AWS account is involved.

## What the lab builds

**The flight is a straight line through a rectangle, and two IoT rules read it.** One point every 2 seconds, 123 points, 244 seconds of flight at 12 m/s. 29 of the points fall inside `DEMO-ZONE`. The altitude climbs past the limit twice: 8 points between 125 and 132 m before the zone, and 4 points between 140 and 134 m inside it.

[IMAGE: part-5-flight-map.png]

The map is drawn from the generated points, not from anything the tracker stored.

[IMAGE: part-5-architecture.png]

`altitude_alert` filters in SQL and sends the matching messages to SNS. `track_position` sends everything to a queue, and `relay.py` moves the points into the tracker. The tracker is linked to a geofence collection, so each position is checked against `DEMO-ZONE`. When the drone crosses the border, Amazon Location puts an event on EventBridge, a rule hands it to a Lambda, and the Lambda writes a row to DynamoDB and publishes to the same SNS topic as the altitude rule. SNS fans out to one queue, `ops-inbox`. Every message there carries an `alertType`, `ALTITUDE` or `GEOFENCE`, so a test can count the two kinds apart.

`deploy.sh` is plain AWS CLI in eight steps and took 13.6 s on a fresh emulator. The tracker and the geofence are four commands, where `$ZONE` is the polygon of the rectangle from `flight.py`:

[CODE: bash]

```bash
aws location create-tracker --tracker-name drone-fleet --query TrackerArn --output text
COLLECTION_ARN=$(aws location create-geofence-collection --collection-name no-fly-zones --query CollectionArn --output text)
aws location put-geofence --collection-name no-fly-zones --geofence-id DEMO-ZONE --geometry "$ZONE"
aws location associate-tracker-consumer --tracker-name drone-fleet --consumer-arn "$COLLECTION_ARN"
```

I left `PositionFiltering` unset on the tracker. The CreateTracker reference says the default is `TimeBased`, and I wanted to look at that default later.

The altitude rule is one SQL statement. `topic(2)` is the drone ID and the literal gives each message its `alertType`:

[CODE: sql]

```sql
SELECT *, topic(2) AS droneId, 'ALTITUDE' AS alertType FROM 'drones/+/telemetry' WHERE alt_m > 120
```

## The first attempt: the location action

**The rule is accepted, the message matches, and the tracker stays empty.** The `location` action takes a device ID, a latitude, a longitude and an optional timestamp. I filled them with substitution templates:

[CODE: json]

```json
{"location": {"roleArn": "...", "trackerName": "drone-fleet", "deviceId": "${topic(2)}",
  "latitude": "${lat}", "longitude": "${lon}", "timestamp": {"value": "${ts}", "unit": "SECONDS"}}}
```

To be sure it was not my templates, `emulator-limits.sh` builds one rule with three actions on the same topic: an SQS action as the control, the `location` action with templates, and a `location` action with fixed values like the docs example. It publishes one message:

[CODE: text]

```text
== limit 1: the IoT rule action "location" is accepted and then does nothing
   one rule, three actions on the same topic: SQS (control), location with substitution templates, location with fixed values
   messages the SQS action delivered:      1
   positions stored for device "telemetry": 0
   positions stored for device "fixed-device": 0
```

The SQS action next to them delivered, so the rule fired. Neither `location` action stored anything, and I found nothing in the emulator log. I did not test what real AWS does with this rule, and the docs page describes the action as working.

## The second attempt: a Lambda

**The boto3 that the emulator provides inside Lambda has no Location client.** If a rule action can't do it, a Lambda can. An IoT rule can invoke a Lambda, and the Lambda can call `BatchUpdateDevicePosition`. The invocation arrived and then failed inside the function:

[CODE: text]

```text
UnknownServiceError: Unknown service: 'location'. Valid service names are: sqs, sns, sts, iam, events, eventbridge, pipes, scheduler, dynamodb, logs, cloudwatchlogs, cloudwatch, apigateway, apigatewaymanagementa
```

The list is cut at 190 characters by the log line, so it ends in the middle of a name. The error shows up at the first call and not when the client is created. The Lambda Python docs say the runtime includes Boto3, and the boto3 on my Mac (1.45.5) has a `location` client. On AWS this is the standard answer. Here it isn't available.

## The workaround: a queue and a relay

**With both routes closed, the position path is IoT rule, SQS, a script on my Mac, tracker.** `relay.py` reads the queue until it stays empty, sorts the points by `ts`, and calls `BatchUpdateDevicePosition` once per point:

[CODE: python]

```python
points = sorted(((json.loads(m["Body"]), m["ReceiptHandle"]) for m in msgs), key=lambda x: x[0]["ts"])
for body, _ in points:
    geo.batch_update_device_position(TrackerName=TRACKER, Updates=[{
        "DeviceId": body["droneId"], "Position": [body["lon"], body["lat"]], "SampleTime": body["ts"]}])
```

The sort is there because the SQS rule action docs say the action doesn't support FIFO queues and that the distributed rules engine gives no guarantee of message order. A geofence decides ENTER or EXIT by comparing a position with the previous one, so order matters. I did not test whether the emulator reorders messages. The sort costs nothing, so it stays.

In part 3 the emulator cut off a chain of nested in-process calls after 3 levels. I ran the whole flow once early to see if it would happen again, and it did not. The longest chain here, tracker update, geofence, EventBridge, Lambda, then DynamoDB and SNS to SQS, ran end to end. `position-feed` exists because of the two limits above, not because of call depth. I can't say why this chain passes when the one in part 3 didn't.

## Flying it

**One command publishes the flight, relays it and prints what came out.** Publishing the 123 points took 0.8 s and relaying them into the tracker took 2.8 s. `ts` advances 2 s per point and ends at the current time, so it is a replay and not a live flight.

[IMAGE: part-5-flight-sequence.png]

[CODE: text]

```text
-- flight-incidents for drone-01 (by SampleTime):
   ENTER  DEMO-ZONE  2026-12-21T16:19:27Z
   EXIT   DEMO-ZONE  2026-12-21T16:20:25Z
== ops-inbox: alerts by alertType
   ALTITUDE: 12
   GEOFENCE: 2
```

The ENTER is 94 s into the flight, the first of the 29 points inside the zone. The EXIT is at 152 s, the first point after it. That is 58 seconds of drone time between the two rows, replayed by the emulator in a few seconds.

The pytest file has four tests and they passed in 6.61 s. Each run flies a new drone ID and keeps only that drone's messages from the shared `ops-inbox`. They check exactly one ENTER then one EXIT, that the altitude alerts match the fixture points above 120 m by count and by timestamp, that `ops-inbox` got one ENTER and one EXIT with no duplicate, and the filtering case below. `destroy.sh` removes everything, and `leftovers.sh` then counts 0 for all nine kinds of resource I check.

## TimeBased filtering: 9 of 123

**Every update is checked against the geofence, but not every update is stored.** The trackers page says that with `TimeBased` filtering, updates that arrive more often than every 30 seconds are evaluated but stored once per 30 seconds for each device. My drone sends one every 2 seconds, so this is the case the page means. `filtering-check.py` flies a drone and prints what the tracker kept:

[CODE: text]

```text
tracker PositionFiltering: TimeBased
points sent: 123 (one per 2 s, 244 s of flight)
points stored in the tracker history: 9
seconds between stored points: [30, 30, 30, 30, 30, 30, 30, 30]
points inside DEMO-ZONE: 29, stored among them: 2
ENTER SampleTime 2026-12-21T16:19:44Z  offset in flight  94 s  stored in history: False
EXIT  SampleTime 2026-12-21T16:20:42Z  offset in flight 152 s  stored in history: False
```

Nine positions, exactly 30 seconds apart, out of 123. The two events fired on samples that are not in the history. So the geofence evaluated points the tracker threw away, which is what the page says should happen. For a no-fly alert that is the useful part: the crossing is reported at the sample where it happened, and the history stays short.

It is also why the plot comes from the fixture. A map drawn from the history would show 9 dots. I only checked `TimeBased`. The page also describes `DistanceBased`, which ignores moves under 30 m. My drone moves about 24 m per sample, so that would be an interesting case, and I didn't run it.

## What changes on real AWS

**The `track_position` rule would use the `location` action directly.** Then `position-feed` and `relay.py` go away, the rule's role swaps `sqs:SendMessage` for `geo:BatchUpdateDevicePosition` on the tracker ARN, and the Lambda keeps the same shape. Whether the rule then behaves as the docs say, I can't tell you, because that is the one thing the emulator would not do.

Two details from the references. A polygon ring needs 4 or more vertices with the first and last the same, and the exterior ring must be listed counter-clockwise. `flight.py` writes it that way and I did not try a clockwise ring on the emulator. And `ENTER` and `EXIT` events always go to EventBridge without `EventBridgeEnabled`. I did not set it, and the events arrived.

## What this does not show

**The data is synthetic and the path is a straight line.** `DEMO-ZONE` says nothing about real airspace, and a real operator's altitude rules would come from the operator. All figures are emulator figures. The 0.8 s publish and the 2.8 s relay say nothing about IoT Core or Location on AWS. I did not run this lab against a real account, so every statement about AWS comes from the docs pages, and the one place where the emulator differs from them, the `location` action, I could only describe from the emulator side.

The lab has no dead-letter queue, no alarms, and the relay is a script that drains a queue once, not a service. If the Lambda is invoked twice for one event, the table keeps one row and the inbox gets two alerts.

## Full write-up

The long version has the full code, the call-by-call reasoning and the doc links:

- DEV.to: https://dev.to/vovanduc/123-drone-positions-in-9-stored-iot-core-and-location-geofences-on-aws-emulator-and-the-iot-3k6k
- Lab repo (folder `05-drone-geofence/`): https://github.com/vovanduc/aws-emulator-labs
