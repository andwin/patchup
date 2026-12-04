import type Config from '../types/config'
import type Settings from '../types/settings'
import parseGroups from './parse_groups'
import parseVersionLimits from './parse_version_limits'

export type SettingArguments = {
  below?: string[]
  exclude?: string[]
  group?: string[]
  test?: string | null
  'pre-update'?: string | null
}

// The lists from the arguments are added to the ones in the config, while the
// commands from the arguments replace the ones in the config
const mergeSettings = (
  config: Config,
  commandLineArguments: SettingArguments,
): Settings => ({
  versionLimits: parseVersionLimits([
    ...(config.below ?? []),
    ...(commandLineArguments.below ?? []),
  ]),
  excludedPackages: [
    ...(config.exclude ?? []),
    ...(commandLineArguments.exclude ?? []),
  ],
  groups: [...(config.group ?? []), ...parseGroups(commandLineArguments.group)],
  // A flag without a value is null. That, or a blank value, leaves the command
  // from the config instead of running an empty command
  customCommands: {
    test: commandLineArguments.test?.trim() || config.test,
    preUpdate:
      commandLineArguments['pre-update']?.trim() || config['pre-update'],
  },
})

export default mergeSettings
