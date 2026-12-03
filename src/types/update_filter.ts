import type Target from './target'
import type VersionLimit from './version_limit'

type UpdateFilter = {
  packages?: string[]
  excludedPackages?: string[]
  target?: Target
  versionLimits?: VersionLimit[]
}

export default UpdateFilter
