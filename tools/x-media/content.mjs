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
};
