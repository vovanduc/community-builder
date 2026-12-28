---
title: "123 drone positions in, 9 stored: IoT Core and Location geofences on AWS Emulator, and the IoT action that does nothing"
date: 2026-12-21
topic: Serverless × AWS Emulator — synthetic drone telemetry through IoT Core rules, an Amazon Location tracker with a geofence, EventBridge, Lambda, DynamoDB, SNS and SQS
status: draft
serves: [aws-cb]
canonical_hub: DEV.to
series: "AWS Emulator series, part 5"
tags: [aws, iot, serverless, python]
code_rev: ""
---

# 123 drone positions in, 9 stored: IoT Core and Location geofences on AWS Emulator, and the IoT action that does nothing

*Part 5 of a series on [AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/), the official local emulator of the AWS APIs. [Part 1](https://dev.to/vovanduc/aws-emulator-on-my-mac-49-s-to-build-801-fidelity-and-all-state-lost-on-stop-5f3p) sets it up, [part 2](https://dev.to/vovanduc/a-serverless-orders-api-in-8-seconds-no-aws-account-lambda-http-api-and-dynamodb-on-aws-emulator-5cj1) builds an Orders API, [part 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) makes it event-driven and breaks it on purpose, and [part 4](https://dev.to/vovanduc/semantic-search-in-13-ms-with-no-aws-account-s3-vectors-on-aws-emulator-and-the-one-thing-it-4ph8) builds semantic search. This part follows a synthetic drone through IoT Core and an Amazon Location geofence.*

I wired the obvious design first. An IoT Core rule listens on `drones/+/telemetry` and uses the `location` rule action to put every position into an Amazon Location tracker. The emulator accepted the rule. I published 123 positions, the altitude alerts arrived, and `get-device-position-history` stayed empty. The same rule with a plain SQS action delivered its message, so the rule had fired. The `location` action had silently stored nothing.

The next idea was a Lambda that calls `BatchUpdateDevicePosition`. That fails too, for a different reason, so the positions in this lab go through a queue and a small script on my machine. Once they reached the tracker, the rest worked: one `ENTER` and one `EXIT` for the drone, 12 altitude alerts for the 12 points above 120 m, and a tracker history of 9 positions out of the 123 I sent. That last number is the documented default behavior, and I wanted to see whether the emulator matches it.

Everything is synthetic. The drone is a Python script, and `DEMO-ZONE` is a rectangle I drew over Ho Chi Minh City. It is a demo zone, not an airport and not an official no-fly area. The 120 m limit is a number this lab picked, and nothing here says what is allowed or forbidden anywhere.

I ran everything on 2026-12-21 against AWS Emulator `1.0.1348` in the Docker image, on an Apple-silicon Mac. The code is in [vovanduc/aws-emulator-labs](https://github.com/vovanduc/aws-emulator-labs), folder `05-drone-geofence/`. No AWS account is involved.

## What the lab builds

![The synthetic flight over Ho Chi Minh City: the path, DEMO-ZONE drawn as a labelled rectangle, the 29 points inside it in red and the 12 points above 120 m circled](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/diagrams/05-flight-map.png)

*The fixture, drawn from the generated points and not from anything the tracker stored.*

The flight is a straight line from west of the zone to east of it. One point every 2 seconds, 123 points, 244 seconds of flight at 12 m/s. 29 of the points fall inside `DEMO-ZONE`. The altitude profile climbs to 80 m, then has two stretches above the limit: 8 points between 125 and 132 m before the zone, and 4 points between 140 and 134 m inside it.

```mermaid
flowchart LR
  F["fly.py<br/>123 points, one per 2 s"] -->|"publish drones/ID/telemetry"| T[AWS IoT Core]
  T -->|"rule altitude_alert<br/>WHERE alt_m > 120"| N[SNS drone-alerts]
  T -->|"rule track_position"| Q[SQS position-feed]
  Q --> R["relay.py<br/>(on my Mac)"]
  R -->|BatchUpdateDevicePosition| K["Location tracker<br/>drone-fleet"]
  K -->|linked| G["Geofence collection<br/>no-fly-zones: DEMO-ZONE"]
  G -->|"ENTER / EXIT"| E[EventBridge]
  E -->|"rule geofence-events"| L[Lambda geofence-alert]
  L --> D[(DynamoDB flight-incidents)]
  L --> N
  N -->|"raw delivery"| O[SQS ops-inbox]
```

Two rules read the telemetry. `altitude_alert` filters in SQL and sends the matching messages to SNS. `track_position` sends everything to a queue, and `relay.py` moves the points into the tracker. The tracker is linked to a geofence collection, so each position is checked against `DEMO-ZONE`. When the drone crosses the border, Amazon Location puts an event on EventBridge, a rule hands it to a Lambda, and the Lambda writes a row to DynamoDB and publishes to the same SNS topic as the altitude rule. SNS fans out to one queue, `ops-inbox`, that the operations side would read.

Every message in `ops-inbox` carries an `alertType`, either `ALTITUDE` or `GEOFENCE`. That field is what lets a test count the two kinds apart.

## Build it

`deploy.sh` is plain AWS CLI in eight steps and took 13.6 s on a fresh emulator. It creates the roles, the table, the topic and queues, the tracker and the geofence, the Lambda, the EventBridge rule and the two IoT rules. The geofence is the rectangle from `flight.py`:

```python
# (lon, lat) corners, counter-clockwise, closed ring; AWS wants the exterior ring counter-clockwise
DEMO_ZONE = [[106.700, 10.776], [106.706, 10.776], [106.706, 10.780], [106.700, 10.780], [106.700, 10.776]]
```

This block runs from `05-drone-geofence/`:

```bash
aws location create-tracker --tracker-name drone-fleet --query TrackerArn --output text
COLLECTION_ARN=$(aws location create-geofence-collection --collection-name no-fly-zones --query CollectionArn --output text)
ZONE=$(../.venv/bin/python -c "import flight, json; print(json.dumps({'Polygon': [flight.DEMO_ZONE]}))")
aws location put-geofence --collection-name no-fly-zones --geofence-id DEMO-ZONE --geometry "$ZONE"
aws location associate-tracker-consumer --tracker-name drone-fleet --consumer-arn "$COLLECTION_ARN"
```

I left `PositionFiltering` unset on the tracker. The [CreateTracker reference](https://docs.aws.amazon.com/location/latest/APIReference/API_WaypointTracking_CreateTracker.html) says the default is `TimeBased`, and I wanted to look at that default later.

The altitude rule is one SQL statement. `topic(2)` is the second segment of the topic, the drone ID, and the literal gives each message its `alertType`:

```sql
SELECT *, topic(2) AS droneId, 'ALTITUDE' AS alertType FROM 'drones/+/telemetry' WHERE alt_m > 120
```

Its action is SNS with `messageFormat: RAW`, and the SNS subscription on `ops-inbox` has raw message delivery on, so the queue body is the rule's JSON as it is. The Lambda is short. The key detail is that the DynamoDB sort key is the EventBridge event's own `id`, so a redelivered event rewrites the same row:

```python
def handle_event(event):
    d = event["detail"]
    # The EventBridge event id makes the item key: a re-delivery overwrites the same item.
    ddb.put_item(TableName=TABLE, Item={
        "droneId": {"S": d["DeviceId"]},
        "eventId": {"S": event["id"]},
        "EventType": {"S": d["EventType"]},
        "GeofenceId": {"S": d["GeofenceId"]},
        "SampleTime": {"S": d["SampleTime"]},
    })
    sns.publish(TopicArn=TOPIC_ARN, Message=json.dumps({
        "alertType": "GEOFENCE", "droneId": d["DeviceId"], "eventType": d["EventType"],
        "geofenceId": d["GeofenceId"], "sampleTime": d["SampleTime"]}))
```

The table key is `droneId` plus `eventId`, so the ENTER/EXIT order is not in the key. The test sorts by `SampleTime` instead. The republished alert is not idempotent: a redelivery rewrites the row and sends the SNS message again. I left that as a known shortcut.

## The first attempt: the `location` action

The [IoT `location` rule action](https://docs.aws.amazon.com/iot/latest/developerguide/location-rule-action.html) takes `deviceId`, `latitude`, `longitude` and an optional `timestamp`, and sends them to a tracker. For this lab that is the whole job. I used substitution templates for the fields:

```json
{"location": {"roleArn": "...", "trackerName": "drone-fleet", "deviceId": "${topic(2)}",
  "latitude": "${lat}", "longitude": "${lon}", "timestamp": {"value": "${ts}", "unit": "SECONDS"}}}
```

I published the flight, waited, and asked the tracker. Empty. To be sure it was not my templates, `emulator-limits.sh` builds one rule with three actions on the same topic: an SQS action as the control, the `location` action with templates, and a `location` action with fixed values like the docs example. It publishes one message:

```text
== limit 1: the IoT rule action "location" is accepted and then does nothing
   one rule, three actions on the same topic: SQS (control), location with substitution templates, location with fixed values
   messages the SQS action delivered:      1
   positions stored for device "telemetry": 0
   positions stored for device "fixed-device": 0
```

The rule is accepted and the message matches, because the SQS action next to it delivered. Neither `location` action stored anything, and I found nothing in the emulator log. I did not test what real AWS does with this rule, and the docs page describes the action as working.

One more detail from the docs. The parameter list on that page names the field `timestamp`, and so does the [LocationAction API reference](https://docs.aws.amazon.com/iot/latest/apireference/API_LocationAction.html). The JSON example on the same page says `sampleTime`. I used `timestamp`, and the emulator accepted it. I can't tell you which spelling the example was meant to have.

## The second attempt: a Lambda that updates the tracker

If a rule action can't do it, a Lambda can. An IoT rule can invoke a Lambda, and the Lambda can call `BatchUpdateDevicePosition`. I wrote `position-forwarder` and the invocation arrived, then failed inside the function:

```text
== limit 2: the boto3 inside the emulator's Lambda has no Amazon Location client (creating it works, the first call fails)
Unhandled
UnknownServiceError: Unknown service: 'location'. Valid service names are: sqs, sns, sts, iam, events, eventbridge, pipes, scheduler, dynamodb, logs, cloudwatchlogs, cloudwatch, apigateway, apigatewaymanagementa
```

The `boto3` that the emulator provides inside Lambda only knows a fixed list of services, and `location` is not on it. The error shows up at the first call and not when the client is created. The [Lambda Python docs](https://docs.aws.amazon.com/lambda/latest/dg/lambda-python.html) say the runtime "includes the SDK for Python (Boto3)", and the `boto3` on my Mac (1.45.5) has a `location` client. On AWS this is the standard answer, and here it isn't available.

The probe is a throwaway Lambda that calls `list_trackers()`. Its log line is cut at 190 characters, so the list ends in the middle of a name.

## The workaround: a queue and a relay

With both routes closed, the position path became IoT rule, SQS, a script on my machine, tracker. `track_position` sends every message to `position-feed`:

```sql
SELECT *, topic(2) AS droneId FROM 'drones/+/telemetry'
```

`relay.py` reads the queue until it stays empty, sorts the points by `ts`, and calls `BatchUpdateDevicePosition` once per point:

```python
points = sorted(((json.loads(m["Body"]), m["ReceiptHandle"]) for m in msgs), key=lambda x: x[0]["ts"])
for body, _ in points:
    geo.batch_update_device_position(TrackerName=TRACKER, Updates=[{
        "DeviceId": body["droneId"], "Position": [body["lon"], body["lat"]], "SampleTime": body["ts"]}])
```

The sort is there because of the [SQS rule action docs](https://docs.aws.amazon.com/iot/latest/developerguide/sqs-rule-action.html). They say the action doesn't support FIFO queues and that, because the rules engine is distributed, there is no guarantee of message order. A geofence decides ENTER or EXIT by comparing a position with the previous one, so the order matters. I did not test whether the emulator reorders messages. The sort costs nothing, so it stays.

On AWS I would delete the queue and the relay and put the single `location` action in `track_position`. The rule's role then needs `geo:BatchUpdateDevicePosition` on the `drone-fleet` tracker ARN (the [docs](https://docs.aws.amazon.com/iot/latest/developerguide/location-rule-action.html) ask for "An IAM role that AWS IoT can assume to perform the `geo:BatchUpdateDevicePosition` operation") in place of the now unused `sqs:SendMessage`. That change is untested here, for the reason above.

### Where the call chain stops

In [part 3](https://dev.to/vovanduc/three-permission-mistakes-that-pass-the-first-call-on-aws-emulator-an-event-driven-orders-app-with-16m4) the emulator cut off a chain of nested in-process calls after 3 levels, and I had to put a queue and an EventBridge Pipe between a rule and a state machine. So I ran the whole flow once early to see if it would happen again. It did not. The longest chain here is tracker update, geofence evaluation, EventBridge, Lambda, then DynamoDB and SNS to SQS, and it ran end to end with no queue between EventBridge and the Lambda. `position-feed` is not a depth fix. It exists because of the two limits above. I can't say why this chain passes when the one in part 3 didn't, and I didn't look for the exact rule.

## Flying it

![Terminal: demo.sh publishes 123 points, relays them into the tracker, then prints the two incidents and the alert counts](https://raw.githubusercontent.com/vovanduc/aws-emulator-labs/main/docs/media/05-drone-geofence.gif)

*A separate run of `demo.sh drone-01` on a fresh emulator, so its times and timestamps differ from the output quoted below. The counts are the same. Recorded with [vhs](https://github.com/charmbracelet/vhs).*

```mermaid
sequenceDiagram
  participant F as fly.py
  participant T as IoT Core
  participant Q as SQS position-feed
  participant R as relay.py
  participant K as Tracker + geofence
  participant E as EventBridge
  participant L as Lambda geofence-alert
  participant S as SNS drone-alerts
  F->>T: publish 123 points
  T->>S: 12 points with alt_m above 120
  T->>Q: all 123 points
  R->>Q: read, sort by ts
  R->>K: one BatchUpdateDevicePosition per point
  K->>E: ENTER at the first point inside, EXIT at the first point after
  E->>L: Location Geofence Event
  L->>S: GEOFENCE alert, plus a DynamoDB row
```

Publishing the 123 points took 0.8 s. `ts` still advances 2 s per point and ends at the current time, so it is a replay and not a live flight. Relaying them into the tracker took 2.8 s. Then I asked DynamoDB and the queue:

```text
-- flight-incidents for drone-01 (by SampleTime):
   ENTER  DEMO-ZONE  2026-12-21T16:19:27Z
   EXIT   DEMO-ZONE  2026-12-21T16:20:25Z
== ops-inbox: alerts by alertType
   ALTITUDE: 12
   GEOFENCE: 2
```

The ENTER is 94 s into the flight, which is the first of the 29 points inside the zone. The EXIT is at 152 s, the first point after it. That is 58 seconds of drone time between the two rows, replayed by the emulator in a few seconds.

The first altitude alert looks like this, the rule's JSON with the two extra fields:

```text
   drone-01 alt_m=125.0 at (10.775648, 106.694262) ts=1797869913
```

### The test

The pytest file has four tests, and they passed in 6.61 s. Each run flies a new drone ID, relays, then waits with a deadline for the alerts and keeps only that drone's messages from the shared `ops-inbox`.

```text
tests/test_flight.py::test_exactly_one_enter_then_exit PASSED            [ 25%]
tests/test_flight.py::test_altitude_alerts_equal_points_above_limit PASSED [ 50%]
tests/test_flight.py::test_geofence_alerts_reach_ops_inbox_once PASSED   [ 75%]
tests/test_flight.py::test_geofence_sees_the_points_the_tracker_does_not_store PASSED [100%]
```

The first test sorts the incident rows by `SampleTime` and expects exactly `["ENTER", "EXIT"]`. The second counts messages with `alertType` `ALTITUDE` and compares both the count and the set of `ts` values with the fixture points where `alt_m` is above 120. The third checks that `ops-inbox` got one ENTER and one EXIT, which means no duplicate alert. The fourth is the filtering check, and it gets its own section.

`destroy.sh` removes everything and `leftovers.sh` counts what is still there. After it, the nine lines I check all read 0: IoT rules, trackers, geofence collections, Lambda functions, EventBridge rules, SNS topics, SQS queues, DynamoDB tables and my two IAM roles.

## TimeBased filtering: 9 of 123

The [trackers page](https://docs.aws.amazon.com/location/latest/developerguide/trackers.html) describes `TimeBased` filtering like this: every location update is evaluated against the linked geofence collections, but not every update is stored. If updates come more often than every 30 seconds, only one per 30 seconds is stored for each device ID. My drone sends one every 2 seconds, so this is the case the page means. `filtering-check.py` flies a drone and prints what the tracker kept:

```text
tracker PositionFiltering: TimeBased
points sent: 123 (one per 2 s, 244 s of flight)
points stored in the tracker history: 9
seconds between stored points: [30, 30, 30, 30, 30, 30, 30, 30]
points inside DEMO-ZONE: 29, stored among them: 2
ENTER SampleTime 2026-12-21T16:19:44Z  offset in flight  94 s  stored in history: False
EXIT  SampleTime 2026-12-21T16:20:42Z  offset in flight 152 s  stored in history: False
```

Nine positions, exactly 30 seconds apart, out of 123. The two events fired on samples that are not in the history. So the geofence evaluated points the tracker threw away, which is what the page says it should do. For a no-fly alert that is the useful part: the crossing is reported at the sample where it happened, and the history stays short.

This is also why the plot comes from the fixture and not from `get-device-position-history`. A map drawn from the history would show 9 dots.

I only checked `TimeBased`. The page also describes `DistanceBased`, which ignores moves under 30 m, and `AccuracyBased`. My drone moves about 24 m per sample, so `DistanceBased` would be an interesting case, and I didn't run it.

## What changes on real AWS

On AWS the `track_position` rule would use the `location` action directly, with the fields I showed above. Then `position-feed` and `relay.py` go away, the rule's role swaps `sqs:SendMessage` for `geo:BatchUpdateDevicePosition` on the `drone-fleet` tracker ARN, and the Lambda keeps the same shape. Whether the rule then behaves as the docs say, I can't tell you, because that is the one thing the emulator would not do.

Two details. The [GeofenceGeometry reference](https://docs.aws.amazon.com/location/latest/APIReference/API_WaypointGeofencing_GeofenceGeometry.html) says a polygon ring needs 4 or more vertices with the first and last the same, and the exterior ring must be listed counter-clockwise. `flight.py` writes it that way, and I did not try a clockwise ring on the emulator. And according to the [CreateTracker reference](https://docs.aws.amazon.com/location/latest/APIReference/API_WaypointTracking_CreateTracker.html), `ENTER` and `EXIT` events always go to EventBridge, and you don't need `EventBridgeEnabled` for them. I did not set it, and the events arrived.

## What this does not show

The data is synthetic and the path is a straight line. `DEMO-ZONE` is a rectangle I drew, and it says nothing about real airspace. The 120 m threshold is arbitrary and a real operator's rules would come from the operator.

All figures are emulator figures. The 0.8 s publish and the 2.8 s relay say nothing about IoT Core or Location on AWS. I did not run this lab against a real account, so every statement about AWS comes from the docs pages I linked, and the one place where the emulator differs from them, the `location` action, I could only describe from the emulator side.

The lab has no dead-letter queue, no application-level retry logic or explicitly configured retry policies, no alarms, and the relay is a script that drains a queue once, not a service. If the Lambda is invoked twice for one event, the table keeps one row and the inbox gets two alerts.

<!-- sources:
evidence/aws-emulator/2026-12-21/lab-05/00-emulator-version.txt (emulator 1.0.1348, release 2026.12.21)
evidence/aws-emulator/2026-12-21/lab-05/01-flight-fixture.log (123 points, 244 s, 29 inside DEMO-ZONE, 12 above 120 m)
evidence/aws-emulator/2026-12-21/lab-05/02-deploy.log (8 steps, real 13.613 s)
evidence/aws-emulator/2026-12-21/lab-05/03-demo.log (publish 0.8 s, relay 2.8 s, ENTER 16:19:27Z and EXIT 16:20:25Z, ALTITUDE 12, GEOFENCE 2, first alert alt_m=125.0)
evidence/aws-emulator/2026-12-21/lab-05/04-pytest.log (4 passed in 6.61s)
evidence/aws-emulator/2026-12-21/lab-05/05-filtering-check.log (TimeBased, 9 of 123 stored, 30 s gaps, 2 of 29 inside stored, ENTER 94 s and EXIT 152 s not stored)
evidence/aws-emulator/2026-12-21/lab-05/06-emulator-limits.log (location action 0 positions for templates and fixed values, SQS control delivered 1; Lambda boto3 UnknownServiceError location)
evidence/aws-emulator/2026-12-21/lab-05/07-destroy.log, 08-leftovers.log (all 0)
Lab code: aws-emulator-labs/05-drone-geofence/ (deploy.sh, destroy.sh, leftovers.sh, flight.py, fly.py, relay.py, plot_flight.py, demo.sh, emulator-limits.sh, filtering-check.py, src/geofence_alert.py, tests/test_flight.py); docs/media/05-drone-geofence.tape; docs/diagrams/05-flight-map.png
Not reproduced in an archived log: the first manual probes (rules p1 to p3 with the location action, the position-forwarder Lambda); the same findings are in the emulator-limits log. Chain depth: no limit hit in the full flow (03-demo.log); no probe of the exact limit rule.
https://docs.aws.amazon.com/location/latest/developerguide/trackers.html (TimeBased: every update evaluated against linked geofence collections, not every update stored, one per 30 s per device when updates are more frequent)
https://docs.aws.amazon.com/location/latest/APIReference/API_WaypointTracking_CreateTracker.html (PositionFiltering default TimeBased; ENTER and EXIT always sent to EventBridge, EventBridgeEnabled only for UPDATE events)
https://docs.aws.amazon.com/iot/latest/developerguide/location-rule-action.html (location action parameters; JSON example uses sampleTime while the parameter list says timestamp)
https://docs.aws.amazon.com/iot/latest/apireference/API_LocationAction.html (timestamp field)
https://docs.aws.amazon.com/iot/latest/developerguide/sqs-rule-action.html (no FIFO support, no guarantee of message order)
https://docs.aws.amazon.com/lambda/latest/dg/lambda-python.html (runtime includes the SDK for Python (Boto3))
https://docs.aws.amazon.com/iot/latest/developerguide/sns-rule-action.html (messageFormat JSON or RAW, default RAW)
-->

## This post on other sites

* [AWS Builder Center](https://builder.aws.com/content/3NxPDruxw0etAgFnZHqNqE14SQT/123-drone-positions-in-9-stored-iot-core-and-location-geofences-on-aws-emulator-and-the-iot-action-that-does-nothing)
* [Viblo](https://viblo.asia/p/gui-vao-123-vi-tri-drone-chi-9-duoc-luu-iot-core-va-geofence-cua-location-tren-aws-emulator-va-action-iot-chang-lam-gi-ca-1QLxnZwx4Aw): Vietnamese version
* [X Article](https://x.com/leebin89/article/2135922420699762791)
