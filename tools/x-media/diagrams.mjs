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
};
const b = await launch();
for (const [f, src] of Object.entries(D)) {
  fs.mkdirSync(`${OUT}/${f.split('/')[0]}`, { recursive:true });
  const box = await renderDiagramPNG(b, src, `${OUT}/${f}`);
  console.log(f, Math.round(box.width)+'x'+Math.round(box.height));
}
await b.close();
