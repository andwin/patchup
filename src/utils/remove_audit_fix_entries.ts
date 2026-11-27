import { readFile, writeFile } from 'node:fs/promises'
import { isScalar, isSeq, parseDocument } from 'yaml'

const workspaceFile = 'pnpm-workspace.yaml'

const removeAuditFixEntriesFromWorkspaceFile = async () => {
  const content = await readWorkspaceFile()
  if (content === undefined) return

  const cleaned = removeAuditFixEntries(content)
  if (cleaned === content) return

  await writeFile(workspaceFile, cleaned)
}

const readWorkspaceFile = async (): Promise<string | undefined> => {
  try {
    const content = await readFile(workspaceFile, 'utf-8')

    return content
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw e
  }
}

// pnpm audit --fix writes overrides, and exclusions for the patched versions from minimumReleaseAge
export const removeAuditFixEntries = (content: string): string => {
  const doc = parseDocument(content)
  let changed = false

  if (doc.has('overrides')) {
    doc.delete('overrides')
    changed = true
  }

  const exclusions = doc.get('minimumReleaseAgeExclude')
  if (isSeq(exclusions)) {
    const kept = exclusions.items.filter(
      (item) => !(isScalar(item) && isVersionedPackage(String(item.value))),
    )
    if (kept.length !== exclusions.items.length) {
      exclusions.items = kept
      changed = true
    }
    if (!kept.length) {
      doc.delete('minimumReleaseAgeExclude')
    }
  }

  if (!changed) return content

  // An empty document would otherwise be written as {}
  if (!Object.keys(doc.toJS() ?? {}).length) return ''

  return doc.toString()
}

// Entries added by pnpm audit --fix have a version, e.g. rollup@4.59.0, while hand written ones are usually just a package name
const isVersionedPackage = (entry: string) => entry.indexOf('@', 1) > 0

export const readOverrides = async (): Promise<Record<string, string>> => {
  const content = await readWorkspaceFile()
  if (content === undefined) return {}

  return parseDocument(content).toJS()?.overrides ?? {}
}

export default removeAuditFixEntriesFromWorkspaceFile
