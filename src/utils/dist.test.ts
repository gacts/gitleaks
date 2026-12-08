import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { distUrl } from './dist.ts'

describe('distUrl', () => {
  const BASE = 'https://github.com/gitleaks/gitleaks/releases/download'

  for (const [group, cases] of Object.entries({
    'v7.x (x64 only)': [
      ['linux', 'linux', 'x64', '7.3.0', `${BASE}/v7.3.0/gitleaks-linux-amd64`],
      ['darwin', 'darwin', 'x64', '7.3.0', `${BASE}/v7.3.0/gitleaks-darwin-amd64`],
      ['windows', 'win32', 'x64', '7.3.0', `${BASE}/v7.3.0/gitleaks-windows-amd64.exe`],
    ],
    'v8.x (x64 and arm64)': [
      ['linux x64', 'linux', 'x64', '8.18.4', `${BASE}/v8.18.4/gitleaks_8.18.4_linux_x64.tar.gz`],
      ['linux arm64', 'linux', 'arm64', '8.18.4', `${BASE}/v8.18.4/gitleaks_8.18.4_linux_arm64.tar.gz`],
      ['darwin arm64', 'darwin', 'arm64', '8.19.3', `${BASE}/v8.19.3/gitleaks_8.19.3_darwin_arm64.tar.gz`],
      ['windows x64', 'win32', 'x64', '8.19.3', `${BASE}/v8.19.3/gitleaks_8.19.3_windows_x64.zip`],
    ],
    'v prefix is stripped from the asset name': [
      ['v8.30.1', 'linux', 'x64', 'v8.30.1', `${BASE}/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz`],
    ],
  } satisfies Record<
    string,
    Array<[name: string, platform: NodeJS.Platform, arch: NodeJS.Architecture, version: string, want: string]>
  >)) {
    describe(group, () => {
      for (const [name, platform, arch, version, want] of cases) {
        test(name, () => {
          assert.strictEqual(distUrl(platform, arch, version).toString(), want)
        })
      }
    })
  }

  describe('unsupported combinations throw', () => {
    for (const [name, platform, arch, version] of [
      ['v7 on arm64', 'linux', 'arm64', '7.3.0'],
      ['v8 on ia32', 'linux', 'ia32', '8.18.4'],
      ['unsupported platform', 'aix', 'x64', '8.18.4'],
      ['invalid version', 'linux', 'x64', 'latest'],
    ] satisfies Array<[name: string, platform: NodeJS.Platform, arch: NodeJS.Architecture, version: string]>) {
      test(name, () => {
        assert.throws(() => distUrl(platform, arch, version))
      })
    }
  })
})
