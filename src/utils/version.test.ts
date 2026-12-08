import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { parseVersion, stripVersionPrefix } from './version.ts'

describe('parseVersion', () => {
  for (const [group, cases] of Object.entries({
    'numeric versions': [
      ['major only', '1', { major: 1, minor: 0, patch: 0 }],
      ['major and minor', '1.2', { major: 1, minor: 2, patch: 0 }],
      ['full semver', '1.2.3', { major: 1, minor: 2, patch: 3 }],
      ['all zeros', '0.0.0', { major: 0, minor: 0, patch: 0 }],
      ['leading zeros are stripped', '01.02.03', { major: 1, minor: 2, patch: 3 }],
      ['extra parts are ignored', '1.2.3.4', { major: 1, minor: 2, patch: 3 }],
    ],
    'prefixes and surrounding junk': [
      ['v prefix', 'v1.2.3', { major: 1, minor: 2, patch: 3 }],
      ['uppercase V prefix', 'V1', { major: 1, minor: 0, patch: 0 }],
      ['leading whitespace', '  v1.2 ', { major: 1, minor: 2, patch: 0 }],
      ['trailing tail after patch', '3.2.1-beta', { major: 3, minor: 2, patch: 1 }],
    ],
    'invalid inputs': [
      ['empty string', '', null],
      ['word only', 'invalid', null],
      ['latest keyword', 'latest', null],
      ['v prefix only', 'v', null],
    ],
  } satisfies Record<string, Array<[name: string, give: string, want: ReturnType<typeof parseVersion>]>>)) {
    describe(group, () => {
      for (const [name, give, want] of cases) {
        test(`${name} (${JSON.stringify(give)})`, () => {
          assert.deepStrictEqual(parseVersion(give), want)
        })
      }
    })
  }
})

describe('stripVersionPrefix', () => {
  for (const [name, give, want] of [
    ['lowercase v prefix', 'v1.2.3', '1.2.3'],
    ['uppercase V prefix', 'V1.2.3', '1.2.3'],
    ['no prefix', '1.2.3', '1.2.3'],
    ['surrounding whitespace', '  v1.2.3  ', '1.2.3'],
    ['only the leading v is stripped', 'v1.2.3v', '1.2.3v'],
    ['empty string', '', ''],
  ] satisfies Array<[name: string, give: string, want: string]>) {
    test(`${name} (${JSON.stringify(give)})`, () => {
      assert.strictEqual(stripVersionPrefix(give), want)
    })
  }
})
