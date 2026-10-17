import type Update from '../types/update'
import type { VersionDiffWithoutUnknown } from '../types/version_diff'
import matchesPattern from './matches_pattern'
import versionDiffValues from './version_diff_values'

const filterUpdates = (
  updates: Update[],
  packages: string[] | undefined = [],
  maxVersionDiff: VersionDiffWithoutUnknown | undefined,
  excludedPackages: string[] | undefined = [],
): Update[] => {
  let filteredUpdates = [...updates]

  if (maxVersionDiff) {
    filteredUpdates = filteredUpdates.filter((update) => {
      return (
        update.versionDiff !== 'unknown' &&
        versionDiffValues[update.versionDiff] >=
          versionDiffValues[maxVersionDiff]
      )
    })
  }

  if (packages.length) {
    filteredUpdates = filteredUpdates.filter((update) =>
      packages.some((pattern) => matchesPattern(pattern, update.packageName)),
    )
  }

  if (excludedPackages.length) {
    filteredUpdates = filteredUpdates.filter(
      (update) =>
        !excludedPackages.some((pattern) =>
          matchesPattern(pattern, update.packageName),
        ),
    )
  }

  return filteredUpdates
}

export default filterUpdates
