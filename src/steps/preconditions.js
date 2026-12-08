import { read } from '../utils/objects.js';
import { status, state } from './assertions.js';
import { transaction } from './requests.js';

// A precondition is a function: ctx => data that is added to ctx. It throws if the state cannot be created.

// Any request as a precondition, described like a scenario.
// save: { nameInCtx: 'path.in.response' } makes response values available to the next steps
export const completed = ({ request, expect, save = {} }) => async ctx => {
    const response = await ctx.sendAsync(request(ctx));
    const failed = expect.map(assertion => assertion(response)).filter(({ passed }) => !passed);
    if (failed.length) {
        throw new Error(`The precondition failed: ${failed.map(({ message }) => message).join('; ')}`);
    }

    const saved = {};
    for (const [name, path] of Object.entries(save)) {
        saved[name] = read(response.body, path);
        if ((saved[name] ?? null) === null) {
            throw new Error(`The precondition failed: The '${path}' is not present`);
        }
    }
    return saved;
};

// Provides ctx.systemTransactionId of a successful gateway transaction
export const approvedTransaction = changes => completed({
    request: () => transaction(changes),
    expect: [status(200), state('Authorised')],
    save: { systemTransactionId: 'systemTransactionId' },
});
