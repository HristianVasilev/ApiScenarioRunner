import { randomUUID } from 'node:crypto';

// Default requests. Every function accepts only the changes that a scenario needs.

export const shopper = {
    email: 'tester@qa.io',
    firstName: 'Mr.',
    lastName: 'President',
    houseNumberOrName: '12A',
    street: 'bul. Musala',
    postalCode: '1000',
    city: 'Sofia',
    countryCode: 'BG',
};

const merchant = 'UnityD';
const site = 'UnityEMP';

// A new transaction through the gateway
export function transaction(changes) {
    return {
        service: 'gateway',
        method: 'POST',
        path: '/api/v1/transactions',
        body: merge({
            merchant,
            site,
            merchantTransactionId: randomUUID(),
            merchantTransactionDate: new Date().toISOString(),
            transactionMethod: {
                intent: 'Authorisation',
                entryType: 'Ecom',
                fundingType: 'Card',
            },
            amounts: {
                transaction: 52.33,
                currencyCode: 'EUR',
            },
            fundingData: {
                card: {
                    primaryAccountNumber: '4012000000060085',
                    expiryMonth: '12',
                    expiryYear: '2028',
                    holderName: 'John Doe',
                    cardVerificationCode: '997',
                    dynamicDescriptors: {
                        cardAcceptorName: 'Merchant 111',
                    },
                },
            },
            shopper,
            shopperSecurityData: {
                ipAddress: '146.19.142.45',
                deviceFingerprint: 'db68d19334304e2624ca217de1196d30e9150335e0bd7b6072c44a0841073a79',
            },
        }, changes),
    };
}

// Capture, FinalCapture, Void or Refund of a gateway transaction
export function modification(systemTransactionId, changes) {
    return {
        service: 'gateway',
        method: 'POST',
        path: `/api/v1/transactions/${encodeURIComponent(systemTransactionId)}/modifications`,
        body: merge({
            merchant,
            site,
            merchantTransactionId: randomUUID(),
            merchantTransactionDate: new Date().toISOString(),
            operation: 'Capture',
            amounts: {
                transaction: 52.33,
            },
        }, changes),
    };
}

// A transaction sent directly to an auth provider service, without the gateway
export function providerTransaction(service, changes) {
    return {
        service,
        method: 'POST',
        path: '/api/v1/auth-processor/transaction',
        body: merge({
            systemTransactionId: randomUUID(),
            merchantTransactionId: randomUUID(),
            merchantGroupId: 'UnityGroup',
            merchant: 'Unity',
            siteConfiguration: {
                site: service,
                name: 'PXP',
                address1: 'Musala',
                town: 'Sofia',
                postCode: '1309',
                county: 'Orange county',
                merchantCategoryCode: '0743',
                country: {
                    alpha2Code: 'US',
                    alpha3Code: 'USA',
                    name: 'United States of great america',
                    numericCode: '840',
                },
            },
            cardScheme: 'Visa',
            transactionMethod: {
                intent: 'Authorisation',
                fundingType: 'Card',
                entryType: 'Ecom',
            },
            amounts: {
                transaction: 50,
                currencyCode: 'USD',
            },
            merchantTransactionDate: new Date().toISOString(),
            fundingData: {
                card: {
                    cardData: {
                        primaryAccountNumber: '4111111111111111',
                        expiryMonth: '9',
                        expiryYear: '2033',
                        holderName: 'JS API tester',
                        cardVerificationCode: '839',
                    },
                },
            },
        }, changes),
    };
}

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Returns a copy of the defaults with the changes applied on every level.
// undefined removes a property, arrays are replaced as a whole.
function merge(defaults, changes = {}) {
    const result = { ...defaults };
    for (const [key, value] of Object.entries(changes)) {
        if (value === undefined) {
            delete result[key];
        } else {
            result[key] = isObject(value) ? merge(isObject(result[key]) ? result[key] : {}, value) : value;
        }
    }
    return result;
}
