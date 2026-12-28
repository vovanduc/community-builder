// Per-part data for covers and videos. Plain text only: no em dashes, no semicolons.
const mono = (s) => s; // marker only
export const REPO = 'github.com/vovanduc/aws-emulator-labs';
export const P = {
1: {
  n: 1, slug: 'part-1',
  title: 'AWS Emulator on my Mac',
  coverTitle: 'AWS Emulator on my Mac',
  sub: '49 s to build, and all state is lost on stop',
  vsub: 'Install it, point the CLI at it, read the fidelity score',
  stat: '80.1%', statLabel: 'of 69,622 fidelity tests pass', statSize: 150, vStatSize: 170,
  next: 'Next: a serverless Orders API in 8 seconds',
  diagram: {
    L: `flowchart LR
  Files["~/.aws/emulator/9297<br/>keys, config, ca.pem"]
  SDK["AWS CLI or SDK<br/>https://127.0.0.1:9297"]
  API["API port 9297<br/>HTTPS + SigV4"]
  Mem[("State<br/>in RAM")]
  Res["Resource ports<br/>9298-9317<br/>no signature check"]
  Files -.-> SDK
  SDK --> API
  API --- Mem
  Res --- Mem`,
    P: `flowchart TB
  Files["~/.aws/emulator/9297<br/>keys, config, ca.pem"]
  SDK["AWS CLI or SDK<br/>https://127.0.0.1:9297"]
  API["API port 9297<br/>HTTPS + SigV4"]
  Mem[("State in RAM")]
  Res["Resource ports 9298-9317<br/>no signature check"]
  Files -.-> SDK
  SDK --> API
  API --- Mem
  Res --- Mem`,
  },
  stages: [
    { show: ['SDK'], cap: 'Your CLI and SDKs call https://127.0.0.1:9297' },
    { show: ['API'], cap: 'The API port needs HTTPS and a SigV4 signature' },
    { show: ['Files'], cap: 'Fresh keys and a new CA certificate at every start, shared through a bind mount' },
    { show: ['Res'], cap: 'Resource ports check no signature, so publish them on 127.0.0.1 only' },
    { show: ['Mem'], cap: 'State lives in RAM. Stop the process and every resource is gone.' },
  ],
  term: {
    clips: ['01-getting-started'],
    steps: ['Point the CLI', 'Check the account', 'Run the smoke test', 'Read the result'],
    ranges: [
      { src: 0, a: 1.0, b: 2.9, step: 0, cap: 'One env file points the CLI at the emulator: endpoint, CA bundle, region.' },
      { src: 0, a: 2.9, b: 5.8, step: 1, cap: 'sts get-caller-identity returns account 000000000000. If you see your own ID, stop.' },
      { src: 0, a: 8.9, b: 12.6, step: 2, cap: 'smoke.sh runs STS, S3, a presigned URL and DynamoDB. It deletes only what it created.' },
      { src: 0, a: 14.0, b: 16.8, step: 3, cap: 'SMOKE OK. The whole loop ran with no AWS account.' },
    ],
  },
  card: { kind: 'numbers', dur: 7.2, cap: 'Measured on an Apple-silicon Mac with release v1.0.1344',
    items: [['49 s', 'Docker image build, 457 MB'], ['6 s', '.deb package install'], ['80.1%', '55,752 of 69,622 tests pass'], ['62.6%', 'bedrock-runtime tests pass']] },
},
2: {
  n: 2, slug: 'part-2',
  title: 'A serverless Orders API in 8 seconds',
  coverTitle: 'A serverless Orders API in 8 seconds',
  sub: 'Lambda, HTTP API and DynamoDB, no AWS account',
  vsub: 'Lambda, HTTP API and DynamoDB. No AWS account.',
  stat: '8.0 s', statLabel: 'deploy.sh wall-clock on my Mac', statSize: 170, vStatSize: 190,
  next: 'Next: three permission mistakes that pass the first call',
  diagram: {
    L: `flowchart LR
  C["Client<br/>curl or pytest"] -->|"HTTPS :9402"| A["HTTP API<br/>orders-api"]
  A -->|"AWS_PROXY"| L["Lambda orders-api<br/>python3.12"]
  L --> D[("DynamoDB<br/>orders")]
  R["IAM role<br/>orders-api-role"] -.-> L
  P["Resource policy<br/>apigw-invoke"] -.-> L`,
    P: `flowchart TB
  C["Client<br/>curl or pytest"] -->|"HTTPS :9402"| A["HTTP API<br/>orders-api"]
  A -->|"AWS_PROXY"| L["Lambda orders-api<br/>python3.12"]
  L --> D[("DynamoDB orders")]
  R["IAM role<br/>orders-api-role"] -.-> L
  P["Resource policy<br/>apigw-invoke"] -.-> L`,
  },
  stages: [
    { show: ['C', 'A'], cap: 'curl calls an HTTP API that gets its own port, 9402' },
    { show: ['L'], cap: 'An AWS_PROXY integration hands each request to one Python 3.12 function' },
    { show: ['D'], cap: 'The function stores every order in a DynamoDB table' },
    { show: ['R'], cap: 'An IAM role is what the function runs as' },
    { show: ['P'], cap: 'A resource policy lets the API call the function. It is the step that is easy to forget.' },
  ],
  term: {
    clips: ['02-orders-api'],
    steps: ['Deploy', 'POST an order', 'Read it back', 'Run the tests'],
    ranges: [
      { src: 0, a: 1.0, b: 9.2, speed: 4, step: 0, cap: 'deploy.sh: role, table, function, HTTP API and permission. 8.0 s wall-clock (shown at 4x).' },
      { src: 0, a: 9.2, b: 10.4, step: 0, cap: 'It prints the API endpoint. Every route lives on that port.' },
      { src: 0, a: 15.0, b: 18.4, step: 1, cap: 'POST /orders returns 201. The Lambda computed total 19 from 2 x 9.5.' },
      { src: 0, a: 19.2, b: 21.6, step: 2, cap: 'GET /orders/{id} returns the same order, read back from DynamoDB.' },
      { src: 0, a: 22.6, b: 26.2, step: 3, cap: '10 tests over HTTPS against the real endpoint, nothing mocked. 10 passed.' },
    ],
  },
  card: { kind: 'failure', dur: 10.5 },
},
3: {
  n: 3, slug: 'part-3',
  title: 'Three permission mistakes that pass the first call',
  coverTitle: 'Three permission mistakes that pass the first call',
  sub: 'EventBridge, Step Functions and SNS on AWS Emulator',
  vsub: 'EventBridge, Step Functions and SNS on AWS Emulator',
  stat: 'FailedEntryCount: 0', statLabel: 'and the event never arrived', statSize: 54, vStatSize: 66,
  next: 'Every command and log is in the repo',
  diagram: {
    L: `flowchart TB
  subgraph Intake["Intake"]
    direction LR
    G["HTTP API<br/>orders-api"] --> L["Lambda<br/>orders-api"] --> B["EventBridge<br/>bus orders"] --> I["SQS<br/>order-intake"]
  end
  subgraph Workflow["Workflow"]
    direction LR
    S["Step Functions<br/>order-workflow"] --> N["SNS<br/>order-events"]
    N --> E["SQS<br/>order-email"]
    N --> A["SQS<br/>order-analytics"]
  end
  Intake -->|"EventBridge Pipe"| Workflow`,
    P: `flowchart TB
  L["HTTP API + Lambda<br/>orders-api"] --> B["EventBridge bus orders"] --> I["SQS order-intake"] -->|"Pipe"| S["Step Functions"] --> N["SNS order-events"]
  N --> E["SQS order-email"]
  N --> A["SQS order-analytics"]`,
  },
  stages: [
    { show: ['G', 'L', 'Intake'], cap: 'POST /orders saves the order as PENDING and puts an OrderPlaced event' },
    { show: ['B', 'I'], cap: 'An EventBridge rule sends the event to an SQS queue' },
    { show: ['S', 'Workflow'], cap: 'A Pipe starts the Step Functions workflow from that queue' },
    { show: ['N', 'E', 'A'], cap: 'The workflow publishes to SNS, which fans out to two queues' },
    { mark: ['S', 'e:B>I', 'e:N>E', 'e:N>A'], cap: 'Three of these links need a policy or a role trust. I left each one out on purpose.' },
  ],
  term: {
    clips: ['03-break-and-fix', '03-event-driven'],
    steps: ['The app works', 'Publish succeeds', 'Nothing arrives', 'Add the policy', 'Now it arrives'],
    ranges: [
      { src: 1, a: 15.0, b: 20.0, step: 0, cap: 'The app: an order of 1501 goes PENDING, then REJECTED, because the limit is 1000.' },
      { src: 0, a: 1.3, b: 3.3, step: 1, cap: 'Mistake 1: the queue has no policy for SNS. sns publish still prints a MessageId.' },
      { src: 0, a: 4.6, b: 7.2, step: 2, cap: 'receive-message prints null. The message never arrived. The emulator log has a WARN.' },
      { src: 0, a: 9.0, b: 11.4, step: 3, cap: 'The fix is a queue policy that lets sns.amazonaws.com send, limited to this topic.' },
      { src: 0, a: 13.4, b: 17.0, speed: 1.5, step: 3, cap: 'Attach the policy, then publish again.' },
      { src: 0, a: 19.2, b: 22.2, step: 4, cap: 'after-fix arrives. before-fix never did.' },
    ],
  },
  card: { kind: 'cases', dur: 10.5 },
},
4: {
  n: 4, slug: 'part-4',
  title: 'Semantic search, no AWS account',
  coverTitle: 'Semantic search with no AWS account',
  sub: "S3 Vectors on AWS Emulator, and the one thing it can't fake",
  vsub: "S3 Vectors on AWS Emulator. Bedrock embeddings are the one thing it can't fake.",
  stat: '12.6 ms', statLabel: 'median search round trip on 40 vectors', statSize: 150, vStatSize: 170,
  next: 'Every command and log is in the repo',
  diagram: {
    L: `flowchart LR
  C["catalog.json<br/>40 products"] -->|"ingest.py"| M["BGE small<br/>local CPU model"]
  M -->|"PutVectors"| V[("S3 Vectors<br/>index products")]
  Q["search.py"] -->|"embed the query"| M
  Q -->|"POST /search"| G["HTTP API"]
  G --> L["Lambda<br/>search-api"]
  L -->|"QueryVectors"| V`,
    P: `flowchart TB
  C["catalog.json<br/>40 products"] -->|"ingest.py"| M["BGE small<br/>local CPU model"]
  M -->|"PutVectors"| V[("S3 Vectors<br/>index products")]
  Q["search.py"] -->|"embed the query"| M
  Q -->|"POST /search"| G["HTTP API"]
  G --> L["Lambda<br/>search-api"]
  L -->|"QueryVectors"| V`,
  },
  stages: [
    { show: ['M'], cap: 'No Bedrock model runs here, so a small local model, BGE small, makes the embeddings' },
    { show: ['C', 'V'], cap: 'ingest.py embeds 40 products and puts the vectors in S3 Vectors' },
    { show: ['Q'], cap: 'search.py embeds the query text on the Mac' },
    { show: ['G', 'L'], cap: 'The HTTP API and the Lambda only ever see the vector, never the text' },
    { show: [], cap: 'The Lambda turns category and price into a metadata filter and calls QueryVectors' },
  ],
  term: {
    clips: ['04-bedrock-stub', '04-semantic-search'],
    steps: ['Ask Bedrock', 'No model runs', 'Search', 'Add a filter'],
    ranges: [
      { src: 0, a: 1.0, b: 6.2, speed: 2, step: 0, cap: 'First try: ask the emulator for a Titan Text Embeddings V2 vector.' },
      { src: 0, a: 6.2, b: 9.2, step: 1, cap: 'HTTP 424 ModelErrorException. No model runs, so no embedding comes back.' },
      { src: 1, a: 0.0, b: 2.0, step: 2, cap: 'Search with a local embedding and the HTTP API, Lambda and S3 Vectors on the emulator.' },
      { src: 1, a: 2.0, b: 5.5, step: 2, cap: 'The insulated steel bottle is first at distance 0.280. Lower is closer.' },
      { src: 1, a: 8.0, b: 11.5, step: 3, cap: 'Add category kitchen and a maximum price of 30. The humidifier drops out.' },
    ],
  },
  card: { kind: 'numbers', dur: 7.2, cap: 'Emulator figures on 40 vectors. They say nothing about AWS.',
    items: [['12.6 ms', 'median round trip, 50 runs'], ['424', 'Bedrock embedding call on the emulator'], ['3/3', 'expected products in the top 3'], ['500', 'HTTP API answer without s3vectors:GetVectors']] },
},
5: {
  n: 5, slug: 'part-5', release: 'v1.0.1348',
  title: '123 drone positions in, 9 stored',
  coverTitle: '123 drone positions in, 9 stored',
  sub: 'IoT Core and a Location geofence on AWS Emulator',
  vsub: 'IoT Core and a Location geofence on AWS Emulator. One IoT action does nothing.',
  stat: '9 / 123', statLabel: 'positions kept in the tracker history', statSize: 150, vStatSize: 170,
  next: 'Next: an OTA rollout to 5 robots with IoT Jobs',
  diagram: {
    L: `flowchart LR
  T["AWS IoT Core<br/>fly.py: 123 points"] -->|"altitude_alert"| N["SNS<br/>drone-alerts"]
  T --> Q["SQS position-feed<br/>rule track_position<br/>then relay.py"]
  Q --> K["Location tracker<br/>geofence<br/>DEMO-ZONE"]
  K --> E["EventBridge<br/>then Lambda"]
  E --> D[("DynamoDB<br/>flight-incidents")]
  E --> N`,
    P: `flowchart TB
  T["AWS IoT Core<br/>fly.py: 123 points"] -->|"altitude_alert"| N["SNS<br/>drone-alerts"]
  T --> Q["SQS position-feed<br/>rule track_position<br/>then relay.py"]
  Q --> K["Location tracker<br/>geofence<br/>DEMO-ZONE"]
  K --> E["EventBridge<br/>then Lambda"]
  E --> D[("DynamoDB<br/>flight-incidents")]
  E --> N`,
  },
  stages: [
    { show: ['T'], cap: 'A synthetic drone publishes 123 positions to IoT Core, one every 2 seconds' },
    { show: ['N'], cap: 'One rule sends the 12 points above 120 m to SNS as altitude alerts' },
    { show: ['Q'], cap: 'The IoT location action stored nothing here, so a queue and a relay script carry the positions' },
    { show: ['K'], cap: 'The tracker is linked to a geofence collection and checks each position against DEMO-ZONE' },
    { show: ['E', 'D'], cap: 'ENTER and EXIT go through EventBridge to a Lambda that writes DynamoDB and alerts SNS' },
  ],
  term: {
    clips: ['05-drone-geofence'],
    crop: '1120:720:0:0',
    steps: ['Publish', 'Relay', 'Incidents', 'Alerts'],
    ranges: [
      { src: 0, a: 0.8, b: 3.2, step: 0, cap: 'demo.sh flies 123 points: 29 inside DEMO-ZONE, 12 above 120 m. Each one goes to IoT Core.' },
      { src: 0, a: 3.2, b: 4.2, speed: 0.6, step: 1, cap: 'relay.py moves the positions from the queue into the tracker.' },
      { src: 0, a: 4.2, b: 5.6, speed: 0.6, step: 2, cap: 'DynamoDB has one ENTER and one EXIT for DEMO-ZONE.' },
      { src: 0, a: 9.4, b: 12.0, step: 3, cap: 'The ops inbox holds 12 ALTITUDE alerts and 2 GEOFENCE alerts.' },
      { src: 0, a: 12.0, b: 14.8, step: 3, cap: 'The first altitude alert: 125.0 m, above the 120 m limit.' },
    ],
  },
  card: { kind: 'numbers', dur: 7.2, cap: 'Emulator figures from one run on release 1.0.1348. They say nothing about AWS.',
    items: [['9/123', 'positions stored, one per 30 s with TimeBased filtering'], ['12', 'alerts for points above 120 m'], ['94 s', 'into the flight when ENTER fired, EXIT at 152 s'], ['0', 'positions stored by the IoT location action']] },
},
6: {
  n: 6, slug: 'part-6', release: 'v1.0.1348',
  title: "An abort cancels only the robot that hadn't started",
  coverTitle: "An abort cancels only the robot that hadn't started",
  sub: 'An OTA rollout to 5 robots with IoT Jobs on AWS Emulator',
  vsub: "An OTA rollout to 5 robots with IoT Jobs. Four places the emulator differs from the docs.",
  stat: '1 of 5', statLabel: 'executions canceled by the abort', statSize: 150, vStatSize: 170,
  next: 'Next: 61 Kinesis records, one event, a human review',
  diagram: {
    L: `flowchart LR
  OP["rollout.py<br/>operator"] -->|"desired"| SH[("Device Shadow<br/>per robot")]
  OP -->|"version, SHA-256,<br/>signed URL"| JOB["IoT Job<br/>and abort rule"]
  JOB --> R["robot.py<br/>duck-01 to duck-05"]
  R -->|"download, hash"| S3[("S3<br/>robot-policies")]
  R -->|"reported, on success"| SH
  R -->|"SUCCEEDED or FAILED"| JOB`,
    P: `flowchart TB
  OP["rollout.py<br/>operator"] -->|"desired"| SH[("Device Shadow<br/>per robot")]
  OP -->|"version, SHA-256,<br/>signed URL"| JOB["IoT Job<br/>and abort rule"]
  JOB --> R["robot.py<br/>duck-01 to duck-05"]
  R -->|"download, hash"| S3[("S3<br/>robot-policies")]
  R -->|"reported, on success"| SH
  R -->|"SUCCEEDED or FAILED"| JOB`,
  },
  stages: [
    { show: ['OP', 'SH'], cap: 'rollout.py writes the wanted version into each robot\'s Device Shadow' },
    { show: ['JOB'], cap: 'It also creates an IoT Job with the version, a SHA-256 and a signed URL' },
    { show: ['R', 'S3'], cap: 'Each robot downloads the file from S3, checks the hash and runs a boot test' },
    { show: [], cap: 'It reports SUCCEEDED or FAILED to the job, and updates its shadow only on success' },
    { mark: ['JOB'], cap: 'The abort rule cancels the job at 35% FAILED once 4 robots have run. Only QUEUED executions are canceled.' },
  ],
  term: {
    clips: ['06-robot-fleet-ota'],
    crop: '1240:600:0:0',
    steps: ['Before the rollout', 'Rollout walk-v2', 'Rollout walk-v3', 'The abort'],
    ranges: [
      { src: 0, a: 0.4, b: 2.8, step: 0, cap: 'Five robots report walk-v1. No job exists yet.' },
      { src: 0, a: 3.4, b: 5.6, step: 1, cap: 'rollout.py walk-v2 sets desired and creates one job for all five.' },
      { src: 0, a: 6.4, b: 10.4, speed: 1.6, step: 1, cap: 'Each robot downloads the file, checks the SHA-256 and reports.' },
      { src: 0, a: 10.6, b: 13.4, step: 1, cap: 'The job is COMPLETED with 5 succeeded. Every robot reports walk-v2.' },
      { src: 0, a: 15.4, b: 17.8, step: 2, cap: 'Next, walk-v3. This job carries the abort rule: cancel at 35% FAILED once 4 robots have run.' },
      { src: 0, a: 17.8, b: 20.4, step: 2, cap: 'duck-01 and duck-02 install walk-v3 and succeed.' },
      { src: 0, a: 20.4, b: 22.4, speed: 0.8, step: 3, cap: 'duck-03 and duck-04 are made to fail the boot check. Both report FAILED.' },
      { src: 0, a: 22.6, b: 26.2, step: 3, cap: 'The job is CANCELED: 2 succeeded, 2 failed, and duck-05 was canceled before it started.' },
      { src: 0, a: 26.2, b: 29.4, step: 3, cap: 'duck-01 and duck-02 keep walk-v3. An abort is not a rollback.' },
    ],
  },
  card: { kind: 'numbers', dur: 7.2, cap: 'Emulator figures on 5 simulated robots, release 1.0.1348. They say nothing about AWS.',
    items: [['1/5', 'executions canceled, the one still QUEUED'], ['35%', 'FAILED threshold, once 4 robots have executed'], ['7/7', 'tests passed in 4.28 s against the emulator'], ['null', 'reasonCode and comment on the canceled job']] },
},
7: {
  n: 7, slug: 'part-7', release: 'v1.0.1348',
  title: 'One event from 61 records, still one after two replays',
  coverTitle: 'One event from 61 Kinesis records, still one after two replays',
  sub: 'Locked evidence and human review on AWS Emulator',
  vsub: 'Kinesis, DynamoDB, Step Functions and S3 Object Lock on AWS Emulator',
  stat: '1 row', statLabel: 'after 61 records and two replays', statSize: 150, vStatSize: 170,
  next: 'Every command and log is in the repo',
  diagram: {
    L: `flowchart LR
  C["camera_sim.py<br/>61 records<br/>PutRecord"] --> K["Kinesis<br/>detections"]
  C --> S3[("S3 bucket<br/>Object Lock<br/>COMPLIANCE")]
  K --> D["Lambda<br/>dwell-engine<br/>one transaction"]
  D --> EV[("DynamoDB<br/>events")]
  EV --> SF["Step Functions<br/>started by a stream<br/>INSERT, then waits"]
  H["review.py<br/>SendTaskSuccess"] --> SF`,
    P: `flowchart TB
  C["camera_sim.py<br/>61 records<br/>PutRecord"] --> K["Kinesis<br/>detections"]
  C --> S3[("S3 bucket<br/>Object Lock<br/>COMPLIANCE")]
  K --> D["Lambda<br/>dwell-engine<br/>one transaction"]
  D --> EV[("DynamoDB<br/>events")]
  EV --> SF["Step Functions<br/>started by a stream<br/>INSERT, then waits"]
  H["review.py<br/>SendTaskSuccess"] --> SF`,
  },
  stages: [
    { show: ['C', 'K'], cap: 'A synthetic camera sends 61 records to Kinesis, one per minute of crane time' },
    { show: ['S3'], cap: 'The clip goes to an S3 bucket with Object Lock in COMPLIANCE mode' },
    { show: ['D', 'EV'], cap: 'A Lambda turns one idle span into one event in a DynamoDB transaction. A replay writes nothing new.' },
    { show: ['SF'], cap: 'Each new event starts one Step Functions workflow that waits for a person' },
    { show: ['H'], cap: 'review.py sends the decision with the task token. Only a CONFIRMED event gets a cost.' },
  ],
  term: {
    clips: ['07-evidence-pipeline'],
    crop: '1200:720:0:0',
    steps: ['Send', 'Pending event', 'Review', 'Try to delete'],
    ranges: [
      { src: 0, a: 1.6, b: 4.4, step: 0, cap: 'camera_sim.py sends 61 records and a clip that is locked for 60 s.' },
      { src: 0, a: 6.0, b: 8.4, step: 1, cap: 'One event came out: PENDING, 3600 seconds, 3 workers, no cost yet.' },
      { src: 0, a: 12.2, b: 14.6, step: 2, cap: 'review.py approves it and the event becomes CONFIRMED.' },
      { src: 0, a: 16.4, b: 19.0, step: 2, cap: 'Now it has estimated_cost 240000 VND: 1 hour, 3 workers, 80,000 per worker-hour.' },
      { src: 0, a: 20.2, b: 23.4, step: 3, cap: 'Deleting the clip version the event points to is denied: AccessDenied, protected by object lock.' },
    ],
  },
  card: { kind: 'numbers', dur: 7.2, cap: 'Emulator figures, release 1.0.1348. The cost rate is a number I made up.',
    items: [['1 row', 'for the event after 61 records and two replays'], ['240000', 'VND, added only after a person confirmed'], ['9 tests', 'passed in 67.89 s'], ['488ms', 'to send 61 records and upload the clip']] },
},
8: {
  n: 8, slug: 'part-8', release: 'v1.0.1344', date: '2026\u201112\u201124', // non-breaking hyphens, the 9:16 end card wrapped inside the date
  title: '6 good payments hit the dead-letter queue without running once',
  coverTitle: '6 good payments hit the dead-letter queue without running once',
  sub: 'SQS batches on AWS Emulator: payment webhooks and a points ledger',
  vsub: 'SQS batches on AWS Emulator. One bad message sent all ten to the dead-letter queue.',
  stat: '3 of 9', statLabel: 'points arrived with the naive worker', statSize: 150, vStatSize: 170,
  next: 'Every command and log is in the repo',
  diagram: {
    L: `flowchart TB
  subgraph In["Receive"]
    direction LR
    G["gateway.py"] -->|"POST + x-signature"| API["HTTP API"] --> R["Lambda<br/>wh-receiver"]
  end
  subgraph Work["Process"]
    direction LR
    Q["SQS<br/>wh-payments"] -->|"batch of 10"| W["Lambda<br/>wh-worker"]
    Q -->|"after 3 receives"| D["SQS<br/>DLQ"]
    W --> O[("wh-orders")]
    W --> P[("wh-points")]
  end
  In -->|"202 after SendMessage"| Work`,
    P: `flowchart TB
  G["gateway.py"] -->|"POST + x-signature"| API["HTTP API"]
  API --> R["Lambda wh-receiver"]
  R -->|"202 after SendMessage"| Q["SQS wh-payments"]
  Q -->|"batch of 10"| W["Lambda wh-worker"]
  Q -->|"after 3 receives"| D["SQS DLQ"]
  W --> O[("wh-orders")]
  W --> P[("wh-points")]`,
  },
  stages: [
    { show: ['G', 'API', 'In'], cap: 'A gateway script posts a signed "order paid" webhook to an HTTP API' },
    { show: ['R'], cap: 'The receiver checks the signature and the body, sends the message to SQS and answers 202' },
    { show: ['Q', 'W', 'Work'], cap: 'A worker Lambda reads the queue in batches of 10' },
    { show: ['O', 'P'], cap: 'It marks the order PAID and credits 1 point for every 10,000 VND' },
    { show: ['D'], cap: 'After 3 receives, SQS moves a message to the dead-letter queue' },
  ],
  term: {
    clips: ['08-payment-webhook'],
    crop: '920:770:0:28',
    steps: ['Race, naive', 'Race, fixed', 'Batch, naive', 'Batch, fixed'],
    ranges: [
      { src: 0, a: 7.4, b: 11.6, step: 0, cap: 'Two runs of one 10 point payment at once. The naive worker credits 20 points.' },
      { src: 0, a: 14.8, b: 19.0, step: 1, cap: 'The fixed worker puts the check inside the write. Same two runs: 10 points.' },
      { src: 0, a: 26.6, b: 30.9, step: 2, cap: 'Batch of 10, one for a missing order. Naive: 3 of 9 points, 10 messages in the DLQ.' },
      { src: 0, a: 30.9, b: 34.7, step: 3, cap: 'Partial batch response: 9 of 9 points, and only the bad message in the DLQ.' },
    ],
  },
  card: { kind: 'numbers', dur: 7.2, cap: 'Emulator figures, release 1.0.1344. They say nothing about AWS.',
    items: [['3→9', 'points of 9 from the batch, naive then fixed'], ['10→1', 'messages in the DLQ, naive then fixed'], ['20→10', 'points for one payment in the forced race'], ['12', 'points after 3 sends of one payment, both modes']] },
},
// Standalone article, not part of the series: build with XMEDIA_OUT=../../content/x
9: {
  n: 9, slug: '2026-12-26-aws-sandbox', release: 'v1.0.1344', date: '2026\u201112\u201125', hub: 'AWS Builder Center',
  tag: 'AWS WORKSHOP SANDBOX',
  title: 'Real Bedrock embeddings in a free AWS sandbox',
  coverTitle: 'Real Bedrock embeddings in a free AWS workshop sandbox',
  sub: 'Titan Text Embeddings V2 on AWS, vectors on AWS Emulator',
  vsub: 'Titan Text Embeddings V2 runs on AWS. The vectors stay on AWS Emulator.',
  stat: '8 h', statLabel: 'temporary AWS account, no credit card', statSize: 150, vStatSize: 170,
  next: 'The script and the README are in the repo',
  diagram: {
    L: `flowchart LR
  C["40 products<br/>8 queries"] --> P["bedrock_compare.py"]
  P <-->|"384 floats"| B["BGE small<br/>local CPU model"]
  P <-->|"1024 floats"| T["AWS sandbox<br/>Bedrock Titan V2"]
  P --> V[("S3 Vectors<br/>on AWS Emulator<br/>two indexes")]`,
    P: `flowchart TB
  C["40 products, 8 queries"] --> P["bedrock_compare.py"]
  P <-->|"384 floats"| B["BGE small<br/>local CPU"]
  P <-->|"1024 floats"| T["AWS sandbox<br/>Bedrock Titan V2"]
  P --> V[("S3 Vectors<br/>on AWS Emulator")]`,
  },
  stages: [
    { show: ['C', 'P'], cap: 'One script embeds 40 products and 8 queries with two models' },
    { show: ['B'], cap: 'BGE small runs on my Mac and returns 384 floats' },
    { show: ['T'], cap: 'Titan V2 runs on real AWS, in a temporary workshop account, and returns 1024' },
    { show: ['V'], cap: 'Each model gets its own S3 Vectors index. Every search runs on the emulator.' },
  ],
  ranks: { cap: 'They disagreed on first place 3 times in 8. Green is the product I expected.',
    rows: [
      ['shoes for muddy forest paths', 'trail-runners', 'hiking-boots', 'hiking-boots'],
      ['sleep warm under the stars in the mountains', 'throw-blanket', 'sleeping-bag', 'sleeping-bag'],
      ['light to see the trail at night', 'headlamp', 'trail-runners', 'headlamp'],
    ] },
  card: { kind: 'numbers', dur: 7.2, cap: '8 queries on 40 products. An illustration, not a benchmark.',
    items: [['8/8', 'expected product in the top 3, both models'], ['6→7', 'of 8 ranked first, BGE then Titan'], ['362\u00a0ms', 'per query with Titan, Vietnam to us-east-1'], ['16\u00a0ms', 'per query with BGE on my Mac']] },
},
10: {
  n: 10, slug: '2026-12-28-amplify-kitchen/part-1', tag: 'AWS AMPLIFY GEN 3', hub: 'AWS Builder Center', foot: 'Not an entry. Just building along.',
  coverTitle: "A hackathon I can't enter, so I'm building along",
  sub: 'Amplify Your Ideas explained, and a first run with no AWS account',
  stat: '200 []', statLabel: 'what a missing database policy looks like', statSize: 128,
},
11: {
  n: 11, slug: '2026-12-28-amplify-kitchen/part-2', tag: 'AWS AMPLIFY GEN 3', hub: 'AWS Builder Center', foot: 'github.com/vovanduc/amplify-kitchen-screen',
  coverTitle: 'The order number gave it away',
  sub: 'A kitchen screen on Amplify Gen 3, running locally with no AWS account',
  stat: '8 \u2192 16', statLabel: 'my next order id, after 7 orders somewhere else', statSize: 128,
},
12: {
  n: 12, slug: '2026-12-28-amplify-kitchen/part-3', tag: 'AWS AMPLIFY GEN 3', hub: 'AWS Builder Center', foot: 'github.com/vovanduc/amplify-kitchen-screen',
  coverTitle: 'I planted 10 permission mistakes',
  sub: 'Row level security on Amplify Gen 3, and which checks notice when it breaks',
  stat: '3 / 10', statLabel: 'noticed by the linter', statSize: 128,
},
};
