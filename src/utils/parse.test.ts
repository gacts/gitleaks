import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { stringToBool } from './parse.ts'

describe('stringToBool', () => {
  for (const [group, cases] of Object.entries({
    truthy: [
      ['true', 'true', true],
      ['uppercase TRUE', 'TRUE', true],
      ['one', '1', true],
      ['yes', 'yes', true],
      ['on', 'on', true],
      ['surrounding whitespace', '  true  ', true],
      ['double-quoted', '"true"', true],
      ['single-quoted', "'yes'", true],
      ['backtick-quoted', '`on`', true],
    ],
    falsy: [
      ['false', 'false', false],
      ['zero', '0', false],
      ['empty string', '', false],
      ['arbitrary word', 'maybe', false],
    ],
  } satisfies Record<string, Array<[name: string, give: string, want: boolean]>>)) {
    describe(group, () => {
      for (const [name, give, want] of cases) {
        test(`${name} (${JSON.stringify(give)})`, () => {
          assert.strictEqual(stringToBool(give), want)
        })
      }
    })
  }
})
