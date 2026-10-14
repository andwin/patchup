import matchesPattern, { hasWildcard } from './matches_pattern'

export const verifyGroups = (groups: string[][]) => {
  const seenPackages = new Set<string>()

  for (const group of groups) {
    if (group.length < 2 && !group.some(hasWildcard)) {
      console.error(
        `Invalid --group: "${group.join(',')}". A group needs at least two package names or a pattern with *`,
      )
      process.exit(1)
    }

    if (new Set(group).size !== group.length) {
      console.error(
        `Invalid --group: "${group.join(',')}" lists the same package more than once`,
      )
      process.exit(1)
    }

    const matchingPattern = findPatternMatchingPackageName(group, group)
    if (matchingPattern) {
      console.error(
        `Invalid --group: "${group.join(',')}". "${matchingPattern.packageName}" is already matched by "${matchingPattern.pattern}"`,
      )
      process.exit(1)
    }

    for (const packageName of group) {
      if (seenPackages.has(packageName)) {
        console.error(
          `Invalid --group: "${packageName}" is listed in more than one group`,
        )
        process.exit(1)
      }

      seenPackages.add(packageName)
    }
  }

  for (const group of groups) {
    const otherGroups = groups.filter((otherGroup) => otherGroup !== group)
    const matchingPattern = findPatternMatchingPackageName(
      group,
      otherGroups.flat(),
    )

    if (matchingPattern) {
      console.error(
        `Invalid --group: "${matchingPattern.packageName}" is already matched by "${matchingPattern.pattern}" in another group`,
      )
      process.exit(1)
    }
  }
}

// Find the first plain package name in `packageNames` that is matched by a
// wildcard pattern in `patterns`
const findPatternMatchingPackageName = (
  packageNames: string[],
  patterns: string[],
): { packageName: string; pattern: string } | undefined => {
  for (const packageName of packageNames) {
    if (hasWildcard(packageName)) continue

    const pattern = patterns.find(
      (candidate) =>
        hasWildcard(candidate) && matchesPattern(candidate, packageName),
    )

    if (pattern) return { packageName, pattern }
  }

  return undefined
}
