# API scenario runner

Select scenarios, run them one after another and copy the logs: URL, request body, response body and validations.
Needs only Node 20.6 or newer, no packages.

## Run

1. Once: copy `.env.example` to `.env` and fill in the keys.
2. Double-click `start.cmd`, or run `npm start` and open http://localhost:4600.

Every log is also saved in `results/`. Request and response bodies are **not masked**, so check a log for
real credentials before you share it. Authorisation headers are never logged.
Running a scenario in `qa` creates real data in the shared QA environment.

Results: **passed**, **failed** (a validation does not match) or **error** (the precondition or the connection failed).

## Files

| In `src` | Responsibility |
|---|---|
| `scenarios.js` | The scenarios to run next. The only file to edit for a new one |
| `archive/` | Older scenarios, ignored by git. Copy the ones you need back into `scenarios.js` |
| `steps/` | What scenarios are built from: preconditions, default requests, assertions |
| `engine/` | Runs a scenario and creates its log |
| `http/` | Signs and sends requests |
| `config/` | Environments and service hosts. Edit only to add a service or an environment |
| `web/` | Local server; the page itself is in `web/page/` |
| `utils/` | Shared helpers |

## Add a scenario

Add an entry with a unique name to `src/scenarios.js`. Describe only what differs from the default request.
The page shows it after you save the file and switch back.

```js
{
    name: 'Gateway - Full refund',
    given: approvedTransaction({ transactionMethod: { intent: 'Purchase' } }),   // optional, one or an array
    request: ctx => modification(ctx.systemTransactionId, { operation: 'Refund' }),
    expect: [status(200), state('Authorised'), equals('stateData.code', 'CRD000')],
}
```

`undefined` removes a property from the default body: `transaction({ shopper: undefined })`.

### Any other precondition

`completed` sends any request before the scenario. `save` keeps response values in `ctx` for the next steps:

```js
given: completed({
    request: () => providerTransaction('adyen', { amounts: { transaction: 10 } }),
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
