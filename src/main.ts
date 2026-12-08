import { addPath, endGroup, info, setFailed, startGroup, summary, warning } from '@actions/core'
import { exec } from '@actions/exec'
import { readFile, stat } from 'fs/promises'
import { tmpdir } from 'os'
import { dirname, join } from 'path'
import { inputs, outputs, publishOutputs } from './action.ts'
import { latestVersion } from './utils/version.ts'
import { checkInstall, install } from './utils/install.ts'
import { buildRunArgs, findConfigFile } from './utils/run.ts'

/**
 * Publishes the GitLeaks SARIF report to the GitHub Actions summary.
 */
const publishSummary = async (reportPath: string): Promise<void> => {
  const stats = await stat(reportPath, { throwIfNoEntry: false })

  if (!stats || !stats.isFile() || stats.size === 0) {
    return
  }

  const content = await readFile(reportPath, 'utf8')
  const sarif = JSON.parse(content) as { runs?: Array<{ results?: Array<unknown> }> }

  if (typeof sarif !== 'object' || sarif === null || !Array.isArray(sarif.runs)) {
    return
  }

  const findings = sarif.runs.flatMap((run) => run.results ?? [])

  if (findings.length > 0) {
    await summary
      .addHeading('🔐 GitLeaks Report', 2)
      .addCodeBlock(JSON.stringify(findings, null, 2), 'json')
      .write()
  }
}

try {
  const version = await (async (): Promise<string> => {
    if (inputs.version.toLowerCase().trim() === 'latest') {
      return await latestVersion(inputs.githubToken)
    }

    return inputs.version
  })()

  startGroup('💾 Install GitLeaks')
  const binPath = await install(version)
  addPath(dirname(binPath))
  outputs.gitleaksBin.value = binPath
  publishOutputs() // emit the binary path before the run so it survives a later failure
  endGroup()

  startGroup('🧪 Installation check')
  await checkInstall(version)
  endGroup()

  if (inputs.run) {
    info('  🔑 Run GitLeaks')

    const root = process.env.GITHUB_WORKSPACE ?? process.cwd()
    const configPath = inputs.configPath || process.env.GITLEAKS_CONFIG || (await findConfigFile(root))
    const reportPath = join(tmpdir(), 'gitleaks.sarif')

    const exitCode = await exec(
      binPath,
      await buildRunArgs(version, inputs.path || root, {
        configPath,
        reportPath,
      }),
      {
        ignoreReturnCode: true,
        delay: 60 * 1000,
      }
    )

    outputs.exitCode.value = exitCode
    outputs.sarif.value = reportPath
    publishOutputs()

    if (inputs.generateSummary) {
      try {
        await publishSummary(reportPath)
      } catch (err) {
        warning(err instanceof Error ? err.message : String(err))
      }
    }

    if (exitCode !== 0) {
      warning('⛔ GitLeaks encountered leaks')

      if (inputs.failOnError) {
        process.exitCode = exitCode
      }
    } else {
      info('👍 Your code is good to go!')
    }
  }
} catch (err) {
  setFailed(err instanceof Error ? err.message : String(err))
}
