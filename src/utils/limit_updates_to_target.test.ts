import { expect, test, vi } from 'vitest'
import type Update from '../types/update'
import limitUpdatesToTarget from './limit_updates_to_target'

const workspace = { name: 'root', root: true }

const versionsByPackage: Record<string, string[]> = {
  vitest: ['3.0.1', '3.0.2', '3.1.0', '4.0.0'],
  zod: ['4.1.13', '4.3.2'],
  sass: ['1.96.0', '1.96.1'],
}

const listVersions = async (packageName: string) =>
  versionsByPackage[packageName]

test('returns all updates unchanged when no target is set', async () => {
  const updates: Update[] = [
    {
      packageName: 'vitest',
      workspace,
      versionDiff: 'major',
      currentVersion: '3.0.1',
      targetVersion: '4.0.0',
    },
    {
      packageName: 'canary',
      workspace,
      versionDiff: 'unknown',
      currentVersion: '1.0.0-beta.1',
      targetVersion: '1.0.0',
    },
  ]

  const result = await limitUpdatesToTarget(updates, undefined, listVersions)

  expect(result).toEqual(updates)
})

test('returns all updates unchanged when target is latest', async () => {
  const updates: Update[] = [
    {
      packageName: 'vitest',
      workspace,
      versionDiff: 'major',
      currentVersion: '3.0.1',
      targetVersion: '4.0.0',
    },
    {
      packageName: 'canary',
      workspace,
      versionDiff: 'unknown',
      currentVersion: '1.0.0-beta.1',
      targetVersion: '1.0.0',
    },
  ]

  const result = await limitUpdatesToTarget(updates, 'latest', listVersions)

  expect(result).toEqual(updates)
})

test('targets the latest patch version when the latest version is a minor or major', async () => {
  const updates: Update[] = [
    {
      packageName: 'vitest',
      workspace,
      versionDiff: 'major',
      currentVersion: '3.0.1',
      targetVersion: '4.0.0',
    },
  ]
  const expected: Update[] = [
    {
      packageName: 'vitest',
      workspace,
      versionDiff: 'patch',
      currentVersion: '3.0.1',
      targetVersion: '3.0.2',
    },
  ]

  const result = await limitUpdatesToTarget(updates, 'patch', listVersions)

  expect(result).toEqual(expected)
})

test('targets the latest minor version when the latest version is a major', async () => {
  const updates: Update[] = [
    {
      packageName: 'vitest',
      workspace,
      versionDiff: 'major',
      currentVersion: '3.0.1',
      targetVersion: '4.0.0',
    },
  ]
  const expected: Update[] = [
    {
      packageName: 'vitest',
      workspace,
      versionDiff: 'minor',
      currentVersion: '3.0.1',
      targetVersion: '3.1.0',
    },
  ]

  const result = await limitUpdatesToTarget(updates, 'minor', listVersions)

  expect(result).toEqual(expected)
})

test('removes updates without a newer version within the target', async () => {
  const updates: Update[] = [
    {
      packageName: 'zod',
      workspace,
      versionDiff: 'minor',
      currentVersion: '4.1.13',
      targetVersion: '4.3.2',
    },
  ]

  const result = await limitUpdatesToTarget(updates, 'patch', listVersions)

  expect(result).toEqual([])
})

test('keeps updates within the target without listing versions', async () => {
  const listedPackages: string[] = []
  const recordingListVersions = async (packageName: string) => {
    listedPackages.push(packageName)

    return versionsByPackage[packageName]
  }
  const updates: Update[] = [
    {
      packageName: 'sass',
      workspace,
      versionDiff: 'patch',
      currentVersion: '1.96.0',
      targetVersion: '1.96.1',
    },
  ]

  const result = await limitUpdatesToTarget(
    updates,
    'minor',
    recordingListVersions,
  )

  expect(result).toEqual(updates)
  expect(listedPackages).toEqual([])
})

test('removes updates with an unknown version diff when a target is set', async () => {
  const updates: Update[] = [
    {
      packageName: 'canary',
      workspace,
      versionDiff: 'unknown',
      currentVersion: '1.0.0-beta.1',
      targetVersion: '1.0.0',
    },
  ]

  const result = await limitUpdatesToTarget(updates, 'patch', listVersions)

  expect(result).toEqual([])
})

test('limits how many versions lookups run at once', async () => {
  let active = 0
  let maxActive = 0
  const countingListVersions = async () => {
    active++
    maxActive = Math.max(maxActive, active)
    await new Promise((resolve) => setTimeout(resolve, 1))
    active--

    return ['3.0.1', '3.0.2', '4.0.0']
  }
  const updates: Update[] = Array.from({ length: 30 }, (_, index) => ({
    packageName: `package-${index}`,
    workspace,
    versionDiff: 'major',
    currentVersion: '3.0.1',
    targetVersion: '4.0.0',
  }))

  await limitUpdatesToTarget(updates, 'patch', countingListVersions)

  expect(maxActive).toBe(8)
})

test('removes updates where the only versions within the target are above the latest version', async () => {
  const updates: Update[] = [
    {
      packageName: 'rolled-back',
      workspace,
      versionDiff: 'minor',
      currentVersion: '4.1.0',
      targetVersion: '4.0.5',
    },
  ]
  const listRolledBackVersions = async () => ['4.0.5', '4.1.0', '4.1.3']

  const result = await limitUpdatesToTarget(
    updates,
    'patch',
    listRolledBackVersions,
  )

  expect(result).toEqual([])
})

test('skips updates whose versions cannot be listed and warns about them', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const failingListVersions = async (packageName: string) => {
    if (packageName === 'private-package') {
      throw new Error('E404 Not Found')
    }

    return versionsByPackage[packageName]
  }
  const updates: Update[] = [
    {
      packageName: 'private-package',
      workspace,
      versionDiff: 'major',
      currentVersion: '1.0.0',
      targetVersion: '2.0.0',
    },
    {
      packageName: 'vitest',
      workspace,
      versionDiff: 'major',
      currentVersion: '3.0.1',
      targetVersion: '4.0.0',
    },
  ]
  const expected: Update[] = [
    {
      packageName: 'vitest',
      workspace,
      versionDiff: 'patch',
      currentVersion: '3.0.1',
      targetVersion: '3.0.2',
    },
  ]

  const result = await limitUpdatesToTarget(
    updates,
    'patch',
    failingListVersions,
  )

  expect(result).toEqual(expected)
  expect(warn).toHaveBeenCalledWith(
    expect.stringContaining('private-package'),
    'E404 Not Found',
  )

  warn.mockRestore()
})
