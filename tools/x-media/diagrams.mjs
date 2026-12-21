import { launch, renderDiagramPNG, OUT } from './lib.mjs';
import fs from 'fs';
const D = {
'part-1/part-1-request-path.png': `flowchart LR
  subgraph Host["Your Mac"]
    Files["~/.aws/emulator/9297/<br/>keys, config,<br/>ca.pem"]
    SDK["AWS CLI or SDK<br/>endpoint<br/>https://127.0.0.1:9297"]
    Curl["curl or browser<br/>127.0.0.1:9298-9317"]
  end
  subgraph Docker["Docker container"]
    API["API port 9297<br/>HTTPS, SigV4"]
    Res["Resource ports<br/>9298-9317<br/>no signature check"]
    Mem[("State in RAM")]
  end
  Files -.->|"bind mount"| SDK
  SDK -->|"signed, trusts ca.pem"| API
  Curl --> Res
  API --- Mem
  Res --- Mem`,
'part-1/part-1-lifecycle.png': `stateDiagram-v2
  [*] --> Stopped
  Stopped --> Running: Start and generate credentials
  Running --> Running: Create and use resources
  Running --> Stopped: Stop and discard state`,
'part-2/part-2-architecture.png': `flowchart LR
  C["Client<br/>curl / pytest"] -->|"HTTPS :9402"| A["HTTP API<br/>orders-api<br/>stage $default"]
  A -->|"AWS_PROXY<br/>payload 2.0"| L["Lambda<br/>orders-api<br/>python3.12"]
  L -->|"PutItem / GetItem / Scan"| D[("DynamoDB<br/>orders")]
  R["IAM role<br/>orders-api-role"] -. "Lambda runs as" .-> L
  P["Resource policy<br/>apigw-invoke"] -. "lets the API call" .-> L`,
'part-2/part-2-post-orders.png': `sequenceDiagram
  participant C as Client
  participant A as HTTP API (port 9402)
  participant L as Lambda orders-api
  participant D as DynamoDB orders
  C->>A: POST /orders {customer, items}
  A->>A: match route key "POST /orders"
  A->>A: function allows the gateway to invoke it?
  A->>L: event (payload 2.0, routeKey, body)
  L->>L: validate body, total = sum(qty * price) as Decimal
  L->>D: put_item(orderId = uuid4, status = PENDING)
  D-->>L: ok
  L-->>A: {statusCode: 201, body}
  A-->>C: 201 + order JSON`,
'part-3/part-3-event-flow.png': `flowchart TB
  subgraph Intake["Intake"]
    direction LR
    C["Client"] -->|"POST /orders"| G["HTTP API<br/>orders-api"] --> L["Lambda<br/>orders-api"] -->|"PutEvents<br/>OrderPlaced"| B["EventBridge bus<br/>orders"] -->|"rule<br/>order-placed"| I["SQS<br/>order-intake"]
    L -->|"PutItem<br/>PENDING"| D[("DynamoDB<br/>orders")]
  end
  subgraph Workflow["Workflow"]
    direction LR
    S["Step Functions<br/>order-workflow"] --> R["Lambda reserve-stock,<br/>then charge-payment"] --> U["DynamoDB updateItem<br/>CONFIRMED or REJECTED"] --> N["SNS<br/>order-events"] --> E["SQS order-email"]
    N --> A["SQS order-analytics"]
  end
  Intake -->|"EventBridge Pipe intake-to-workflow"| Workflow`,
'part-3/part-3-order-status.png': `stateDiagram-v2
  [*] --> PENDING: POST /orders saves the order
  PENDING --> CONFIRMED: paid, conditional update
  PENDING --> REJECTED: total above 1000 or a step failed
  CONFIRMED --> CONFIRMED: second run, AlreadyProcessed
  REJECTED --> REJECTED: second run, AlreadyProcessed
  CONFIRMED --> [*]
  REJECTED --> [*]`,
'part-5/part-5-architecture.png': `%%{init: {"flowchart": {"rankSpacing": 28, "nodeSpacing": 30}}}%%
flowchart TB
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
  N -->|"raw delivery"| O[SQS ops-inbox]`,
'part-5/part-5-flight-sequence.png': `%%{init: {"sequence": {"wrap": true, "width": 130, "messageFontSize": 14}}}%%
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
  L->>S: GEOFENCE alert, plus a DynamoDB row`,
'part-6/part-6-architecture.png': `%%{init: {"flowchart": {"rankSpacing": 28, "nodeSpacing": 30}}}%%
flowchart TB
  OP["rollout.py<br/>operator<br/>presigns the URL locally"] -->|"desired = walk-v3"| SH[("Device Shadow<br/>per robot")]
  OP -->|"version, SHA-256,<br/>signed URL"| JOB["IoT Job<br/>rollout + abort config"]
  S3[("S3<br/>robot-policies")] -. "file read<br/>to compute the hash" .-> OP
  JOB -->|"start-next-pending-<br/>job-execution"| R["robot.py<br/>duck-01 ... duck-05"]
  R -->|"download, SHA-256,<br/>boot test"| S3
  R -->|"SUCCEEDED or FAILED<br/>+ reason"| JOB
  R -->|"reported = new policy<br/>only on success"| SH
  SH --> T["fleet_table.py<br/>reads shadows and executions"]
  JOB --> T`,
'part-6/part-6-abort-sequence.png': `sequenceDiagram
  participant O as rollout.py
  participant J as IoT Job
  participant R1 as duck-01, duck-02
  participant R3 as duck-03, duck-04
  participant R5 as duck-05
  O->>J: create job (abort: FAILED >= 35%, min 4 executed)
  J-->>R1: SUCCEEDED, SUCCEEDED
  Note over R1: reported = walk-v3
  J-->>R3: FAILED (1 of 3 finished, 33%)
  J-->>R3: FAILED (2 of 4 finished, 50%)
  J->>J: abort fires, job CANCELED
  J-->>R5: execution QUEUED -> CANCELED
  Note over R3: reported stays walk-v2`,
'part-7/part-7-architecture.png': `%%{init: {"flowchart": {"rankSpacing": 28, "nodeSpacing": 30}}}%%
flowchart TB
  CAM["camera_sim.py<br/>synthetic camera"] -->|"PutRecord, key site/resource"| K[Kinesis detections]
  CAM -->|"clip, COMPLIANCE lock"| S3[("S3 evidence bucket<br/>Object Lock")]
  K -->|"event source mapping"| D["Lambda dwell-engine"]
  D <-->|"open span per resource"| ST[("DynamoDB dwell-state")]
  D -->|"TransactWriteItems:<br/>put event if new + reset span"| EV[("DynamoDB operational-events")]
  EV -->|"Streams, INSERT only"| R["Lambda review-starter"]
  R -->|"StartExecution name=event_id"| SF["Step Functions verify-event<br/>WaitForReview"]
  SF -->|"waitForTaskToken message"| Q[SQS review-queue]
  H["review.py<br/>approve or reject"] -->|"reads the message"| Q
  H -->|"SendTaskSuccess"| SF
  SF -->|"CONFIRMED"| C["Lambda settle-event<br/>cost"] --> EV
  SF -->|"REJECTED"| EV`,
'part-7/part-7-event-states.png': `stateDiagram-v2
  [*] --> PENDING: dwell-engine creates the event
  PENDING --> CONFIRMED: reviewer approves, cost is added
  PENDING --> REJECTED: reviewer rejects, no cost
  PENDING --> PENDING: any other answer fails the workflow
  CONFIRMED --> [*]
  REJECTED --> [*]`,
'part-7/part-7-review-sequence.png': `sequenceDiagram
  participant W as verify-event
  participant Q as review-queue
  participant H as review.py
  participant E as operational-events
  W->>Q: {event_id, taskToken}
  Note over W: waits, RUNNING
  H->>Q: receive messages
  Q-->>H: messages of several events
  H->>Q: other events: visibility timeout 0
  H->>W: SendTaskSuccess(token, CONFIRMED)
  H->>Q: delete the message, only after success
  W->>E: settle-event: cost, status CONFIRMED`,
};
const b = await launch();
for (const [f, src] of Object.entries(D)) {
  fs.mkdirSync(`${OUT}/${f.split('/')[0]}`, { recursive:true });
  const box = await renderDiagramPNG(b, src, `${OUT}/${f}`);
  console.log(f, Math.round(box.width)+'x'+Math.round(box.height));
}
await b.close();
