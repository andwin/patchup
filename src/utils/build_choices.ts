import { Separator } from '@inquirer/prompts'
import chalk from 'chalk'
import type Choice from '../types/choice'
import type PackageManager from '../types/package_manager'
import type Update from '../types/update'
import type UpdateFilter from '../types/update_filter'
import type Workspace from '../types/workspace'
import filterUpdates from './filter_updates'
import limitUpdatesToMaxVersionDiff from './limit_updates_to_max_version_diff'
import listPackageVersions from './list_package_versions'
import listUpdatesForWorkspace from './list_updates_for_workspace'
import logger from './logger'

const buildChoices = async (
  packageManager: PackageManager,
  filteredWorkspaces: Workspace[],
  filter: UpdateFilter,
): Promise<Choice[]> => {
  const choices = []
  const listVersions = cachedListVersions(packageManager)

  for (const workspace of filteredWorkspaces) {
    logger.debug('Listing updates for workspace', workspace)
    const updates = await listUpdatesForWorkspace(workspace, packageManager)
    logger.debug('Updates found', updates.length)
    for (const update of updates) {
      logger.debug(update.packageName, update.versionDiff)
    }
    let filteredUpdates: Update[]
    try {
      filteredUpdates = await limitUpdatesToMaxVersionDiff(
        filterUpdates(updates, filter),
        filter.maxVersionDiff,
        listVersions,
      )
    } catch (e) {
      logger.error('Error filtering updates', e)
      process.exit(1)
    }

    logger.debug('Filtered updates', filteredUpdates.length)
    for (const update of filteredUpdates) {
      logger.debug(update.packageName, update.versionDiff)
    }
    if (!filteredUpdates.length) {
      continue
    }

    if (choices.length) {
      choices.push(new Separator(' '))
    }
    if (workspace.name) {
      choices.push(new Separator(chalk.bold(workspace.name)))
    }
    choices.push(
      ...filteredUpdates.map((update) => ({
        name: `${update.packageName} ${update.currentVersion} => ${update.targetVersion} (${update.versionDiff})`,
        value: update,
      })),
    )
  }

  return choices
}

const cachedListVersions = (packageManager: PackageManager) => {
  // The same package is often outdated in several workspaces, so only look it up once
  const cache = new Map<string, Promise<string[]>>()

  return (packageName: string) => {
    let versions = cache.get(packageName)
    if (!versions) {
      versions = listPackageVersions(packageManager, packageName)
      cache.set(packageName, versions)
    }

    return versions
  }
}

export default buildChoices
