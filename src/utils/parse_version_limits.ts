import type VersionLimit from '../types/version_limit'

const versionPattern = /^(\d+)(?:\.(\d+))?(?:\.(\d+))?$/

// A comma, a space or a second @ means the value is not a single package, e.g. react@7,react-dom@7
export const packagePattern = /^@?[^@,\s]+$/

// Values that cannot be parsed are skipped here, they are reported by verifyBelow
const parseVersionLimits = (values: string[] | undefined): VersionLimit[] =>
  (values ?? [])
    .map(parseVersionLimit)
    .filter((versionLimit) => versionLimit !== undefined)

export const parseVersionLimit = (value: string): VersionLimit | undefined => {
  const trimmedValue = value.trim()

  // Split on the last @, since scoped package names start with one
  const separatorIndex = trimmedValue.lastIndexOf('@')
  if (separatorIndex <= 0) return undefined

  const pattern = trimmedValue.slice(0, separatorIndex)
  if (!packagePattern.test(pattern)) return undefined

  const match = trimmedValue.slice(separatorIndex + 1).match(versionPattern)
  if (!match) return undefined

  // Left out parts count as 0, so 7 is 7.0.0 and 6.3 is 6.3.0
  const [major, minor, patch] = match.slice(1).map((part) => Number(part ?? 0))

  return { pattern, below: [major, minor, patch] }
}

export default parseVersionLimits
