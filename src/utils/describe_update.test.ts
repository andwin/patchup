import { expect, test } from 'vitest'
import type Update from '../types/update'
import describeUpdate from './describe_update'

test('describe an update with package name, versions and workspace', () => {
  const update: Update = {
    packageName: 'next',
    workspace: { name: 'kurser', root: false },
    versionDiff: 'patch',
    currentVersion: '15.0.0',
    latestVersion: '15.0.1',
  }

  expect(describeUpdate(update)).toBe('next 15.0.0 => 15.0.1 in kurser')
})

test('leave out the workspace when the root workspace has no name', () => {
  const update: Update = {
    packageName: 'next',
    workspace: { name: '', root: true },
    versionDiff: 'patch',
    currentVersion: '15.0.0',
    latestVersion: '15.0.1',
  }

  expect(describeUpdate(update)).toBe('next 15.0.0 => 15.0.1')
})
