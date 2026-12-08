// Everything a scenario can use is already imported
import { approvedTransaction, completed } from './steps/preconditions.js';
import { transaction, modification, authProviderTransaction, shopper } from './steps/requests.js';
import { status, state, equals, contains, isPresent, isAbsent, emptyContent } from './steps/assertions.js';

// Examples, one per typical case. Replace them with your own scenarios.
export const scenarios = [
    // {
    //     name: 'Gateway - Ecom authorisation',
    //     request: () => transaction({
    //         transactionMethod: { intent: 'Authorisation', entryType: 'Ecom' },
    //         amounts: { transaction: 52.33 },
    //     }),
    //     expect: [
    //         status(200),
    //         state('Authorised'),
    //         equals('fundingData.providerResponse.authorisedAmount', 52.33),
    //     ],
    // },
    // {
    //     name: 'Gateway - Partial refund of a purchase',
    //     given: approvedTransaction({
    //         transactionMethod: { intent: 'Purchase' },
    //         amounts: { transaction: 10 },
    //     }),
    //     request: ctx => modification(ctx.systemTransactionId, {
    //         operation: 'Refund',
    //         amounts: { transaction: 4 },
    //     }),
    //     expect: [status(200), state('Authorised')],
    // },
    // {
    //     name: 'Emerchantpay - Ecom authorisation',
    //     request: () => authProviderTransaction('emerchantpay', {
    //         siteConfiguration: { site: 'emerchant-pay' },
    //         amounts: { transaction: 1, currencyCode: 'EUR' },
    //         fundingData: { card: { cardData: { primaryAccountNumber: '4000000000000085' } } },
    //         shopper,
    //         shopperSecurityData: { ipAddress: '146.19.142.45' },
    //     }),
    //     expect: [status(200), state('Authorised'), isPresent('processorTransactionId')],
    // },
    {
        name: 'Adyen - ECOM authorisation',
        request: () => authProviderTransaction('adyen', {
            siteConfiguration: {
                site: 'adyen'
            },
            transactionMethod: {
                intent: 'Authorisation',
                entryType: 'Ecom'
            },
            fundingData: {
                card: {
                    cardData: {
                        primaryAccountNumber: '4111111145551142',
                        expiryMonth: '03',
                        expiryYear: '2030'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('captureType', 2),
            equals('stateData.code', 'CRD000'),
            equals('stateData.message', 'Approved'),
            isPresent('processorTransactionId'),
            isPresent('approvalCode'),
            isPresent('paymentAccountReference'),
            isPresent('providerResponse'),
            equals('providerResponse.code', 'Authorised'),
            isAbsent('providerResponse.message'),
            isPresent('providerResponse.merchantId'),
            isPresent('providerResponse.retrievalReferenceNumber'),
            isPresent('providerResponse.schemeTransactionId'),
        ]
    },
    {
        name: 'Adyen - ECOM purchase',
        request: () => authProviderTransaction('adyen', {
            siteConfiguration: {
                site: 'adyen'
            },
            transactionMethod: {
                intent: 'Purchase',
                entryType: 'Ecom'
            },
            fundingData: {
                card: {
                    cardData: {
                        primaryAccountNumber: '4111111145551142',
                        expiryMonth: '03',
                        expiryYear: '2030'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('captureType', 1),
            equals('stateData.code', 'CRD000'),
            equals('stateData.message', 'Approved'),
            isPresent('processorTransactionId'),
            isPresent('approvalCode'),
            isPresent('paymentAccountReference'),
            isPresent('providerResponse'),
            equals('providerResponse.code', 'Authorised'),
            isAbsent('providerResponse.message'),
            isPresent('providerResponse.merchantId'),
            isPresent('providerResponse.retrievalReferenceNumber'),
            isPresent('providerResponse.schemeTransactionId'),
        ]
    }
];
