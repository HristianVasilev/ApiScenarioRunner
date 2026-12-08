import { stateName } from './config.js';
import { transaction } from './requests.js';

// A precondition is a function: ctx => data that is added to ctx. It throws if the state cannot be created.

// Provides ctx.systemTransactionId of a successful gateway transaction
export const approvedTransaction = changes => async ({ send }) => {
    const { status, body } = await send(transaction(changes));
    if (status !== 200 || stateName(body?.state) !== 'Authorised' || !body.systemTransactionId) {
        throw new Error(`The transaction was not approved (status ${status}, state '${stateName(body?.state)}')`);
    }
    return { systemTransactionId: body.systemTransactionId };
};
