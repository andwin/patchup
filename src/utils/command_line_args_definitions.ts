import type { OptionDefinitionWithDescription } from './display_help'

const commandLineArgsDefinitions: OptionDefinitionWithDescription[] = [
  {
    name: 'help',
    alias: 'h',
    type: Boolean,
    description: 'Display this usage guide.',
  },
  {
    name: 'version',
    alias: 'v',
    type: Boolean,
    description: 'Display the version of the application.',
  },
  {
    name: 'debug',
    alias: 'd',
    type: Boolean,
    defaultValue: false,
    description: 'Enable debug mode.',
  },
  {
    name: 'workspace',
    alias: 'w',
    type: String,
    multiple: true,
    description:
      'Filter updates by workspace name. Supports * as a wildcard, e.g. "@repo/*".',
  },
  {
    name: 'package',
    alias: 'p',
    type: String,
    multiple: true,
    description:
      'Filter updates by package name. Supports * as a wildcard, e.g. "@lexical/*".',
  },
  {
    name: 'exclude',
    alias: 'x',
    type: String,
    multiple: true,
    description:
      'Exclude updates by package name. Supports * as a wildcard, e.g. "@types/*". Takes precedence over --package.',
  },
  {
    name: 'max-version-diff',
    alias: 'm',
    type: String,
    description:
      'Update to the latest version within a maximum version difference: patch, minor or major. E.g. patch picks the latest patch even when a newer minor exists.',
  },
  {
    name: 'test',
    type: String,
    description: 'Custom command to run tests after updating packages.',
  },
  {
    name: 'pre-update',
    type: String,
    description: 'Custom command to run before updating packages.',
  },
  {
    name: 'auto',
    alias: 'a',
    type: Boolean,
    defaultValue: false,
    description: 'Automatically apply all updates matching the filters.',
  },
  {
    name: 'combine',
    alias: 'c',
    type: Boolean,
    defaultValue: false,
    description:
      'Apply all updates together, run the tests once, and commit as a single commit.',
  },
  {
    name: 'group',
    alias: 'g',
    type: String,
    multiple: true,
    description:
      'Comma separated packages to update together in a single batch when selected for the same workspace. Supports * as a wildcard, e.g. "vitest,@vitest/*". Ignored when --combine is used, since that already applies every update as one batch.',
  },
]

export default commandLineArgsDefinitions
