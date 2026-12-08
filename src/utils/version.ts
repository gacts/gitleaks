import { getOctokit } from '@actions/github'

/** Strips a leading `v`/`V` prefix and surrounding whitespace from a version string. */
export const stripVersionPrefix = (v: string): string => v.trim().replace(/^[vV]/, '')

/**
 * Fetches the latest release version of gitleaks from GitHub.
 */
export const latestVersion = async (githubAuthToken: string): Promise<string> => {
  const octokit = getOctokit(githubAuthToken)

  const latest = await octokit.rest.repos.getLatestRelease({
    owner: 'gitleaks',
    repo: 'gitleaks',
  })

  return stripVersionPrefix(latest.data.tag_name)
}

/**
 * Parses a version string in the format of "major.minor.patch" and returns an object with the major, minor, and
 * patch numbers.
 *
 * If the version string is invalid, it returns null.
 *
 * @example
 * ```ts
 * parseVersion('1.2.3')      // { major: 1, minor: 2, patch: 3 }
 * parseVersion('v1.2 ')      // { major: 1, minor: 2, patch: 0 }
 * parseVersion('  V1 ')      // { major: 1, minor: 0, patch: 0 }
 * parseVersion('3.2.1-beta') // { major: 3, minor: 2, patch: 1 }
 * parseVersion('invalid')    // null
 * ```
 */
export const parseVersion = (version: string): { major: number; minor: number; patch: number } | null => {
  const m = /^\s*v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/i.exec(version)
  if (!m) {
    return null
  }

  const [major, minor, patch] = [m[1], m[2], m[3]].map((n) => (n === undefined ? 0 : Number(n)))
  if (![major, minor, patch].every(Number.isSafeInteger)) {
    return null
  }

  return { major, minor, patch }
}
