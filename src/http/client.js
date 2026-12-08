import http from 'node:http';
import https from 'node:https';
import { services, untrustedCertificateDomain, requestTimeoutMs } from '../config/config.js';
import { createAuthHeaders } from './auth.js';

// Turns { service, method, path, body } into a signed request that is ready to send
export function buildRequest(environment, { service, method, path, body }) {
    const { hosts, auth } = services[service] ?? {};
    if (!hosts?.[environment]) {
        throw new Error(`Service '${service}' has no host for environment '${environment}'`);
    }

    const url = `${hosts[environment]}${path}`;
    const content = body === undefined ? undefined : JSON.stringify(body);
    const headers = {
        'Accept': 'application/json',
        ...(content !== undefined && {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(content),
        }),
        ...createAuthHeaders(auth, environment, { url, body: content }),
    };
    return { method, url, headers, body, content };
}

// Resolves for every HTTP status; rejects only if no complete response is received
export function sendRequestAsync({ method, url, headers, content }) {
    const target = new URL(url);
    const startedAt = performance.now();

    return new Promise((resolve, reject) => {
        const request = (target.protocol === 'https:' ? https : http).request(target, {
            method,
            headers,
            signal: AbortSignal.timeout(requestTimeoutMs),
            rejectUnauthorized: !target.hostname.endsWith(untrustedCertificateDomain),
        }, async response => {
            try {
                const chunks = [];
                for await (const chunk of response) {
                    chunks.push(chunk);
                }
                const text = Buffer.concat(chunks).toString('utf8');
                resolve({
                    status: response.statusCode,
                    statusText: response.statusMessage,
                    text,
                    body: parseJson(text),
                    durationMs: Math.round(performance.now() - startedAt),
                });
            } catch (error) {
                fail(error);
            }
        });
        request.on('error', fail);
        request.end(content);

        function fail(error) {
            const reason = error.name === 'AbortError' || error.name === 'TimeoutError'
                ? `no response within ${requestTimeoutMs / 1000} seconds`
                : error.message || error.code;
            reject(new Error(`${method} ${url} failed: ${reason}`));
        }
    });
}

// null for an empty or non-JSON response; the original content stays available as text
function parseJson(text) {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}
