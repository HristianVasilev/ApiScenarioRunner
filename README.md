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

| File in `src` | Responsibility |
|---|---|
| `preconditions.js` | 1. Create the state a scenario needs |
| `requests.js`, `http.js` | 2. Default request bodies; sign and send |
| `assertions.js` | 3. Validate the response |
| `scenarios.js` | 4. Describe the scenarios |
| `config.js` | Environments and service hosts |
| `runner.js`, `log.js`, `server.js`, `index.html` | The tool itself |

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
