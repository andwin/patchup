import type Update from '../types/update'
import type UpdateFilter from '../types/update_filter'
import { matchesAnyPattern } from './matches_pattern'

const filterUpdates = (
  updates: Update[],
  { packages = [], excludedPackages = [] }: UpdateFilter,
): Update[] => {
  let filteredUpdates = [...updates]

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
