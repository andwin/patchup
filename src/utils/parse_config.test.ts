import { expect, test } from 'vitest'
import parseConfig from './parse_config'

test('parse a file with every setting', () => {
  const content = JSON.stringify({
    below: ['react@7', '@lexical/*@0.22'],
    exclude: ['@types/*', 'eslint'],
    group: [
      ['react', 'react-dom'],
      ['vitest', '@vitest/*'],
    ],
    test: 'pnpm test:ci',
    'pre-update': 'pnpm build',
  })

  expect(parseConfig(content)).toEqual(JSON.parse(content))
})

test('accept an empty object', () => {
  expect(parseConfig('{}')).toEqual({})
})

test('accept a file that starts with a byte order mark', () => {
  expect(parseConfig('\uFEFF{"test":"pnpm test:ci"}')).toEqual({
    test: 'pnpm test:ci',
  })
})

test.each(['', '{', '{"test": "a",}', '// comment\n{}'])(
  'reject content that is not JSON: %j',
  (content) => {
    expect(() => parseConfig(content)).toThrow('not valid JSON')
  },
)

test.each(['null', '[]', '"react@7"', '7'])(
  'reject JSON that is not an object: %s',
  (content) => {
    expect(() => parseConfig(content)).toThrow('expected an object')
  },
)

test.each(['target', 'preUpdate', 'groups', 'workspace'])(
  'reject the unknown key %s',
  (key) => {
    expect(() => parseConfig(JSON.stringify({ [key]: 'a' }))).toThrow(
      `unknown key "${key}". Valid keys are "below", "exclude", "group", "test", "pre-update"`,
    )
  },
)

test.each([
  ['below', 'react@7'],
  ['below', [7]],
  ['below', { react: '7' }],
  ['exclude', 'eslint'],
  ['exclude', [['eslint']]],
])('reject %s that is not a list of strings: %j', (key, value) => {
  expect(() => parseConfig(JSON.stringify({ [key]: value }))).toThrow(
    `"${key}" must be a list of strings`,
  )
})

test.each([
  [['react,react-dom']],
  ['react,react-dom'],
  [[['react', 7]]],
  [{ react: ['react-dom'] }],
])('reject group that is not a list of lists of strings: %j', (group) => {
  expect(() => parseConfig(JSON.stringify({ group }))).toThrow(
    '"group" must be a list of groups, where each group is a list of package names, e.g. [["react", "react-dom"]]',
  )
})

test.each([
  ['test', 7],
  ['test', ['pnpm test']],
  ['pre-update', true],
  ['pre-update', null],
])('reject %s that is not a string: %j', (key, value) => {
  expect(() => parseConfig(JSON.stringify({ [key]: value }))).toThrow(
    `"${key}" must be a string`,
  )
})

test.each([
  { test: '' },
  { test: '   ' },
  { 'pre-update': '' },
  { below: ['react@7', ''] },
  { exclude: [' '] },
  { group: [['react', '']] },
])('reject an empty value: %j', (config) => {
  const key = Object.keys(config)[0]

  expect(() => parseConfig(JSON.stringify(config))).toThrow(
    `"${key}" has an empty value`,
  )
})

test.each([
  [['react@^7'], '"below": "react@^7". Expected <package>@<version>'],
  [['react@0'], '"below": "react@0". No version is below 0.0.0'],
  [['react@7', 'react@6'], '"below": "react" is given more than once'],
])('reject the below entries %j', (below, message) => {
  expect(() => parseConfig(JSON.stringify({ below }))).toThrow(message)
})

test.each([[['vitest,@vitest/*']], [['react,react-dom', 'scheduler']]])(
  'reject a group with comma separated names: %j',
  (group) => {
    expect(() => parseConfig(JSON.stringify({ group: [group] }))).toThrow(
      '"group" must be a list of groups, where each group is a list of package names, e.g. [["react", "react-dom"]]',
    )
  },
)

test.each([
  [{ exclude: [' eslint'] }, '" eslint"'],
  [{ exclude: ['eslint,prettier'] }, '"eslint,prettier"'],
  [{ exclude: ['react@7'] }, '"react@7"'],
  [{ exclude: ['@types/node@22'] }, '"@types/node@22"'],
  [{ group: [['react ', 'react-dom']] }, '"react "'],
  [{ group: [['react dom', 'scheduler']] }, '"react dom"'],
  [{ group: [['react@7', 'react-dom']] }, '"react@7"'],
])('reject a value that is not a single package name: %j', (config, name) => {
  const key = Object.keys(config)[0]

  expect(() => parseConfig(JSON.stringify(config))).toThrow(
    `"${key}": ${name} is not a single package name`,
  )
})

test('accept scoped names and wildcards', () => {
  const config = {
    exclude: ['@types/*', '@scope/name', '*'],
    group: [['vitest', '@vitest/*']],
  }

  expect(parseConfig(JSON.stringify(config))).toEqual(config)
})
