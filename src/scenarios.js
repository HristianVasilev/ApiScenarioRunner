// Everything a scenario can use is already imported
import { approvedTransaction, completed } from './steps/preconditions.js';
import { transaction, modification, authProviderTransaction, shopper } from './steps/requests.js';
import { status, state, equals, contains, isPresent, isAbsent, emptyContent } from './steps/assertions.js';
import { merge } from './utils/objects.js';

// Only the scenarios to run next. Older ones are kept in src/archive/, which git ignores:
// copy the ones you need back here
export const scenarios = [
];
