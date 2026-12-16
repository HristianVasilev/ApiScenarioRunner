# API scenario runner

Select scenarios, run them one after another and copy the logs: URL, request body, response body and validations.
Needs only Node 20.6 or newer, no packages.

## Run

1. Once: copy `.env.example` to `.env` and fill in the keys.
2. Double-click `start.cmd`, or run `npm start` and open http://localhost:4600.
   The first start creates your own `scenarios/scenarios.js` from `scenarios/example.js`.

Every log is also saved in `results/`. Request and response bodies are **not masked**, so check a log for
real credentials before you share it. Authorisation headers are never logged.
Running a scenario in `qa` creates real data in the shared QA environment.

Results: **passed**, **failed** (a validation does not match) or **error** (the precondition or the connection failed).

## Files

Everything you edit is in `scenarios/`. Everything in `src/` is the tool itself.

| In `scenarios` | Responsibility |
|---|---|
| `scenarios.js` | Your scenarios to run next. Yours alone: git ignores it, so pulling updates never changes it |
| `archive/` | Your older scenarios, also ignored by git. Copy the ones you need back into `scenarios.js` |
| `example.js` | The template that `scenarios.js` is created from. Delete `scenarios.js` to start again from it |

| In `src` | Responsibility |
|---|---|
| `scenario-kit.js` | Everything a scenario can use, in one import |
| `steps/` | What scenarios are built from: preconditions, default requests, assertions |
| `engine/` | Runs a scenario and creates its log |
| `http/` | Signs and sends requests |
| `config/` | Environments and service hosts. Edit only to add a service or an environment |
| `web/` | Local server; the page itself is in `web/page/` |
| `utils/` | Shared helpers |

## Add a scenario

Add an entry with a unique name to `scenarios/scenarios.js`. Describe only what differs from the default request.
The page shows it after you save the file and switch back.

```js
{
    name: 'Gateway \\ Full refund',
    given: approvedTransaction({ transactionMethod: { intent: 'Purchase' } }),   // optional, one or an array
    request: ctx => modification(ctx.systemTransactionId, { operation: 'Refund' }),
    expect: [status(200), state('Authorised'), equals('stateData.code', 'CRD000')],
}
```

`undefined` removes a property from the default body: `transaction({ shopper: undefined })`.

### Categories

The page puts a scenario in a category when its name contains ` \ ` (a backslash with a space on each side).
Each part before a ` \ ` is a category, so categories can be nested.
In the scenario file, write the backslash twice (`\\`), because JavaScript drops a single one:

| Name | Shown on the page as |
|---|---|
| `ANI \\ Visa \\ All names match` | ANI › Visa › All names match |
| `ANI \\ Missing shopper first name` | ANI › Missing shopper first name |
| `Smoke test` | Smoke test, not in a category |

A dash does not create a category: `Non-3DS authorisation` stays one name.
Scenarios that start with the same category are shown together, in the order of `scenarios.js`.

### Imports

A scenario file needs one import, from `src/scenario-kit.js`. `scenarios.js` already imports everything;
a file in `scenarios/archive/` imports with one more `../`:

```js
import { transaction, status, state, equals } from '../../src/scenario-kit.js';
```

### Any other precondition

`completed` sends any request before the scenario. `save` keeps response values in `ctx` for the next steps:

```js
given: completed({
    request: () => authProviderTransaction('adyen', { amounts: { transaction: 10 } }),
    expect: [status(200), state('Authorised')],
    save: { processorId: 'processorTransactionId' },   // ctx.processorId
}),
```

### Any other endpoint

A request is a plain object, so an endpoint without a default request needs no new code:

```js
request: ctx => ({ service: 'gateway', method: 'GET', path: `/api/v1/transactions/${ctx.systemTransactionId}` }),
```

### Assertions

`status(200)`, `state('Authorised')`, `equals(path, value)`, `contains(path, value)`, `isPresent(path)`,
`isAbsent(path)`, `emptyContent()`. Array items are read by index: `equals('items.0.code', 'A')`.
