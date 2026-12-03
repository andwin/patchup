import { parseVersionLimit } from './parse_version_limits'

export const verifyBelow = (values: string[] | undefined) => {
  if (values === undefined) return

  // The flag without a value gives an empty list
  if (!values.length) {
    console.error(
      'Missing value for --below. Expected <package>@<version>, e.g. react@7',
    )
    process.exit(1)
  }

  const seenPatterns = new Set<string>()

  for (const value of values) {
    const versionLimit = parseVersionLimit(value)
    if (!versionLimit) {
      console.error(
        `Invalid --below: "${value}". Expected <package>@<version>, e.g. react@7 or react@6.3`,
      )
      process.exit(1)
    }

    if (seenPatterns.has(versionLimit.pattern)) {
      console.error(
        `Invalid --below: "${versionLimit.pattern}" is given more than once`,
      )
      process.exit(1)
    }

    seenPatterns.add(versionLimit.pattern)
  }
}
