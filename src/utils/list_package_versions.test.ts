import { expect, test } from 'vitest'
import { parseVersionsOutput } from './list_package_versions'

test('parses a list of versions', () => {
  const result = parseVersionsOutput('["1.0.0", "1.0.1"]')

  expect(result).toEqual(['1.0.0', '1.0.1'])
})

test('parses a single version, which is printed as a string', () => {
  const result = parseVersionsOutput('"1.0.0"')

  expect(result).toEqual(['1.0.0'])
})
