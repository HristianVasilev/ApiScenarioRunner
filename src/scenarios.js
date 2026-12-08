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
    },
    {
        name: 'Adyen - Handling provider error response',
        request: () => authProviderTransaction('adyen', {
            siteConfiguration: {
                site: 'adyen1'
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
            state('Error'),
            equals('stateData.code', 'ADY2179'),
            equals('stateData.message', 'Provider responded with error: Status=401, ErrorCode=000, ErrorType=security, Message=HTTP Status Response - Unauthorized'),
            isAbsent('captureType'),
            isAbsent('processorTransactionId'),
            isAbsent('approvalCode'),
            isAbsent('paymentAccountReference'),
            equals('providerResponse.code', 'defaultCode'),
            isAbsent('providerResponse.message'),
            isAbsent('providerResponse.merchantId'),
            isAbsent('providerResponse.retrievalReferenceNumber'),
            isAbsent('providerResponse.schemeTransactionId'),
        ]
    },
    {
        name: 'Adyen - No authorisation settings are configured',
        request: () => authProviderTransaction('adyen', {
            siteConfiguration: {
                site: 'adyenDoesNotExist'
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
            state('Error'),
            equals('stateData.code', 'ADY2158'),
            equals('stateData.message', `No authorisation settings found for site 'adyenDoesNotExist'`),
            isAbsent('captureType'),
            isAbsent('processorTransactionId'),
            isAbsent('approvalCode'),
            isAbsent('paymentAccountReference'),
            equals('providerResponse.code', 'defaultCode'),
            isAbsent('providerResponse.message'),
            isAbsent('providerResponse.merchantId'),
            isAbsent('providerResponse.retrievalReferenceNumber'),
            isAbsent('providerResponse.schemeTransactionId'),
        ]
    },
    {
        name: 'Adyen - Handling refused result code for authorisation',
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
                        expiryYear: '2030',
                        holderName: 'DECLINED'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Refused'),
            equals('stateData.code', 'CRD100'),
            equals('stateData.message', `Do not honour`),
            equals('captureType', 2),
            isPresent('processorTransactionId'),
            isAbsent('approvalCode'),
            isPresent('paymentAccountReference'),
            equals('providerResponse.code', '2'),
            equals('providerResponse.message', 'Refused'),
        ]
    },
    {
        name: 'Adyen - Handling refused result code for purchase',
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
                        expiryYear: '2030',
                        holderName: 'DECLINED'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Refused'),
            equals('stateData.code', 'CRD100'),
            equals('stateData.message', `Do not honour`),
            equals('captureType', 1),
            isPresent('processorTransactionId'),
            isAbsent('approvalCode'),
            isPresent('paymentAccountReference'),
            equals('providerResponse.code', '2'),
            equals('providerResponse.message', 'Refused'),
        ]
    },
    {
        name: 'Adyen - Handling unexpected result code',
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
                        expiryYear: '2030',
                        holderName: 'PENDING'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Error'),
            equals('stateData.code', 'ADY2180'),
            equals('stateData.message', `Unexpected provider data ResultCode=Received`),
            isAbsent('captureType'),
            isAbsent('processorTransactionId'),
            isAbsent('approvalCode'),
            isAbsent('paymentAccountReference'),
            equals('providerResponse.code', 'defaultCode'),
            isAbsent('providerResponse.message'),
        ]
    },
    {
        name: 'Adyen - CvcResult=0 is mapped to noInformationAvailable (1)',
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
                        primaryAccountNumber: '4111111111111111',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '000'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('stateData.code', 'CRD000'),
            equals('stateData.message', `Approved`),
            isPresent('providerResponse.cvcResult'),
            equals('cvcResult', 1),
        ]
    },
    {
        name: 'Adyen - CvcResult=1 is mapped to cardSecurityCodeMatched (2)',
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
                        primaryAccountNumber: '4111111111111111',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '001'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('stateData.code', 'CRD000'),
            equals('stateData.message', `Approved`),
            isPresent('providerResponse.cvcResult'),
            equals('cvcResult', 2),
        ]
    },
    {
        name: 'Adyen - CvcResult=2 is mapped to cardSecurityCodeNotMatched (3)',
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
                        primaryAccountNumber: '4111111111111111',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '002'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Refused'),
            isPresent('providerResponse.cvcResult'),
            equals('cvcResult', 3),
        ]
    },
    {
        name: 'Adyen - CvcResult=3 is mapped to cardSecurityCodeNotChecked (4)',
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
                        primaryAccountNumber: '4111111111111111',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '003'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('stateData.code', 'CRD000'),
            equals('stateData.message', `Approved`),
            isPresent('providerResponse.cvcResult'),
            equals('cvcResult', 4),
        ]
    },
    {
        name: 'Adyen - CvcResult=4 is mapped to cardSecurityCodeNotChecked (4)',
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
                        primaryAccountNumber: '4111111111111111',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '004'
                    }
                }
            },
        }),
        expect: [
            status(200),
            isPresent('providerResponse.cvcResult'),
            equals('cvcResult', 4),
        ]
    },
    {
        name: 'Adyen - CvcResult=5 is mapped to cardSecurityCodeNotChecked (4)',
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
                        primaryAccountNumber: '4111111111111111',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '005'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('stateData.code', 'CRD000'),
            equals('stateData.message', `Approved`),
            isPresent('providerResponse.cvcResult'),
            equals('cvcResult', 4),
        ]
    },
    {
        name: 'Adyen - CvcResult=6 is mapped to cardSecurityCodeNotChecked (4)',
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
                        primaryAccountNumber: '4111111111111111',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '006'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('stateData.code', 'CRD000'),
            equals('stateData.message', `Approved`),
            isPresent('providerResponse.cvcResult'),
            equals('cvcResult', 4),
        ]
    },
    {
        name: 'Adyen - Test AVS',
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
                        primaryAccountNumber: '4400000000000008',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '737'
                    }
                }
            },
        }),
        expect: [
            status(200),
            state('Authorised'),
            isPresent('providerResponse.avsResult'),
            isPresent('avsResult'),
        ]
    },
    {
        name: 'Adyen - Test 3DS',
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
                        primaryAccountNumber: '4917610000000000',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '737'
                    }
                }
            },
            threeDSecureData: {
                cardHolderAuthenticationVerificationValue: "AAIBBYNoEwAAACcKhAJkdQAAAAA=",
                directoryServerTransactionId: "f25084f0-5b16-4c0a-ae5d-b24808a95e4b",
                electronicCommerceIndicator: "02",
                threeDSecureVersion: "2.2.0",
                threeDSecureTransactionStatus: "Y"
            }
        }),
        expect: [
            status(200),
            state('Authorised'),
            isPresent('providerResponse.avsResult'),
            isPresent('avsResult'),
        ]
    },
    {
        name: 'Adyen - Test scheme token',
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
                    schemeToken: {
                        schemeTokenNumber: "4917610000000000",
                        expiryMonth: "03",
                        expiryYear: "2030",
                        holderName: "Mr. Testerov",
                        cardVerificationCode: "737",
                        schemeTokenCryptogram: "AgAAAAAABk4DWZ4C28yUQAAAAAA=",
                        cardScheme: "Visa"
                    }
                }
            }
        }),
        expect: [
            status(200),
            state('Authorised'),
        ]
    },
    {
        name: 'Adyen - Authorisation with ApplePay',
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
                        primaryAccountNumber: '4917610000000000',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '737',
                        walletType: 'ApplePay'
                    }
                }
            },
            threeDSecureData: {
                electronicCommerceIndicator: "02",
                cardHolderAuthenticationVerificationValue: "AAIBBYNoEwAAACcKhAJkdQAAAAA=",
            }
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('stateData.code', 'CRD000'),
            equals('stateData.message', 'Approved'),
            isPresent('processorTransactionId'),
            isPresent('approvalCode'),
        ]
    },
    {
        name: 'Adyen - Authorisation with GooglePay',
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
                        primaryAccountNumber: '4917610000000000',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '737',
                        walletType: 'GooglePay'
                    }
                }
            },
            threeDSecureData: {
                electronicCommerceIndicator: "02",
                cardHolderAuthenticationVerificationValue: "AAIBBYNoEwAAACcKhAJkdQAAAAA=",
            }
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('stateData.code', 'CRD000'),
            equals('stateData.message', 'Approved'),
            isPresent('processorTransactionId'),
            isPresent('approvalCode'),
        ]
    },
    {
        name: 'Adyen - Purchase with ApplePay',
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
                        primaryAccountNumber: '4917610000000000',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '737',
                        walletType: 'ApplePay'
                    }
                }
            },
            threeDSecureData: {
                electronicCommerceIndicator: "02",
                cardHolderAuthenticationVerificationValue: "AAIBBYNoEwAAACcKhAJkdQAAAAA=",
            }
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('stateData.code', 'CRD000'),
            equals('stateData.message', 'Approved'),
            isPresent('processorTransactionId'),
            isPresent('approvalCode'),
        ]
    },
    {
        name: 'Adyen - Purchase with GooglePay',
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
                        primaryAccountNumber: '4917610000000000',
                        expiryMonth: '03',
                        expiryYear: '2030',
                        cardVerificationCode: '737',
                        walletType: 'GooglePay'
                    }
                }
            },
            threeDSecureData: {
                electronicCommerceIndicator: "02",
                cardHolderAuthenticationVerificationValue: "AAIBBYNoEwAAACcKhAJkdQAAAAA=",
            }
        }),
        expect: [
            status(200),
            state('Authorised'),
            equals('stateData.code', 'CRD000'),
            equals('stateData.message', 'Approved'),
            isPresent('processorTransactionId'),
            isPresent('approvalCode'),
        ]
    },
];
