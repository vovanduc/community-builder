---
title: "I planted 10 permission mistakes in an Amplify app. The linter noticed 3"
date: 2026-12-28
topic: Serverless × AWS — row level security mistakes in Amplify Gen 3, and which checks catch them
status: draft
serves: [aws-cb]
canonical_hub: AWS Builder Center
series: "Building along with a hackathon I can't enter, part 3"
tags: [aws-amplify, serverless, postgresql, row-level-security, security]
code: https://github.com/vovanduc/amplify-kitchen-screen/tree/part-3
---

# I planted 10 permission mistakes in an Amplify app. The linter noticed 3

My kitchen screen serves several restaurants from one database, on the new AWS Amplify. What keeps them apart is a few lines of SQL: Postgres grants and row level security. If one line is wrong, restaurant A reads restaurant B's orders, and the page looks fine to both.

So I broke it on purpose, ten times, on my Mac. After each mistake I ran three checks and wrote down which of them noticed. You can repeat the whole thing without an AWS account. It needs Docker, Node 22.12 or newer and AWS CLI 2.43.0 or newer.

```bash
git clone --branch part-3 https://github.com/vovanduc/amplify-kitchen-screen
cd amplify-kitchen-screen && npm install
aws amplifygen3 local run        # leave it running
npm run mistakes                 # same folder, second terminal, about a minute
```

## Three checks

**The linter** is `aws amplifygen3 local db lint`, part of the Amplify commands in the AWS CLI. It reads the schema and never makes a request.

**Two restaurants** is the test I already had. A adds an order, then B tries to read it, finish it, and so on.

**The newcomer** is new. It signs up a restaurant that has done nothing, asks the database for every table, view and function the API exposes, and calls each one. All of them have to come back empty.

```mermaid
flowchart LR
    M[One planted mistake] --> L[Linter reads the schema]
    M --> T[A and B use the API]
    M --> N[A newcomer calls everything exposed]
    L --> R[Who noticed?]
    T --> R
    N --> R
    R --> U[Undo, next mistake]
```

## The score

| Mistake | Linter | Two restaurants | Newcomer |
|---|---|---|---|
| 1. Row level security switched off | yes | yes | yes |
| 2. Read policy `using (true)` | no | yes | yes |
| 3. Read policy "is anyone signed in?" | no | yes | yes |
| 4. Update policy that doesn't check the new owner | yes | no | no |
| 5. View that runs as its owner | yes | no | yes |
| 6. `SECURITY DEFINER` function | no | no | yes |
| 7. Order number shared by all restaurants | no | no | no |
| 8. `unique` ticket name across restaurants | no | no | no |
| 9. Read policy missing | no | yes | no |
| 10. Read grant missing | no | yes | yes |
| **Noticed** | **3** | **5** | **6** |

The first eight let one restaurant see, guess or touch something of another's. The last two only break the app: number 9 returns an empty list, number 10 an error.

Turning the linter up to its most talkative level, `--level info`, gave the same 3. If you run it from the repo, the middle column says 8, because the repo already has the two tests I added afterwards. `git show part-2:scripts/check.mjs > scripts/check.mjs` puts the old test back.

I don't read that as a bad linter. `using (true)` on a table is exactly right for a public menu, and a tool that only sees the schema can't know that orders are private. It does find things my tests missed. Number 4 is one.

## The mistake that hides from a careful test

An update policy has two halves. `USING` picks the rows you may change, and `WITH CHECK` says what they may look like afterwards. I set the second half to `true` and let clients write `owner_id`. Now A should be able to push an order onto B's screen.

I tried it, and Postgres refused:

```text
A moves its order to B, filtered by id: 409 WRITE_CONFLICT
   B's screen: []
```

I nearly wrote that this mistake is harmless. Then I took the filter off and stopped asking for the row back (`npm run give-away` prints both):

```text
A moves its order to B, no filter, nothing returned: 204 no error
   B's screen: [{"item":"100 pizzas"}]
```

The [Postgres docs](https://www.postgresql.org/docs/current/sql-createpolicy.html) explain it. When an `UPDATE` has to read the table, for a filter on its columns or to return rows, the read policies apply as well, and to the new version of the row too. An order that now belongs to B fails A's read policy. My second request reads nothing, so only the broken update policy is left.

```mermaid
flowchart TD
    U[A sets owner_id to B] --> Q{Does the update read the table?}
    Q -->|Yes: filter or returned rows| S[Read policy also checks the new row] --> X[Refused]
    Q -->|No| W[Only the update policy applies] --> P[100 pizzas on B's screen]
```

Any sensible test filters by id. Mine would have, and it would have passed.

## Two that nobody noticed

Number 7 is an order number counted across the whole table. B filed five orders between two of A's, and A's numbers went from 49 to 55. A failed insert can use up a number too, so it's an estimate, but it's a good one. Number 8 is a ticket name that must be unique. B tries a name and gets `409`, so somebody else is using it.

No row leaks in either case, which is why nothing fired. I don't have a clever detector for these. What I added is blunt: a test that lists the columns of an order and fails when there's a new one, so I have to stop and ask what it tells the other restaurants.

With that and an unfiltered version of the ownership test, each of the ten is caught by at least one check. The set still isn't complete. It covers the ten mistakes I thought of.

## What I'd copy into another app

Start with the newcomer test. It's about 40 lines, and only two of them know about my app: which table must be readable, and how to add one order. It caught five of the first eight. It also covers views and functions that somebody adds later. It only calls functions without arguments, so one that takes parameters needs its own test.

Keep the linter in the loop as well. It's one command, and it was the only check that saw the ownership hole before I knew how to look for it.

Everything here ran on the local stack, with AWS CLI 2.44.8. I haven't repeated it on a deployed backend.
