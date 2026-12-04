#!/usr/bin/env node

import type PackageManager from './types/package_manager'
import type Settings from './types/settings'
import applyUpdates from './utils/apply_updates'
import auditFix from './utils/audit_fix'
import buildChoices from './utils/build_choices'
import commandLineArgsDefinitions from './utils/command_line_args_definitions'
import detectPackageManager from './utils/detect_package_manager'
import displayHelp from './utils/display_help'
import * as fileLogger from './utils/file_logger'
import filterWorkspaces from './utils/filter_workspaces'
import installPackagesBeforeUpdate from './utils/install_packages'
import listWorkspaces from './utils/list_workspaces'
import loadConfig from './utils/load_config'
import { enableDebug, logger } from './utils/logger'
import mergeSettings from './utils/merge_settings'
import packageVersion from './utils/package_version'
import parseCommandLineArguments from './utils/parse_command_line_arguments'
import selectUpdates from './utils/select_updates'
import { verifyAuditFix } from './utils/verify_audit_fix'
import { verifyBelow } from './utils/verify_below'
import verifyGitRepo from './utils/verify_git_repo'
import { verifyGroups } from './utils/verify_groups'
import verifyPristineState from './utils/verify_pristine_state'
import { verifyTarget } from './utils/verify_target'

const commandLineArguments = parseCommandLineArguments()

const auditFixOnly: boolean = commandLineArguments['audit-fix-only']
const auditFixEnabled: boolean =
  commandLineArguments['audit-fix'] || auditFixOnly

const run = async () => {
  if (commandLineArguments.help) {
    displayHelp(commandLineArgsDefinitions)
    process.exit(0)
  }

  if (commandLineArguments.version) {
    console.log(packageVersion())
    process.exit(0)
  }

  enableDebug(commandLineArguments.debug)
  logger.debug('Debug mode enabled')

  const config = loadConfig(commandLineArguments.config)
  logger.debug('Config', config)
  const settings = mergeSettings(config, {
    below: commandLineArguments.below,
    exclude: commandLineArguments.exclude,
    group: commandLineArguments.group,
    test: commandLineArguments.test,
    'pre-update': commandLineArguments['pre-update'],
  })

  await verifyGitRepo()
  await fileLogger.ignoreLogFile()
  await verifyPristineState()
  verifyTarget(commandLineArguments.target)
  // Only the arguments are checked here, the limits in the config were
  // checked when it was loaded. A pattern may be in both, the lowest wins
  verifyBelow(commandLineArguments.below, process.argv.slice(2))
  verifyGroups(settings.groups)
  const packageManager = await detectPackageManager()
  logger.debug('Detected package manager', packageManager)
  verifyAuditFix(packageManager, auditFixEnabled)

  await fileLogger.clear()

  await installPackagesBeforeUpdate(packageManager)

  if (!auditFixOnly) {
    await updatePackages(packageManager, settings)
  }

  if (auditFixEnabled) {
    await auditFix(settings.customCommands)
  }
}

const updatePackages = async (
  packageManager: PackageManager,
  settings: Settings,
) => {
  const filter = {
    workspaces: commandLineArguments.workspace,
    packages: commandLineArguments.package,
    target: commandLineArguments.target,
    versionLimits: settings.versionLimits,
    excludedPackages: settings.excludedPackages,
  }

  const workspaces = await listWorkspaces(packageManager)
  logger.debug('Workspaces', workspaces)
  logger.debug('Workspace filter', filter.workspaces)
  const filteredWorkspaces = filterWorkspaces(workspaces, filter.workspaces)
  logger.debug('Filtered workspaces', filteredWorkspaces)

  logger.debug('Packages filter', filter.packages)
  logger.debug('Excluded packages filter', filter.excludedPackages)
  logger.debug('Target', filter.target)
  logger.debug('Version limits', filter.versionLimits)
  logger.debug('Groups', settings.groups)

  if (!filteredWorkspaces.length) {
    logger.error('No matching workspaces found')
    process.exit(1)
  }

  logger.info('Listing updates')
  const choices = await buildChoices(packageManager, filteredWorkspaces, filter)

  if (!choices.length) {
    logger.error('No updates available')

    return
  }

  const updatesToApply = await selectUpdates(commandLineArguments, choices)
  if (!updatesToApply.length) {
    logger.error('No updates selected')

    return
  }

  logger.debug(
    'Updates to apply',
    updatesToApply.map((update) => ({
      package: update.packageName,
      workspace: update.workspace.name,
    })),
  )
  await applyUpdates(
    packageManager,
    updatesToApply,
    settings.customCommands,
    commandLineArguments.combine,
    settings.groups,
  )
}

run()
