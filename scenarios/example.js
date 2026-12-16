// YOUR SCENARIOS
// This file is yours: git ignores it, so change it freely. It starts as a copy of scenarios/example.js.
// Save it and switch back to the page: the list updates by itself.

import {
    // Before the scenario (optional)
    approvedTransaction,
    completed,

    // Requests: each one starts from a default body and takes only the changes
    transaction,
    modification,
    authProviderTransaction,

    // Checks on the response
    status,
    state,
    equals,
    contains,
    isPresent,
    isAbsent,
    emptyContent,

    // Helper: combines a default body with changes
    merge,
} from '../src/scenario-kit.js';

// Every scenario has:
//   name     unique. Each ' \\ ' makes a category on the page: 'Gateway \\ Refund \\ Partial' is Gateway > Refund > Partial.
//            Always write the backslash twice: JavaScript drops a single one
//   given    optional: what must exist first, e.g. an approved transaction to refund
//   request  what to send. Write only what differs from the default request
//   expect   the checks the response must pass
//
// Keep scenarios you are not running now in scenarios/archive/, and copy them back when you need them.
// More examples and every check are in README.md.
export const scenarios = [
    {
        name: 'Gateway \\ Ecom authorisation',

        // Send a gateway transaction of 52.33...
        request: () => transaction({
            transactionMethod: {
                intent: 'Authorisation',
                entryType: 'Ecom'
            },
            amounts: { transaction: 52.33 },
        }),

        // ...and expect it to be authorised for the full amount
        expect: [
            status(200),
            state('Authorised'),
            equals('fundingData.providerResponse.authorisedAmount', 52.33),
        ],
    },
    {
        name: 'Gateway \\ Refund \\ Partial refund of a purchase',

        // First: a purchase of 10 that was approved. Its id is then ctx.systemTransactionId
        given: approvedTransaction({
            transactionMethod: { intent: 'Purchase' },
            amounts: { transaction: 10 },
        }),

        // Then: refund 4 of it...
        request: ctx => modification(ctx.systemTransactionId, {
            operation: 'Refund',
            amounts: { transaction: 4 },
        }),

        // ...and expect the refund to be accepted
        expect: [
            status(200),
            state('Authorised'),
        ],
    },
];
