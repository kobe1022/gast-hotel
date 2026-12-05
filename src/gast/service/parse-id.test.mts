import { describe, expect, test } from 'vitest';
import { parseId } from './parse-id.mts';

describe('parseId', () => {
    test.each(['1', '20', '2147483647'])('gueltige ID %s', (value) => {
        expect(parseId(value)).toBe(Number(value));
    });

    test.each(['0', '-1', '20abc', 'abc', '', '1.5', '2147483648', '99999999999'])(
        'ungueltige ID "%s"',
        (value) => {
            expect(parseId(value)).toBeUndefined();
        },
    );
});
