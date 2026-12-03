import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type Config from '../types/config'
import parseConfig from './parse_config'

export const defaultConfigFileName = 'patchup.json'

// configPath is the value of --config: undefined when the flag is left out
// and null when it has no value
const loadConfig = (
  configPath: string | null | undefined,
  directory: string = process.cwd(),
): Config => {
  if (configPath === null || configPath === '') {
    console.error(
      'Missing value for --config. Expected the path to a JSON file',
    )
    process.exit(1)
  }

  const displayPath = configPath ?? defaultConfigFileName
  const content = readConfigFile(
    displayPath,
    directory,
    configPath !== undefined,
  )
  if (content === undefined) return {}

  try {
    return parseConfig(content)
  } catch (error) {
    console.error(
      `Invalid config file ${displayPath}: ${(error as Error).message}`,
    )
    process.exit(1)
  }
}

// A missing file is only an error when the user asked for that file
const readConfigFile = (
  displayPath: string,
  directory: string,
  required: boolean,
): string | undefined => {
  try {
    return readFileSync(resolve(directory, displayPath), 'utf8')
  } catch (error) {
    const isMissing = (error as NodeJS.ErrnoException).code === 'ENOENT'
    if (isMissing && !required) return undefined

    console.error(
      isMissing
        ? `Config file not found: ${displayPath}`
        : `Could not read config file ${displayPath}: ${(error as Error).message}`,
    )
    process.exit(1)
  }
}

export default loadConfig
