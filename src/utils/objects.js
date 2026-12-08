// read(body, 'stateData.code')
export const read = (object, path) => path.split('.').reduce((value, key) => value?.[key], object);

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Returns a copy of the defaults with the changes applied on every level.
// undefined removes a property, arrays are replaced as a whole.
export function merge(defaults, changes = {}) {
    const result = { ...defaults };
    for (const [key, value] of Object.entries(changes)) {
        if (value === undefined) {
            delete result[key];
        } else {
            result[key] = isObject(value) ? merge(isObject(result[key]) ? result[key] : {}, value) : value;
        }
    }
    return result;
}
