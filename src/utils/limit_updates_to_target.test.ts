import { expect, test, vi } from 'vitest'
import type Update from '../types/update'
import type VersionLimit from '../types/version_limit'
import limitUpdatesToTarget from './limit_updates_to_target'

const workspace = { name: 'root', root: true }

const versionsByPackage: Record<string, string[]> = {
  vitest: ['3.0.1', '3.0.2', '3.1.0', '4.0.0'],
  zod: ['4.1.13', '4.3.2'],
  sass: ['1.96.0', '1.96.1'],
  react: ['5.9.0', '6.0.0', '6.2.4', '6.3.0', '7.0.0', '7.1.0'],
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

const reactLimit: VersionLimit[] = [{ pattern: 'react', below: [7, 0, 0] }]

const reactUpdate = (
  currentVersion: string,
  targetVersion: string,
  versionDiff: Update['versionDiff'],
): Update => ({
  packageName: 'react',
  workspace,
  versionDiff,
  currentVersion,
  targetVersion,
})

test('limits an update to the latest version below the limit', async () => {
  const update = reactUpdate('5.9.0', '7.1.0', 'major')

  const result = await limitUpdatesToTarget(
    [update],
    undefined,
    listVersions,
    reactLimit,
  )

  expect(result).toEqual([reactUpdate('5.9.0', '6.3.0', 'major')])
})

test('keeps updates below the limit without listing versions', async () => {
  const listVersionsSpy = vi.fn(listVersions)
  const updates: Update[] = [
    reactUpdate('5.9.0', '6.3.0', 'major'),
    {
      packageName: 'zod',
      workspace,
      versionDiff: 'minor',
      currentVersion: '4.1.13',
      targetVersion: '4.3.2',
    },
  ]

  const result = await limitUpdatesToTarget(
    updates,
    'latest',
    listVersionsSpy,
    reactLimit,
  )

  expect(result).toEqual(updates)
  expect(listVersionsSpy).not.toHaveBeenCalled()
})

test('keeps updates with an unknown version diff when no limit matches them', async () => {
  const updates: Update[] = [
    {
      packageName: 'canary',
      workspace,
      versionDiff: 'unknown',
      currentVersion: '1.0.0-beta.1',
      targetVersion: '1.0.0',
    },
    reactUpdate('5.9.0', '7.1.0', 'major'),
  ]

  const result = await limitUpdatesToTarget(
    updates,
    undefined,
    listVersions,
    reactLimit,
  )

  expect(result.map((update) => update.packageName)).toEqual([
    'canary',
    'react',
  ])
})

test('removes an update when the current version is at or above the limit', async () => {
  const result = await limitUpdatesToTarget(
    [reactUpdate('7.0.0', '7.1.0', 'minor')],
    undefined,
    listVersions,
    reactLimit,
  )

  expect(result).toEqual([])
})

test('removes an update when the latest version cannot be parsed and a limit matches', async () => {
  const result = await limitUpdatesToTarget(
    [reactUpdate('6.0.0', '8.0.0-rc.1', 'unknown')],
    undefined,
    listVersions,
    reactLimit,
  )

  expect(result).toEqual([])
})

test('applies both the target and the limit', async () => {
  const result = await limitUpdatesToTarget(
    [reactUpdate('6.0.0', '7.1.0', 'major')],
    'minor',
    listVersions,
    [{ pattern: 'react', below: [6, 3, 0] }],
  )

  expect(result).toEqual([reactUpdate('6.0.0', '6.2.4', 'minor')])
})

test('looks up the versions once for a package limited by both the target and the limit', async () => {
  const listVersionsSpy = vi.fn(listVersions)

  await limitUpdatesToTarget(
    [reactUpdate('6.0.0', '7.1.0', 'major')],
    'patch',
    listVersionsSpy,
    reactLimit,
  )

  expect(listVersionsSpy).toHaveBeenCalledTimes(1)
})

test('skips a package with a limit when its versions cannot be listed', async () => {
  const failingListVersions = async () => {
    throw new Error('E404')
  }

  const result = await limitUpdatesToTarget(
    [reactUpdate('5.9.0', '7.1.0', 'major')],
    undefined,
    failingListVersions,
    reactLimit,
  )

  expect(result).toEqual([])
})

test('keeps a pre-release update that is below the limit', async () => {
  const listVersionsSpy = vi.fn(listVersions)
  const update = reactUpdate('1.0.0-beta.2', '1.0.0-beta.3', 'unknown')

  const result = await limitUpdatesToTarget(
    [update],
    undefined,
    listVersionsSpy,
    reactLimit,
  )

  expect(result).toEqual([update])
  expect(listVersionsSpy).not.toHaveBeenCalled()
})

test('removes a pre-release update of the limit version', async () => {
  const result = await limitUpdatesToTarget(
    [reactUpdate('6.0.0', '7.0.0-rc.1', 'unknown')],
    undefined,
    listVersions,
    reactLimit,
  )

  expect(result).toEqual([])
})

test.each([
  ['7.0.0', '7.1.0'],
  ['7.0.0-rc.1', '7.1.0'],
  ['8.2.0', '8.3.0'],
])(
  'does not list versions when the current version %s is at or above the limit',
  async (currentVersion, latestVersion) => {
    const listVersionsSpy = vi.fn(listVersions)

    const result = await limitUpdatesToTarget(
      [reactUpdate(currentVersion, latestVersion, 'unknown')],
      undefined,
      listVersionsSpy,
      reactLimit,
    )

    expect(result).toEqual([])
    expect(listVersionsSpy).not.toHaveBeenCalled()
  },
)
