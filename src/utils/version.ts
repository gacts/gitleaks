/** Strips a leading `v`/`V` prefix and surrounding whitespace from a version string. */
export const stripVersionPrefix = (v: string): string => v.trim().replace(/^[vV]/, '')

/**
 * Fetches the latest release version of gitleaks from GitHub.
 *
 * Uses the "magic" `/releases/latest` link instead of the GitHub API - GitHub redirects it to the tag URL
 * (e.g. `/gitleaks/gitleaks/releases/tag/vX.Y.Z`). This avoids the API rate limits, needs no auth token
 * and hits github.com directly (so it also works on non-GitHub runners like Forgejo/Codeberg).
 *
 * @throws {Error} on a non-200 response or an unexpected final URL
 */
export const latestVersion = async (): Promise<string> => {
  const resp = await fetch('https://github.com/gitleaks/gitleaks/releases/latest', {
    method: 'HEAD',
    redirect: 'follow',
  })

  if (!resp.ok) {
    throw new Error(`Failed to fetch latest version: ${resp.status} ${resp.statusText}`)
  }

  // resp.url is the final URL after all redirects: /gitleaks/gitleaks/releases/tag/vX.Y.Z
  const tag = resp.url.split('/').pop() ?? ''

  if (!tag || !resp.url.includes('/releases/tag/')) {
    throw new Error(`Unexpected final URL: ${resp.url}`)
  }

  return stripVersionPrefix(tag)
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
