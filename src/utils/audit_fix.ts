import { execa } from 'execa'
import type AuditReport from '../types/audit_report'
import type CommandError from '../types/command_error'
import type CustomCommands from '../types/custom_commands'
import commitAuditFix from './commit_audit_fix'
import * as fileLogger from './file_logger'
import formatVulnerabilityCounts from './format_vulnerability_counts'
import logger from './logger'
import removeAuditFixEntriesFromWorkspaceFile from './remove_audit_fix_entries'
import rollbackUpdate from './rollback_update'
import runAudit from './run_audit'
import runCommand from './run_command'
import runTestCommand from './run_test_command'

const auditFix = async (customCommands: CustomCommands): Promise<void> => {
  logger.info('') // Space after the package updates
  logger.info('🚑 Fixing vulnerabilities with pnpm audit')

  try {
    if (customCommands.preUpdate) {
      logger.info('Running custom pre-update command')
      await runCommand(customCommands.preUpdate)
    }

    const before = await runAudit()

    logger.info('Removing old overrides')
    await removeAuditFixEntriesFromWorkspaceFile()
    await installAndUpdateLockfile()

    logger.info('Running pnpm audit --fix update')
    await fixWithUpdate()

    logger.info('Running pnpm audit --fix override')
    await fixWithOverride()
    await installAndUpdateLockfile()

    if (!(await hasChanges())) {
      logger.info('✅ No changes needed to fix vulnerabilities')

      return
    }

    await runTestCommand('pnpm', customCommands.test)

    const after = await runAudit()
    await commitAuditFix(before, after)

    printSummary(before, after)
  } catch (e) {
    const error = e as CommandError
    logger.error(`❌ ${error.message}`)

    await fileLogger.logFailure('Fixing vulnerabilities with pnpm audit', error)

    logger.info('Rolling back the vulnerability fixes')
    await rollbackUpdate('pnpm')
  }
}

// pnpm freezes the lockfile in CI, but it has to change along with the overrides
const installAndUpdateLockfile = async () => {
  await execa('pnpm', ['install', '--no-frozen-lockfile'])
}

// pnpm audit --fix update exits non-zero when vulnerabilities remain, which the override step takes care of
const fixWithUpdate = async () => {
  await execa('pnpm', ['audit', '--fix', 'update'], { reject: false })
}

const fixWithOverride = async () => {
  try {
    await execa('pnpm', ['audit', '--fix', 'override'])
  } catch (e) {
    ;(e as Error).message = 'pnpm audit --fix override failed'
    throw e
  }
}

const hasChanges = async () => {
  const { stdout } = await execa('git', [
    'status',
    '--porcelain',
    '--ignore-submodules',
  ])

  return stdout.trim() !== ''
}

const printSummary = (before: AuditReport, after: AuditReport) => {
  logger.info('✅ Vulnerabilities fixed')
  logger.info(
    `Vulnerabilities before: ${formatVulnerabilityCounts(before.metadata.vulnerabilities)}`,
  )
  logger.info(
    `Vulnerabilities after:  ${formatVulnerabilityCounts(after.metadata.vulnerabilities)}`,
  )

  const remaining = new Set(
    Object.values(after.advisories).map(
      ({ module_name, severity, title }) =>
        `${module_name} (${severity}): ${title}`,
    ),
  )
  if (!remaining.size) return

  logger.info('Remaining:')
  for (const line of remaining) {
    logger.info(`  ${line}`)
  }
}

export default auditFix
