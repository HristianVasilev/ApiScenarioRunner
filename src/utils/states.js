const transactionStates = { 1: 'Authorised', 2: 'Refused', 3: 'Cancelled', 4: 'Captured', 5: 'Error', 6: 'Executed' };

// The gateway returns state names, the auth providers may return numbers
export function stateName(state) {
    return transactionStates[state] ?? state;
}
