import type Config from '../types/config'
import { packagePattern } from './parse_version_limits'
import { describeBelowProblem } from './verify_below'

const listKeys = ['below', 'exclude'] as const
const commandKeys = ['test', 'pre-update'] as const
const validKeys: string[] = [...listKeys, 'group', ...commandKeys]

// Throws an error that describes the problem without naming the file, since
// only the caller knows where the content comes from
const parseConfig = (content: string): Config => {
  const config = parseObject(content)

  verifyKeys(config)
  verifyTypes(config)
  verifyNoEmptyValues(config)
  verifyPackageNames(config)

  const belowProblem = describeBelowProblem(config.below ?? [])
  if (belowProblem) throw new Error(`"below": ${belowProblem}`)

  return config
}

const parseObject = (content: string): Record<string, unknown> => {
  let value: unknown

  try {
    // Some editors save the file with a byte order mark, which is not JSON
    value = JSON.parse(content.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('not valid JSON')
  }

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('expected an object')
  }

  return value as Record<string, unknown>
}

const verifyKeys = (config: Record<string, unknown>) => {
  const unknownKey = Object.keys(config).find((key) => !validKeys.includes(key))
  if (unknownKey === undefined) return

  const validKeysString = validKeys.map((key) => `"${key}"`).join(', ')

  throw new Error(
    `unknown key "${unknownKey}". Valid keys are ${validKeysString}`,
  )
}

// Narrows the object to a config once every value has the right type
const verifyTypes: (
  config: Record<string, unknown>,
) => asserts config is Config = (config) => {
  for (const key of listKeys) {
    if (key in config && !isListOfStrings(config[key])) {
      throw new Error(`"${key}" must be a list of strings`)
    }
  }

  const { group } = config
  if (
    'group' in config &&
    !(Array.isArray(group) && group.every(isListOfPackageNames))
  ) {
    throw new Error(
      '"group" must be a list of groups, where each group is a list of package names, e.g. [["react", "react-dom"]]',
    )
  }

  for (const key of commandKeys) {
    if (key in config && typeof config[key] !== 'string') {
      throw new Error(`"${key}" must be a string`)
    }
  }
}

const isListOfStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string')

// A comma means the group is written like the value of --group, which would
// be read as a single package name that matches nothing
const isListOfPackageNames = (value: unknown): value is string[] =>
  isListOfStrings(value) && value.every((entry) => !entry.includes(','))

const verifyNoEmptyValues = (config: Config) => {
  const valuesByKey: [string, string[]][] = [
    ['below', config.below ?? []],
    ['exclude', config.exclude ?? []],
    ['group', (config.group ?? []).flat()],
    ['test', config.test === undefined ? [] : [config.test]],
    [
      'pre-update',
      config['pre-update'] === undefined ? [] : [config['pre-update']],
    ],
  ]

  for (const [key, values] of valuesByKey) {
    if (values.some((value) => !value.trim())) {
      throw new Error(`"${key}" has an empty value`)
    }
  }
}

// A comma, a space or a version after the name matches no package, so the
// entry would silently do nothing
const verifyPackageNames = (config: Config) => {
  const namesByKey: [string, string[]][] = [
    ['exclude', config.exclude ?? []],
    ['group', (config.group ?? []).flat()],
  ]

  for (const [key, names] of namesByKey) {
    const invalidName = names.find((name) => !packagePattern.test(name))

    if (invalidName !== undefined) {
      throw new Error(`"${key}": "${invalidName}" is not a single package name`)
    }
  }
}

export default parseConfig
