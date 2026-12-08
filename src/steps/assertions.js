import { isDeepStrictEqual } from 'node:util';
import { read } from '../utils/objects.js';
import { stateName } from '../utils/states.js';

// An assertion is a function: response => { passed, message }

const show = value => value !== null && typeof value === 'object' ? JSON.stringify(value) : `'${value}'`;

function compare(name, actual, expected) {
    const passed = isDeepStrictEqual(actual, expected);
    return {
        passed,
        message: passed
            ? `The '${name}' equals ${show(expected)}`
            : `The '${name}' should be ${show(expected)}, but is ${show(actual)}`,
    };
}

export const status = expected => response => compare('status code', response.status, expected);

export const emptyContent = () => response => compare('response content', response.text, '');

// Transaction state by name: state('Authorised')
export const state = expected => response => compare('state', stateName(response.body?.state), expected);

// equals('stateData.code', 'CRD000')
export const equals = (path, expected) => response => compare(path, read(response.body, path), expected);

// For text and arrays: contains('stateData.message', 'exceeded')
export const contains = (path, expected) => response => {
    const actual = read(response.body, path);
    const passed = Boolean(actual?.includes?.(expected));
    return {
        passed,
        message: passed
            ? `The '${path}' contains ${show(expected)}`
            : `The '${path}' should contain ${show(expected)}, but is ${show(actual)}`,
    };
};

export const isPresent = path => response => {
    const passed = (read(response.body, path) ?? null) !== null;
    return { passed, message: `The '${path}' is ${passed ? 'present' : 'not present'}` };
};

export const isAbsent = path => response => {
    const actual = read(response.body, path);
    const passed = (actual ?? null) === null;
    return {
        passed,
        message: passed ? `The '${path}' is absent` : `The '${path}' should be absent, but is ${show(actual)}`,
    };
};
