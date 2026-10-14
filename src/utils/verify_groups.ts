export const verifyGroups = (groups: string[][]) => {
  const seenPackages = new Set<string>()

  for (const group of groups) {
    const hasPattern = group.some((packageName) => packageName.includes('*'))

    if (group.length < 2 && !hasPattern) {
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
}
