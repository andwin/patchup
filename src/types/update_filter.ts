import type { VersionDiffWithoutUnknown } from './version_diff'

type UpdateFilter = {
  packages?: string[]
  excludedPackages?: string[]
  maxVersionDiff?: VersionDiffWithoutUnknown
}

export default UpdateFilter
