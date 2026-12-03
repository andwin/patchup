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
    name: 'target',
    alias: 't',
    type: String,
    description:
      'Which version to update to: patch picks the latest patch, minor the latest minor or patch, and latest the latest version (default).',
  },
  {
    name: 'below',
    alias: 'b',
    type: String,
    multiple: true,
    description:
      'Keep a package below a version, as <package>@<version>. "react@7" allows everything lower than 7.0.0, "react@6.3" everything lower than 6.3.0. Supports * as a wildcard in the package name.',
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
    name: 'config',
    type: String,
    description:
      'Path to a config file with below, exclude, group, test and pre-update. Defaults to patchup.json in the current directory, when it exists.',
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
  {
    name: 'audit-fix',
    type: Boolean,
    defaultValue: false,
    description:
      'After updating packages, remove all existing overrides and versioned minimumReleaseAgeExclude entries from pnpm-workspace.yaml, fix vulnerabilities with pnpm audit --fix, run the tests and commit. pnpm only.',
  },
  {
    name: 'audit-fix-only',
    type: Boolean,
    defaultValue: false,
    description:
      'Like --audit-fix, but skip the package updates. The package filters are ignored.',
  },
]

export default commandLineArgsDefinitions
