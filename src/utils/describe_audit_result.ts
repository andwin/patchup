import type AuditReport from '../types/audit_report'
import formatVulnerabilityCounts from './format_vulnerability_counts'

export const describeUnchanged = (report: AuditReport): string[] => {
  const remaining = describeRemaining(report)
  if (!remaining.length) return ['✅ No changes needed to fix vulnerabilities']

  return [
    '⚠️ No vulnerabilities could be fixed automatically',
    `Vulnerabilities: ${formatVulnerabilityCounts(report.metadata.vulnerabilities)}`,
    ...remaining,
  ]
}

export const describeRemaining = (report: AuditReport): string[] => {
  const advisories = new Set(
    Object.values(report.advisories).map(
      ({ module_name, severity, title }) =>
        `  ${module_name} (${severity}): ${title}`,
    ),
  )
  if (!advisories.size) return []

  return ['Remaining:', ...advisories]
}
