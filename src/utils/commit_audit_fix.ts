import { execa } from 'execa'
import type AuditReport from '../types/audit_report'
import formatVulnerabilityCounts from './format_vulnerability_counts'
import { readOverrides } from './remove_audit_fix_entries'

const commitAuditFix = async (before: AuditReport, after: AuditReport) => {
  const overrides = await readOverrides()
  const messageArguments = generateAuditFixMessage(before, after, overrides)

  // pnpm audit --fix update can also change the dependency ranges in package.json files
  await execa('git', ['add', '--all'])
  await execa('git', ['commit', ...messageArguments])
}

export const generateAuditFixMessage = (
  before: AuditReport,
  after: AuditReport,
  overrides: Record<string, string>,
): string[] => {
  const lines = [
    `Vulnerabilities before: ${formatVulnerabilityCounts(before.metadata.vulnerabilities)}`,
    `Vulnerabilities after: ${formatVulnerabilityCounts(after.metadata.vulnerabilities)}`,
  ]

  const entries = Object.entries(overrides)
  if (entries.length) {
    lines.push(
      '',
      'Overrides:',
      ...entries.map(([selector, version]) => `- ${selector}: ${version}`),
    )
  }

  return [
    '-m',
    'Fixing vulnerabilities with pnpm audit',
    '-m',
    lines.join('\n'),
  ]
}

export default commitAuditFix
