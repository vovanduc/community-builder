---
title: "Postgres, sign-in and an API in under 20 seconds with no AWS account: a kitchen screen on Amplify Gen 3"
date: 2026-12-28
topic: Serverless × AWS — building a multi-restaurant order screen on the Amplify Gen 3 local stack
status: published
serves: [aws-cb]
canonical_hub: AWS Builder Center
series: "Building along with a hackathon I can't enter, part 2"
tags: [aws-amplify, serverless, postgresql, nextjs, row-level-security]
code: https://github.com/vovanduc/amplify-kitchen-screen
code_rev: "main, CI run 52229469613"
---

# Postgres, sign-in and an API in under 20 seconds with no AWS account: a kitchen screen on Amplify Gen 3

I'm building a kitchen screen for small restaurants on the new AWS Amplify. Someone at the counter types an order, the kitchen sees it and marks it done. Several restaurants share the app and must never see each other's orders. It started as a way to follow along with [a hackathon I can't enter](https://builder.aws.com/content/3O5RQ4t2A1Xs9nn8sFh05k8orQm/aws-has-a-dollar100000-amplify-hackathon-i-cant-enter-so-im-building-along).

This version runs entirely on my Mac. The code is at [vovanduc/amplify-kitchen-screen](https://github.com/vovanduc/amplify-kitchen-screen), and its CI builds and tests the app on a GitHub runner with no AWS credentials.

[IMAGE: screen]

## Run it first

You need Docker or Finch, Node 22.12 or newer, and AWS CLI 2.43.0 or newer, the first version with the `amplifygen3` command.

```bash
git clone --branch part-2 https://github.com/vovanduc/amplify-kitchen-screen
cd amplify-kitchen-screen
npm install
aws amplifygen3 local run
```

Open `http://localhost:3000` and add a restaurant. On the CI runner, with no image cached, `local run` took 17 and 18 seconds in two builds until the dev server reported ready. On my Mac, with the image already there, it was 10.

## What an empty folder needs

I timed the commands that got me from nothing to a running project:

| Command | Time on my Mac |
|---|---|
| `npx create-next-app@latest` | 7.2 s |
| `aws amplifygen3 local init --type fullstack` | 19.1 s |
| `aws amplifygen3 local migration create --description "create orders"` | 0.4 s |
| `aws amplifygen3 local run` | 10.6 s |

After that it's code: a 150-line page, a 9-line client, 11 lines of Next.js config and 24 lines of SQL.

```mermaid
flowchart LR
    P[page.tsx in the browser] --> G[Local gateway :3001]
    subgraph Docker
    G --> S[Sign-in]
    G --> D[Data API]
    D --> R{Grants and row level security}
    R --> O[(orders)]
    end
```

I wrote no API routes and no sign-in server. The browser talks to both through Amplify's client.

## The page never mentions the restaurant

This is the query behind the kitchen list:

```ts
await backend()
  .from("orders").select("id, item, created_at").eq("status", "new").order("created_at").order("id");
```

There is no filter by restaurant, and that's deliberate. A filter in the browser is a suggestion, because anyone can call the same API without it. The rule lives in the migration:

```sql
create policy "orders_select_own" on public.orders for select
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert (item), update (status) on public.orders to authenticated;
```

The policy picks the rows. The grant on the last line picks the columns, and I like it more than I expected: a client can write `item` and move `status`, nothing else. Nobody can file an order under another restaurant, since `owner_id` isn't theirs to write. It defaults to whoever is signed in.

```mermaid
sequenceDiagram
    participant A as Restaurant A
    participant API as Data API
    participant DB as Postgres
    A->>API: insert item "pho"
    API->>DB: as A, owner_id defaults to A
    DB-->>A: 201
    A->>API: insert item "x", owner_id = B
    DB-->>API: 42501, no grant on owner_id
    API-->>A: refused
```

## The order number gave it away

My first version numbered orders the usual way, `bigint generated always as identity`. The policies were right and every test passed. A reviewer pointed at the id column, so I tried it with two restaurants:

```text
A's order id: 8
(B files 7 orders)
A's next order id: 16
```

A never saw one of B's rows. It could still tell that about seven orders went through somewhere else between its own two, because the counter is shared by the whole table. (A failed insert can use up a number as well, so it's an estimate.) With two restaurants in town, that's the neighbour's sales for the evening.

Row level security hides rows. It doesn't hide what your ids say about them. The fix is one line, `id uuid primary key default gen_random_uuid()`, and the list now sorts by `created_at`.

## A migration that applied nothing

My first run printed this and looked fine:

```text
· Applied 1 pending migration
✓ Local backend is already running
```

Then every query failed with `PGRST205`, "Could not find the table 'public.orders' in the schema cache".

`local migration create` writes a file with only comments in it. I started `local run` before I'd put my SQL there, and a migration with no statements is still a valid migration. It was recorded as applied. Filling the file in afterwards didn't help:

```text
checksum_mismatch: Migration '20261228045957_create_orders.sql' was modified after being applied
```

That refusal is correct, because an applied migration should never change. On a laptop with test data the way out is `aws amplifygen3 local destroy` and a fresh `local run`. With data you care about, put the applied file back the way it was, then write the table in a second migration. Better: write the SQL before you start the stack.

## Testing with two restaurants

`npm run check` signs up two restaurants and tries the things that must fail. All of it passes on my Mac and in CI, where a second script also clicks through the page in Chrome:

```text
ok   A adds an order
ok   order ids don't count
ok   B can't see it
ok   B can't finish it
ok   a signed-out visitor is refused
ok   A can't file an order under B
ok   A can't rewrite an item after the fact
ok   a blank or oversized item is refused
ok   an unknown status is refused
ok   A still has the order, still new
ok   A finishes it
```

"B can't finish it" deserves a second look. B's update isn't an error. It returns an empty list, so a page that only checks for errors would tell B it worked. Mine looks at how many rows came back.

## Stop is not destroy

`aws amplifygen3 local stop` takes the containers down and keeps the database. I stopped it with six orders in the table, started it again, and the open ones were still on the screen with the restaurant still signed in. `local destroy` deletes the lot. If you've used [AWS Emulator](https://builder.aws.com/content/3NxHlhlvV8YhXcAYJ3SuacskhQb/aws-emulator-on-my-mac-49-s-to-build-801percent-fidelity-and-all-state-lost-on-stop), where stopping loses everything, this is the opposite default.

## What's missing

The kitchen has to press Refresh. A cook with wet hands won't, so this isn't a kitchen screen yet. New accounts don't confirm their email either, and I haven't deployed any of it, so I can't say how it behaves on AWS.

## This post on other sites

* [AWS Builder Center](https://builder.aws.com/content/3OAn1KVTwn1zSyxkldijOOLgIRg/postgres-sign-in-and-an-api-in-under-seconds-with-no-aws-account-a-kitchen-screen-on-amplify-gen): the original
* [DEV.to](https://dev.to/vovanduc/postgres-sign-in-and-an-api-in-under-20-seconds-with-no-aws-account-a-kitchen-screen-on-amplify-1hg0)
* [Viblo](https://viblo.asia/p/postgres-dang-nhap-va-api-trong-chua-toi-20-giay-khong-can-tai-khoan-aws-man-hinh-bep-tren-amplify-gen-3-wlVmR9P145Z): Vietnamese version
* [X Article](https://x.com/leebin89/article/2138091111243722929)
