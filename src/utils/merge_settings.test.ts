import { expect, test } from 'vitest'
import mergeSettings from './merge_settings'

const config = {
  below: ['react@8'],
  exclude: ['@types/*'],
  group: [['react', 'react-dom']],
  test: 'pnpm test:ci',
  'pre-update': 'pnpm build',
}

test('use the config when there are no arguments', () => {
  expect(mergeSettings(config, {})).toEqual({
    versionLimits: [{ pattern: 'react', below: [8, 0, 0] }],
    excludedPackages: ['@types/*'],
    groups: [['react', 'react-dom']],
    customCommands: { test: 'pnpm test:ci', preUpdate: 'pnpm build' },
  })
})

test('use the arguments when the config is empty', () => {
  expect(
    mergeSettings(
      {},
      {
        below: ['zod@4'],
        exclude: ['eslint'],
        group: ['vitest,@vitest/*'],
        test: 'pnpm test:unit',
        'pre-update': 'pnpm codegen',
      },
    ),
  ).toEqual({
    versionLimits: [{ pattern: 'zod', below: [4, 0, 0] }],
    excludedPackages: ['eslint'],
    groups: [['vitest', '@vitest/*']],
    customCommands: { test: 'pnpm test:unit', preUpdate: 'pnpm codegen' },
  })
})

test('return empty settings when both are empty', () => {
  expect(mergeSettings({}, {})).toEqual({
    versionLimits: [],
    excludedPackages: [],
    groups: [],
    customCommands: { test: undefined, preUpdate: undefined },
  })
})

test('add below, exclude and group from the arguments to the config', () => {
  const settings = mergeSettings(config, {
    below: ['zod@4', 'react@7'],
    exclude: ['eslint'],
    group: ['vitest,@vitest/*'],
  })

  expect(settings.versionLimits).toEqual([
    { pattern: 'react', below: [8, 0, 0] },
    { pattern: 'zod', below: [4, 0, 0] },
    { pattern: 'react', below: [7, 0, 0] },
  ])
  expect(settings.excludedPackages).toEqual(['@types/*', 'eslint'])
  expect(settings.groups).toEqual([
    ['react', 'react-dom'],
    ['vitest', '@vitest/*'],
  ])
})

test('replace test and pre-update from the config with the arguments', () => {
  const settings = mergeSettings(config, {
    test: 'pnpm test:unit',
    'pre-update': 'pnpm codegen',
  })

  expect(settings.customCommands).toEqual({
    test: 'pnpm test:unit',
    preUpdate: 'pnpm codegen',
  })
})

test.each([null, '', '  '])(
  'keep the commands from the config when the flags have the value %j',
  (value) => {
    const settings = mergeSettings(config, { test: value, 'pre-update': value })

    expect(settings.customCommands).toEqual({
      test: 'pnpm test:ci',
      preUpdate: 'pnpm build',
    })
  },
)

test('trim the commands from the arguments', () => {
  const settings = mergeSettings(config, {
    test: ' pnpm test:unit ',
    'pre-update': ' pnpm codegen ',
  })

  expect(settings.customCommands).toEqual({
    test: 'pnpm test:unit',
    preUpdate: 'pnpm codegen',
  })
})
