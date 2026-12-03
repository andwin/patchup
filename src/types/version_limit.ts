import type ParsedVersion from './parsed_version'

type VersionLimit = {
  pattern: string
  below: ParsedVersion
}

export default VersionLimit
