import type Update from '../types/update'
import type { VersionDiffWithoutUnknown } from '../types/version_diff'
import pickTargetVersion from './pick_target_version'
import semverDiff from './semver_diff'
import versionDiffValues from './version_diff_values'

type ListVersions = (packageName: string) => Promise<string[]>

const limitUpdatesToMaxVersionDiff = async (
  updates: Update[],
  maxVersionDiff: VersionDiffWithoutUnknown | undefined,
  listVersions: ListVersions,
): Promise<Update[]> => {
  if (!maxVersionDiff) return updates

  const limitedUpdates = await Promise.all(
    updates.map((update) => limitUpdate(update, maxVersionDiff, listVersions)),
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

  const versions = await listVersions(update.packageName)
  const targetVersion = pickTargetVersion(
    update.currentVersion,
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
