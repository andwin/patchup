import type CustomCommands from './custom_commands'
import type VersionLimit from './version_limit'

type Settings = {
  versionLimits: VersionLimit[]
  excludedPackages: string[]
  groups: string[][]
  customCommands: CustomCommands
}

export default Settings
