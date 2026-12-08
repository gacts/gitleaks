import { access, stat } from 'fs/promises'
import { join } from 'path'
import { parseVersion } from './version.ts'

/**
 * Lookups for a repository config file (`gitleaks.toml`, `.gitleaks.toml`) in the given root directory and its
 * `.github` subdir.
 */
export const findConfigFile = async (root: string): Promise<string | undefined> => {
  for (const filePath of [
    join(root, 'gitleaks.toml'),
    join(root, '.gitleaks.toml'),
    join(root, '.github', 'gitleaks.toml'),
    join(root, '.github', '.gitleaks.toml'),
  ]) {
    const stats = await stat(filePath, { throwIfNoEntry: false })
    if (stats && stats.isFile() && stats.size > 0) {
      return filePath
    }
  }

  return undefined
}

/**
 * Builds the command line arguments for the `gitleaks` executable.
 */
export const buildRunArgs = async (
  version: string,
  targetPath: string,
  opts?: Partial<{
    configPath: string
    reportPath: string
  }>
): Promise<Array<string>> => {
  const { major, minor } = parseVersion(version) ?? {}
  const args: Array<string> = []

  // https://github.com/gitleaks/gitleaks/tree/v7.0.0#usage-and-options
  if (major && major <= 7) {
    if (opts?.configPath) {
      args.push('--config-path', opts.configPath)
    }

    args.push('--verbose', '--redact', '--format', 'sarif')

    if (opts?.reportPath) {
      args.push('--report', opts.reportPath)
    }

    args.push('--path', targetPath)

    return args
  }

  // https://github.com/gitleaks/gitleaks/tree/v8.18.0#usage
  if (major === 8 && minor !== undefined && minor <= 18) {
    if (opts?.configPath) {
      args.push('--config', opts.configPath)
    }

    args.push('--verbose', '--redact', '--report-format', 'sarif')

    if (opts?.reportPath) {
      args.push('--report-path', opts.reportPath)
    }

    args.push('--source', targetPath, 'detect')

    return args
  }

  // https://github.com/gitleaks/gitleaks/tree/v8.19.0#usage
  //
  // https://github.com/gitleaks/gitleaks/pull/1504
  // https://github.com/gacts/gitleaks/issues/129
  if (opts?.configPath) {
    args.push('--config', opts.configPath)
  }

  args.push('--verbose', '--redact=100', '--report-format', 'sarif')

  if (opts?.reportPath) {
    args.push('--report-path', opts.reportPath)
  }

  args.push((await isGitRepo(targetPath)) ? 'git' : 'dir', targetPath)

  return args
}

/**
 * Checks if the given directory is a Git repository by checking for the presence of a `.git` (file for submodules
 * or folder for regular repos) in the given directory.
 */
export const isGitRepo = async (dir: string): Promise<boolean> => {
  try {
    await access(join(dir, '.git'))

    return true
  } catch {
    return false
  }
}
