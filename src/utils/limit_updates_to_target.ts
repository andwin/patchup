import type ParsedVersion from '../types/parsed_version'
import type Target from '../types/target'
import type Update from '../types/update'
import type VersionLimit from '../types/version_limit'
import findVersionLimit from './find_version_limit'
import logger from './logger'
import mapWithConcurrency from './map_with_concurrency'
import pickTargetVersion, {
  compareVersions,
  parseVersion,
} from './pick_target_version'
import semverDiff from './semver_diff'
import versionDiffValues from './version_diff_values'

type ListVersions = (packageName: string) => Promise<string[]>

type LimitingTarget = Exclude<Target, 'latest'>

// Each lookup starts a package manager process, so avoid starting one per package at once
const maxConcurrentLookups = 8

const limitUpdatesToTarget = async (
  updates: Update[],
  target: Target | undefined,
  listVersions: ListVersions,
  versionLimits: VersionLimit[] = [],
): Promise<Update[]> => {
  const limitingTarget = target === 'latest' ? undefined : target

  if (!limitingTarget && !versionLimits.length) return updates

  const limitedUpdates = await mapWithConcurrency(
    updates,
    maxConcurrentLookups,
    (update) =>
      limitUpdate(
        update,
        limitingTarget,
        findVersionLimit(versionLimits, update.packageName),
        listVersions,
      ),
  )

  return limitedUpdates.filter((update) => update !== undefined)
}

const limitUpdate = async (
  update: Update,
  target: LimitingTarget | undefined,
  below: ParsedVersion | undefined,
  listVersions: ListVersions,
): Promise<Update | undefined> => {
  if (!target && !below) return update

  if (target && update.versionDiff === 'unknown') return undefined

  // Nothing newer can be below the limit, so there is nothing to look up
  if (below && !isBelow(update.currentVersion, below)) return undefined

  // The latest version is already within the limits, so there is nothing to look up
  if (isWithinTarget(update, target) && isBelow(update.targetVersion, below)) {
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
    target,
    below,
  )
  if (!targetVersion) return undefined

  return {
    ...update,
    targetVersion,
    versionDiff: semverDiff(update.currentVersion, targetVersion),
  }
}

const isWithinTarget = (
  update: Update,
  target: LimitingTarget | undefined,
): boolean => {
  if (!target) return true
  if (update.versionDiff === 'unknown') return false

  return versionDiffValues[update.versionDiff] >= versionDiffValues[target]
}

// A pre-release is compared by its numbers, so 7.0.0-rc.1 is not below 7.0.0
const isBelow = (
  version: string,
  below: ParsedVersion | undefined,
): boolean => {
  if (!below) return true

  const parsedVersion = parseVersionNumbers(version)

  return !!parsedVersion && compareVersions(parsedVersion, below) < 0
}

const parseVersionNumbers = (version: string): ParsedVersion | undefined => {
  const match = version.match(/^(\d+)\.(\d+)\.(\d+)(?:-.+)?$/)
  if (!match) return undefined

  const [major, minor, patch] = match.slice(1).map(Number)

  return [major, minor, patch]
}

export default limitUpdatesToTarget
