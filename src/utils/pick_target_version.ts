import type ParsedVersion from '../types/parsed_version'
import type Target from '../types/target'

const pickTargetVersion = (
  currentVersion: string,
  latestVersion: string,
  versions: string[],
  target: Target | undefined,
  below?: ParsedVersion,
): string | undefined => {
  const current = parseVersion(currentVersion)
  const latest = parseVersion(latestVersion)
  if (!current || !latest) return undefined

  // Versions above latest are published under other dist-tags, e.g. next, and are not meant to be installed
  const candidates = versions
    .map((version) => ({ version, parsed: parseVersion(version) }))
    .filter(
      (candidate): candidate is { version: string; parsed: ParsedVersion } =>
        !!candidate.parsed &&
        compareVersions(candidate.parsed, current) > 0 &&
        compareVersions(candidate.parsed, latest) <= 0 &&
        isWithinTarget(current, candidate.parsed, target) &&
        isBelow(candidate.parsed, below),
    )
    .sort((a, b) => compareVersions(b.parsed, a.parsed))

  return candidates[0]?.version
}

export const parseVersion = (version: string): ParsedVersion | undefined => {
  // Only plain versions count, so pre-releases are never picked
  const match = version.match(/^(\d+)\.(\d+)\.(\d+)$/)
  if (!match) return undefined

  const [major, minor, patch] = match.slice(1).map(Number)

  return [major, minor, patch]
}

export const compareVersions = (a: ParsedVersion, b: ParsedVersion): number =>
  a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

const isWithinTarget = (
  current: ParsedVersion,
  candidate: ParsedVersion,
  target: Target | undefined,
): boolean => {
  if (!target || target === 'latest') return true

  const sameMajor = candidate[0] === current[0]
  if (target === 'minor') return sameMajor

  return sameMajor && candidate[1] === current[1]
}

// The limit is exclusive, so the limit version itself is not allowed
const isBelow = (
  candidate: ParsedVersion,
  below: ParsedVersion | undefined,
): boolean => !below || compareVersions(candidate, below) < 0

export default pickTargetVersion
