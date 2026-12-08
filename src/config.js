export const environments = ['qa', 'local'];

// A service can only be called in the environments it has a host for.
// auth: 'gateway' (HMAC signature) or 'internal' (JWT between Unity services)
export const services = {
    gateway: {
        auth: 'gateway',
        hosts: { qa: 'https://api-gateway-transactions.qa.kube.qa' },
    },
    adyen: {
        auth: 'internal',
        hosts: { qa: 'https://authp-adyen-api.qa.kube.qa', local: 'http://localhost:5351' },
    },
    emerchantpay: {
        auth: 'internal',
        hosts: { qa: 'https://authp-emerchantpay-api.qa.kube.qa', local: 'http://localhost:5350' },
    },
    fiserv: {
        auth: 'internal',
        hosts: { qa: 'https://authp-fiserv-api.qa.kube.qa', local: 'http://localhost:5309' },
    },
};

// Certificates of these hosts are not verified (internal QA certificates)
export const untrustedCertificateDomain = '.qa.kube.qa';

export const requestTimeoutMs = 60_000;

const transactionStates = { 1: 'Authorised', 2: 'Refused', 3: 'Cancelled', 4: 'Captured', 5: 'Error', 6: 'Executed' };

// The gateway returns state names, the auth providers may return numbers
export function stateName(state) {
    return transactionStates[state] ?? state;
}
