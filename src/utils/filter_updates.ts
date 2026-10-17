import type Update from '../types/update'
import type UpdateFilter from '../types/update_filter'
import { matchesAnyPattern } from './matches_pattern'
import versionDiffValues from './version_diff_values'

const filterUpdates = (
  updates: Update[],
  { packages = [], excludedPackages = [], maxVersionDiff }: UpdateFilter,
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
      matchesAnyPattern(packages, update.packageName),
    )
  }

  if (excludedPackages.length) {
    filteredUpdates = filteredUpdates.filter(
      (update) => !matchesAnyPattern(excludedPackages, update.packageName),
    )
  }

  return filteredUpdates
}

export default filterUpdates
