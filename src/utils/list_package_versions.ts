import { ExecaError, execa } from 'execa'
import type PackageManager from '../types/package_manager'

type ErrorOutput = {
  error?: {
    code?: string
    summary?: string
    message?: string
  }
}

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
    throw new Error(
      `Failed to list versions for ${packageName}: ${describeFailure(e)}`,
      { cause: e },
    )
  }
}

export const parseVersionsOutput = (stdout: string): string[] => {
  const versions: string | string[] = JSON.parse(stdout)

  // A package with a single version is printed as a string instead of a list
  return Array.isArray(versions) ? versions : [versions]
}

const describeFailure = (e: unknown): string => {
  if (e instanceof ExecaError) {
    return parseErrorOutput(String(e.stdout ?? '')) ?? e.shortMessage
  }

  return (e as Error).message
}

export const parseErrorOutput = (stdout: string): string | undefined => {
  // With --json, both npm and pnpm print the error as json on stdout
  let output: ErrorOutput
  try {
    output = JSON.parse(stdout)
  } catch {
    return undefined
  }

  const { code, summary, message } = output?.error ?? {}
  const reason = summary ?? message
  if (!reason) return undefined

  return code ? `${code} ${reason}` : reason
}

export default listPackageVersions
