import { createHmac, randomUUID } from 'node:crypto';
import http from 'node:http';
import https from 'node:https';
import { services, untrustedCertificateDomain, requestTimeoutMs } from './config.js';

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
export function sendRequest({ method, url, headers, content }) {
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

// ── Authorisation ────────────────────────────────────────────────────────────

function createAuthHeaders(type, environment, { url, body }) {
    switch (type) {
        case 'gateway': return gatewayHeaders(environment, url, body);
        case 'internal': return internalHeaders(environment);
        default: throw new Error(`Unknown auth type '${type}'`);
    }
}

function gatewayHeaders(environment, url, body = '') {
    const requestId = randomUUID();
    const timestamp = Math.floor(Date.now() / 1000);
    const path = new URL(url).pathname.replace(/^\/|\/$/g, '');
    const signature = createHmac('sha256', readSecret('GATEWAY_TOKEN_VALUE', environment))
        .update(`${timestamp}${requestId}${path}${body}`)
        .digest('hex')
        .toUpperCase();
    return {
        'Authorization': `PXP-UST1 ${readSecret('GATEWAY_TOKEN_ID', environment)}:${timestamp}:${signature}`,
        'X-Request-Id': requestId,
        'X-Client-Id': readSecret('GATEWAY_CLIENT_ID', environment),
    };
}

function internalHeaders(environment) {
    const user = 'ApiScenarioRunner';
    const header = { alg: 'HS256', typ: 'PXP-IP1', kid: 'SigningKey1' };
    const payload = {
        iss: 'pxp-unity-api-gateway',
        exp: 2147483647,
        sub: user,
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': user,
        iat: Math.floor(Date.now() / 1000),
    };
    const content = [header, payload].map(part => Buffer.from(JSON.stringify(part)).toString('base64url')).join('.');
    const key = Buffer.from(readSecret('INTERNAL_SIGNING_KEY', environment), 'base64');
    const signature = createHmac('sha256', key).update(content).digest('base64url');
    return { 'Authorization': `Bearer ${content}.${signature}` };
}

function readSecret(name, environment) {
    const key = `${name}_${environment.toUpperCase()}`;
    const value = process.env[key];
    if (!value) {
        throw new Error(`${key} is not set in the .env file`);
    }
    return value;
}
