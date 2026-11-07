import type Update from '../types/update'
import type { VersionDiffWithoutUnknown } from '../types/version_diff'
import logger from './logger'
import mapWithConcurrency from './map_with_concurrency'
import pickTargetVersion from './pick_target_version'
import semverDiff from './semver_diff'
import versionDiffValues from './version_diff_values'

type ListVersions = (packageName: string) => Promise<string[]>

// Each lookup starts a package manager process, so avoid starting one per package at once
const maxConcurrentLookups = 8

const limitUpdatesToMaxVersionDiff = async (
  updates: Update[],
  maxVersionDiff: VersionDiffWithoutUnknown | undefined,
  listVersions: ListVersions,
): Promise<Update[]> => {
  if (!maxVersionDiff) return updates

  const limitedUpdates = await mapWithConcurrency(
    updates,
    maxConcurrentLookups,
    (update) => limitUpdate(update, maxVersionDiff, listVersions),
  )

  return limitedUpdates.filter((update) => update !== undefined)
}

const limitUpdate = async (
  update: Update,
  maxVersionDiff: VersionDiffWithoutUnknown,
  listVersions: ListVersions,
): Promise<Update | undefined> => {
  if (update.versionDiff === 'unknown') return undefined

  // The latest version is already within the limit, so there is nothing to look up
  if (
    versionDiffValues[update.versionDiff] >= versionDiffValues[maxVersionDiff]
  ) {
    return update
  }

  let versions: string[]
  try {
    versions = await listVersions(update.packageName)
  } catch (e) {
    // One package that cannot be looked up, e.g. a private one, should not stop the other updates
    logger.warn(
      `Skipping ${update.packageName}, could not list its versions:`,
      (e as Error).message,
    )

    return undefined
  }

  // Until it is limited, the target version is the latest version
  const targetVersion = pickTargetVersion(
    update.currentVersion,
    update.targetVersion,
    versions,
    maxVersionDiff,
  )
  if (!targetVersion) return undefined

  return {
    ...update,
    targetVersion,
    versionDiff: semverDiff(update.currentVersion, targetVersion),
  }
}

export default limitUpdatesToMaxVersionDiff
