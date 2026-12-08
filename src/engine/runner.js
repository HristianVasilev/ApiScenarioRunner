import { buildRequest, sendRequestAsync } from '../http/client.js';
import { createLog } from './log.js';

// Runs given -> request -> expect. Returns { outcome, log }, where outcome is passed, failed or error.
export async function runScenarioAsync({ given = [], request, expect }, environment) {
    const exchanges = [];
    let checks = [];
    let outcome;
    let error;

    const sendAsync = async (spec, isPrecondition) => {
        const exchange = { isPrecondition, request: buildRequest(environment, spec) };
        exchanges.push(exchange);
        exchange.response = await sendRequestAsync(exchange.request);
        return exchange.response;
    };

    try {
        const ctx = { sendAsync: spec => sendAsync(spec, true) };
        for (const precondition of [given].flat()) {
            Object.assign(ctx, await precondition(ctx));
        }
        const response = await sendAsync(request(ctx), false);
        checks = expect.map(assertion => assertion(response));
        outcome = checks.every(check => check.passed) ? 'passed' : 'failed';
    } catch (problem) {
        outcome = 'error';
        error = problem.message;
    }

    return { outcome, log: createLog({ exchanges, checks, error }) };
}
