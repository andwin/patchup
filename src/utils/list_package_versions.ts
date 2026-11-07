import { execa } from 'execa'
import type PackageManager from '../types/package_manager'

const listPackageVersions = async (
  packageManager: PackageManager,
  packageName: string,
): Promise<string[]> => {
  try {
    const { stdout } = await execa(packageManager, [
      'view',
      packageName,
      'versions',
      '--json',
    ])

    return parseVersionsOutput(stdout)
  } catch (e) {
    ;(e as Error).message = `Failed to list versions for ${packageName}`
    throw e
  }
}

export const parseVersionsOutput = (stdout: string): string[] => {
  const versions: string | string[] = JSON.parse(stdout)

  // A package with a single version is printed as a string instead of a list
  return Array.isArray(versions) ? versions : [versions]
}

export default listPackageVersions
