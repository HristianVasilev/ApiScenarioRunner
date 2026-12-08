import { approvedTransaction } from './preconditions.js';
import { transaction, modification, providerTransaction, shopper } from './requests.js';
import { status, state, equals, isPresent } from './assertions.js';

// Examples, one per typical case. Replace them with your own scenarios.
export const scenarios = [
    {
        name: 'Gateway - Ecom authorisation',
        request: () => transaction({
            transactionMethod: { intent: 'Authorisation', entryType: 'Ecom' },
            amounts: { transaction: 52.33 },
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('fundingData.providerResponse.authorisedAmount', 52.33),
        ],
    },
    {
        name: 'Gateway - Partial refund of a purchase',
        given: approvedTransaction({
            transactionMethod: { intent: 'Purchase' },
            amounts: { transaction: 10 },
        }),
        request: ctx => modification(ctx.systemTransactionId, {
            operation: 'Refund',
            amounts: { transaction: 4 },
        }),
        expect: [status(200), state('Authorised')],
    },
    {
        name: 'Emerchantpay - Ecom authorisation',
        request: () => providerTransaction('emerchantpay', {
            siteConfiguration: { site: 'emerchant-pay' },
            amounts: { transaction: 1, currencyCode: 'EUR' },
            fundingData: { card: { cardData: { primaryAccountNumber: '4000000000000085' } } },
            shopper,
            shopperSecurityData: { ipAddress: '146.19.142.45' },
        }),
        expect: [status(200), state('Authorised'), isPresent('processorTransactionId')],
    },
];
