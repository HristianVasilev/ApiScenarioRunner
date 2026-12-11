import { read } from '../utils/objects.js';
import { status, state } from './assertions.js';
import { transaction } from './requests.js';

/**
 * Before the scenario: sends any request and makes sure it succeeded. It is described like a scenario,
 * with a request and the checks it must pass, and can keep values from the response for the next steps.
 *
 * Preconditions run one after another, in the order of `given`. The values one keeps are in `ctx` for the
 * preconditions after it and for the scenario's request. Their requests and responses are in the log too.
 * If a check fails, or a value to keep is missing, the scenario stops with the result "error"
 * and its request is not sent.
 *
 * @param request A function that returns the request to send. It receives `ctx`, with the values kept so far.
 * @param expect The checks the response must pass, the same as a scenario's `expect`.
 * @param save Optional values to keep, as `{ nameInCtx: 'path.in.response' }`.
 * @example
 * given: completed({
 *     request: () => authProviderTransaction('adyen', { amounts: { transaction: 10 } }),
 *     expect: [status(200), state('Authorised')],
 *     save: { processorId: 'processorTransactionId' },   // ctx.processorId = the response's processorTransactionId
 * }),
 */
export const completed = ({ request, expect, save = {} }) => async ctx => {
    // 1. Send the request; it can use the values that earlier preconditions kept in ctx
    const response = await ctx.sendAsync(request(ctx));

    // 2. Stop the scenario if any check fails, and say which ones
    const failedChecks = expect.map(check => check(response)).filter(({ passed }) => !passed);
    if (failedChecks.length) {
        throw new Error(`The precondition failed: ${failedChecks.map(({ message }) => message).join('; ')}`);
    }

    // 3. Read the values to keep from the response. Each one must be there, or the scenario stops
    const keptValues = {};
    for (const [nameInCtx, pathInResponse] of Object.entries(save)) {
        keptValues[nameInCtx] = read(response.body, pathInResponse);
        if ((keptValues[nameInCtx] ?? null) === null) {
            throw new Error(`The precondition failed: The '${pathInResponse}' is not present`);
        }
    }

    // 4. The runner adds them to ctx
    return keptValues;
};

/**
 * Before the scenario: creates a gateway transaction and makes sure it was approved.
 * The scenario can then refer to it as `ctx.systemTransactionId`, for example to refund or capture it.
 * If the transaction is not approved, the scenario stops with the result "error" and its request is not sent.
 *
 * @param changes What differs from the default gateway transaction; leave it out to use the default as it is.
 * @example
 * given: approvedTransaction({ transactionMethod: { intent: 'Purchase' }, amounts: { transaction: 10 } }),
 * request: ctx => modification(ctx.systemTransactionId, { operation: 'Refund' }),
 */
export const approvedTransaction = changes => completed({
    // 1. Send a gateway transaction with the scenario's changes
    request: () => transaction(changes),

    // 2. It counts as approved only with HTTP 200 and the state Authorised
    expect: [
        status(200),
        state('Authorised'),
    ],

    // 3. Keep its id for the scenario: ctx.systemTransactionId = the response's systemTransactionId
    save: {
        systemTransactionId: 'systemTransactionId',
    },
});
