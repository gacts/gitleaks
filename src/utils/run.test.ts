import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { buildRunArgs, isGitRepo } from './run.ts'

type Opts = Parameters<typeof buildRunArgs>[2]

// v7 and v8.18 branches never inspect the filesystem, so a plain target path is enough
describe('buildRunArgs (filesystem-independent branches)', () => {
  const TARGET = '/work'

  for (const [group, cases] of Object.entries({
    'v7.x (--path, --format)': [
      [
        'with config and report',
        '7.3.0',
        { configPath: '/cfg.toml', reportPath: '/out.sarif' },
        ['--config-path', '/cfg.toml', '--verbose', '--redact', '--format', 'sarif', '--report', '/out.sarif', '--path', TARGET], // prettier-ignore
      ],
      ['without options', '7.3.0', undefined, ['--verbose', '--redact', '--format', 'sarif', '--path', TARGET]],
    ],
    'v8.0-v8.18 (--source ... detect)': [
      [
        'with config and report',
        '8.18.4',
        { configPath: '/cfg.toml', reportPath: '/out.sarif' },
        ['--config', '/cfg.toml', '--verbose', '--redact', '--report-format', 'sarif', '--report-path', '/out.sarif', '--source', TARGET, 'detect'], // prettier-ignore
      ],
      [
        'without options',
        '8.7.1',
        undefined,
        ['--verbose', '--redact', '--report-format', 'sarif', '--source', TARGET, 'detect'],
      ],
    ],
  } satisfies Record<string, Array<[name: string, version: string, opts: Opts, want: Array<string>]>>)) {
    describe(group, () => {
      for (const [name, version, opts, want] of cases) {
        test(name, async () => {
          assert.deepStrictEqual(await buildRunArgs(version, TARGET, opts), want)
        })
      }
    })
  }
})

// v8.19+ picks the `git` or `dir` subcommand by probing the target for a .git entry
describe('buildRunArgs (v8.19+ git/dir detection)', () => {
  test('uses "git" when the target is a repository, with config and report', async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'gitleaks-test-'))
    t.after(() => rm(dir, { recursive: true, force: true }))
    await writeFile(join(dir, '.git'), 'gitdir: /somewhere')

    assert.deepStrictEqual(await buildRunArgs('8.30.1', dir, { configPath: '/cfg.toml', reportPath: '/out.sarif' }), [
      '--config',
      '/cfg.toml',
      '--verbose',
      '--redact=100',
      '--report-format',
      'sarif',
      '--report-path',
      '/out.sarif',
      'git',
      dir,
    ])
  })

  test('uses "dir" when the target is not a repository and no options are given', async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'gitleaks-test-'))
    t.after(() => rm(dir, { recursive: true, force: true }))

    assert.deepStrictEqual(await buildRunArgs('8.19.3', dir, undefined), [
      '--verbose',
      '--redact=100',
      '--report-format',
      'sarif',
      'dir',
      dir,
    ])
  })
})

describe('isGitRepo', () => {
  test('returns false for a directory without .git', async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'gitleaks-test-'))
    t.after(() => rm(dir, { recursive: true, force: true }))

    assert.strictEqual(await isGitRepo(dir), false)
  })

  test('returns true when a .git entry exists', async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'gitleaks-test-'))
    t.after(() => rm(dir, { recursive: true, force: true }))
    await writeFile(join(dir, '.git'), 'gitdir: /somewhere')

    assert.strictEqual(await isGitRepo(dir), true)
  })
})
