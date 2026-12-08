// Plain text in the format of JsApiTester, ready to be copied to a document.
// Bodies are logged with their real values.
export function createLog({ exchanges, checks, error }) {
    return [
        ...exchanges.map(describeExchange),
        ...checks.map(({ passed, message }) => `${passed ? '✅ PASS' : '❌ FAIL'}: ${message}`),
        ...(error ? [`❌ FAIL: ${error}`] : []),
    ].join('\n');
}

function describeExchange({ isPrecondition, request, response }) {
    return [
        ...(isPrecondition ? ['Precondition:'] : []),
        '➡️ REQUEST',
        `${request.method} ${request.url}`,
        ...(request.body === undefined ? [] : ['Body:', JSON.stringify(request.body, null, 5)]),
        ...(response ? [
            '⬅️ RESPONSE',
            `Status: ${response.status} ${response.statusText}`,
            'Body:',
            JSON.stringify(response.body ?? response.text, null, 2),
        ] : []),
        '',
    ].join('\n');
}
