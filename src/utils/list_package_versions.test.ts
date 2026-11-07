import { expect, test } from 'vitest'
import { parseErrorOutput, parseVersionsOutput } from './list_package_versions'

test('parses a list of versions', () => {
  const result = parseVersionsOutput('["1.0.0", "1.0.1"]')

  expect(result).toEqual(['1.0.0', '1.0.1'])
})

test('parses a single version, which is printed as a string', () => {
  const result = parseVersionsOutput('"1.0.0"')

  expect(result).toEqual(['1.0.0'])
})

test('parses the reason from an npm error', () => {
  const stdout = JSON.stringify({
    error: {
      code: 'E404',
      summary: 'Not Found - GET https://registry.npmjs.org/foo - Not found',
      detail: 'The requested resource could not be found.',
    },
  })

  const result = parseErrorOutput(stdout)

  expect(result).toBe(
    'E404 Not Found - GET https://registry.npmjs.org/foo - Not found',
  )
})

test('parses the reason from a pnpm error', () => {
  const stdout = JSON.stringify({
    error: {
      code: 'ERR_PNPM_FETCH_404',
      message: 'GET https://registry.npmjs.org/foo: Not Found - 404',
    },
  })

  const result = parseErrorOutput(stdout)

  expect(result).toBe(
    'ERR_PNPM_FETCH_404 GET https://registry.npmjs.org/foo: Not Found - 404',
  )
})

test('returns undefined when the error output is not json', () => {
  const result = parseErrorOutput('')

  expect(result).toBeUndefined()
})

test('returns undefined when the json has no error', () => {
  const result = parseErrorOutput('["1.0.0"]')

  expect(result).toBeUndefined()
})
