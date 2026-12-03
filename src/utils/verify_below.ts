import { parseVersionLimit } from './parse_version_limits'

const missingValueMessage =
  'Missing value for --below. Expected <package>@<version>, e.g. react@7'

// Matches --below, -b and grouped short flags that end with b, e.g. -ab
const belowFlagPattern = /^(--below|-[^-=]*b)$/

export const verifyBelow = (
  values: string[] | undefined,
  argv: string[] = [],
) => {
  if (values === undefined) return

  // The flag without a value gives an empty list
  if (!values.length || hasFlagWithoutValue(argv)) {
    console.error(missingValueMessage)
    process.exit(1)
  }

  const problem = describeBelowProblem(values)
  if (problem) {
    console.error(`Invalid --below: ${problem}`)
    process.exit(1)
  }
}

// The values of all --below flags are merged into one list, so a flag without
// a value next to a valid one can only be found in the arguments themselves
const hasFlagWithoutValue = (argv: string[]): boolean =>
  argv.some((argument, index) => {
    if (!belowFlagPattern.test(argument)) return false

    const nextArgument = argv[index + 1]

    return nextArgument === undefined || nextArgument.startsWith('-')
  })

// Describes the first value that cannot be used as a limit, without naming
// where the values come from, so the config file can report it too
export const describeBelowProblem = (values: string[]): string | undefined => {
  const seenPatterns = new Set<string>()

  for (const value of values) {
    const versionLimit = parseVersionLimit(value)
    if (!versionLimit) {
      return `"${value}". Expected <package>@<version>, e.g. react@7 or react@6.3`
    }

    if (versionLimit.below.every((part) => part === 0)) {
      return `"${value}". No version is below 0.0.0`
    }

    if (seenPatterns.has(versionLimit.pattern)) {
      return `"${versionLimit.pattern}" is given more than once`
    }

    seenPatterns.add(versionLimit.pattern)
  }

  return undefined
}
