import { getInput, setOutput } from '@actions/core'
import { stringToBool } from './utils/parse.ts'
import { stripVersionPrefix } from './utils/version.ts'

/**
 * Mirrors the INPUTS of the action from `action.yml`.
 *
 * IMMUTABLE object.
 */
export const inputs: Readonly<{
  version: string
  configPath: string
  path: string
  run: boolean
  failOnError: boolean
  generateSummary: boolean
  githubToken: string
}> = Object.freeze({
  version: stripVersionPrefix(getInput('version', { required: true }).toLowerCase()),
  configPath: getInput('config-path'),
  path: getInput('path'),
  run: stringToBool(getInput('run')),
  failOnError: stringToBool(getInput('fail-on-error')),
  generateSummary: stringToBool(getInput('generate-summary')),
  githubToken: getInput('github-token'),
})

// ------------------------------------------------------------------------------------------------

type Output<T extends string | number> = {
  /** Output name as declared in `action.yml` (kebab-case). */
  readonly name: string
  value: T | null
}

/**
 * Mirrors the OUTPUTS of the action from `action.yml` (keep them in sync!).
 *
 * MUTABLE object - values are set during the action run.
 */
export const outputs: {
  gitleaksBin: Output<string>
  sarif: Output<string>
  exitCode: Output<number>
} = {
  gitleaksBin: { name: 'gitleaks-bin', value: null },
  sarif: { name: 'sarif', value: null },
  exitCode: { name: 'exit-code', value: null },
}

/** Writes every output whose value has been set to the GitHub Actions runner. */
export const publishOutputs = (): void => {
  for (const { name, value } of Object.values(outputs)) {
    if (value !== null && value !== undefined) {
      setOutput(name, value)
    }
  }
}
