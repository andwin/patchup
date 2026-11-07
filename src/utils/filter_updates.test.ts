import { expect, test } from 'vitest'
import type Update from '../types/update'
import filterUpdates from './filter_updates'

test('return all updates if no filter is provided', () => {
  const updates: Update[] = [
    {
      packageName: 'vitest',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '3.2.4',
      targetVersion: '4.0.16',
    },
    {
      packageName: 'zod',
      workspace: { name: 'root', root: true },
      versionDiff: 'minor',
      currentVersion: '4.1.13',
      targetVersion: '4.3.2',
    },
    {
      packageName: 'sass',
      workspace: { name: 'root', root: true },
      versionDiff: 'patch',
      currentVersion: '1.96.0',
      targetVersion: '1.96.1',
    },
  ]
  const expected: Update[] = [
    {
      packageName: 'vitest',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '3.2.4',
      targetVersion: '4.0.16',
    },
    {
      packageName: 'zod',
      workspace: { name: 'root', root: true },
      versionDiff: 'minor',
      currentVersion: '4.1.13',
      targetVersion: '4.3.2',
    },
    {
      packageName: 'sass',
      workspace: { name: 'root', root: true },
      versionDiff: 'patch',
      currentVersion: '1.96.0',
      targetVersion: '1.96.1',
    },
  ]

  const result = filterUpdates(updates, {})

  expect(result).toEqual(expected)
})

test('filter updates by packages name when packages argument is provided', () => {
  const updates: Update[] = [
    {
      packageName: 'vitest',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '3.2.4',
      targetVersion: '4.0.16',
    },
    {
      packageName: 'zod',
      workspace: { name: 'root', root: true },
      versionDiff: 'minor',
      currentVersion: '4.1.13',
      targetVersion: '4.3.2',
    },
    {
      packageName: 'sass',
      workspace: { name: 'root', root: true },
      versionDiff: 'patch',
      currentVersion: '1.96.0',
      targetVersion: '1.96.1',
    },
  ]
  const expected: Update[] = [
    {
      packageName: 'zod',
      workspace: { name: 'root', root: true },
      versionDiff: 'minor',
      currentVersion: '4.1.13',
      targetVersion: '4.3.2',
    },
    {
      packageName: 'sass',
      workspace: { name: 'root', root: true },
      versionDiff: 'patch',
      currentVersion: '1.96.0',
      targetVersion: '1.96.1',
    },
  ]

  const result = filterUpdates(updates, { packages: ['zod', 'sass'] })

  expect(result).toEqual(expected)
})

test('does not filter on version diff, since that is handled when the target version is picked', () => {
  const updates: Update[] = [
    {
      packageName: 'vitest',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '3.2.4',
      targetVersion: '4.0.16',
    },
  ]

  const result = filterUpdates(updates, { maxVersionDiff: 'patch' })

  expect(result).toEqual(updates)
})

test('filter packages by a wildcard pattern', () => {
  const updates: Update[] = [
    {
      packageName: 'react',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '18.3.1',
      targetVersion: '19.2.0',
    },
    {
      packageName: 'react-dom',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '18.3.1',
      targetVersion: '19.2.0',
    },
    {
      packageName: 'sass',
      workspace: { name: 'root', root: true },
      versionDiff: 'patch',
      currentVersion: '1.96.0',
      targetVersion: '1.96.1',
    },
  ]
  const expected: Update[] = [
    {
      packageName: 'react',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '18.3.1',
      targetVersion: '19.2.0',
    },
    {
      packageName: 'react-dom',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '18.3.1',
      targetVersion: '19.2.0',
    },
  ]

  const result = filterUpdates(updates, { packages: ['react*'] })

  expect(result).toEqual(expected)
})

test('exclude updates by package name', () => {
  const updates: Update[] = [
    {
      packageName: 'vitest',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '3.2.4',
      targetVersion: '4.0.16',
    },
    {
      packageName: 'zod',
      workspace: { name: 'root', root: true },
      versionDiff: 'minor',
      currentVersion: '4.1.13',
      targetVersion: '4.3.2',
    },
    {
      packageName: 'sass',
      workspace: { name: 'root', root: true },
      versionDiff: 'patch',
      currentVersion: '1.96.0',
      targetVersion: '1.96.1',
    },
  ]
  const expected: Update[] = [
    {
      packageName: 'vitest',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '3.2.4',
      targetVersion: '4.0.16',
    },
    {
      packageName: 'sass',
      workspace: { name: 'root', root: true },
      versionDiff: 'patch',
      currentVersion: '1.96.0',
      targetVersion: '1.96.1',
    },
  ]

  const result = filterUpdates(updates, { excludedPackages: ['zod'] })

  expect(result).toEqual(expected)
})

test('exclude updates by a wildcard pattern', () => {
  const updates: Update[] = [
    {
      packageName: '@types/node',
      workspace: { name: 'root', root: true },
      versionDiff: 'minor',
      currentVersion: '22.0.0',
      targetVersion: '22.1.0',
    },
    {
      packageName: '@types/react',
      workspace: { name: 'root', root: true },
      versionDiff: 'patch',
      currentVersion: '19.0.0',
      targetVersion: '19.0.1',
    },
    {
      packageName: 'sass',
      workspace: { name: 'root', root: true },
      versionDiff: 'patch',
      currentVersion: '1.96.0',
      targetVersion: '1.96.1',
    },
  ]
  const expected: Update[] = [
    {
      packageName: 'sass',
      workspace: { name: 'root', root: true },
      versionDiff: 'patch',
      currentVersion: '1.96.0',
      targetVersion: '1.96.1',
    },
  ]

  const result = filterUpdates(updates, { excludedPackages: ['@types/*'] })

  expect(result).toEqual(expected)
})

test('excluded packages take precedence over the packages filter', () => {
  const updates: Update[] = [
    {
      packageName: 'react',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '18.3.1',
      targetVersion: '19.2.0',
    },
    {
      packageName: 'react-dom',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '18.3.1',
      targetVersion: '19.2.0',
    },
    {
      packageName: 'sass',
      workspace: { name: 'root', root: true },
      versionDiff: 'patch',
      currentVersion: '1.96.0',
      targetVersion: '1.96.1',
    },
  ]
  const expected: Update[] = [
    {
      packageName: 'react',
      workspace: { name: 'root', root: true },
      versionDiff: 'major',
      currentVersion: '18.3.1',
      targetVersion: '19.2.0',
    },
  ]

  const result = filterUpdates(updates, {
    packages: ['react*'],
    excludedPackages: ['react-dom'],
  })

  expect(result).toEqual(expected)
})
