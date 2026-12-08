import { buildRequest, sendRequest } from './http.js';
import { createLog } from './log.js';

// Runs given -> request -> expect. Returns { outcome, log }, where outcome is passed, failed or error.
export async function runScenario({ given = [], request, expect }, environment) {
    const exchanges = [];
    let checks = [];
    let outcome;
    let error;

    const send = async (spec, isPrecondition) => {
        const exchange = { isPrecondition, request: buildRequest(environment, spec) };
        exchanges.push(exchange);
        exchange.response = await sendRequest(exchange.request);
        return exchange.response;
    };

    try {
        const ctx = { send: spec => send(spec, true) };
        for (const precondition of [given].flat()) {
            Object.assign(ctx, await precondition(ctx));
        }
        const response = await send(request(ctx), false);
        checks = expect.map(assertion => assertion(response));
        outcome = checks.every(check => check.passed) ? 'passed' : 'failed';
    } catch (problem) {
        outcome = 'error';
        error = problem.message;
    }

    return { outcome, log: createLog({ exchanges, checks, error }) };
}
