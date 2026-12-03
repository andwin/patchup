import type ParsedVersion from '../types/parsed_version'
import type VersionLimit from '../types/version_limit'
import matchesPattern from './matches_pattern'
import { compareVersions } from './pick_target_version'

// When several patterns match the package, the lowest limit wins
const findVersionLimit = (
  versionLimits: VersionLimit[],
  packageName: string,
): ParsedVersion | undefined => {
  const matchingLimits = versionLimits
    .filter((versionLimit) => matchesPattern(versionLimit.pattern, packageName))
    .map((versionLimit) => versionLimit.below)
    .sort(compareVersions)

  return matchingLimits[0]
}

export default findVersionLimit
