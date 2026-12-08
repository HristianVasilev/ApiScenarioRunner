import { createHmac, randomUUID } from 'node:crypto';

// Headers for the auth type of a service, see config.js
export function createAuthHeaders(type, environment, { url, body }) {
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
