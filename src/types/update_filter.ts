import type Target from './target'

type UpdateFilter = {
  packages?: string[]
  excludedPackages?: string[]
  target?: Target
}

export default UpdateFilter
