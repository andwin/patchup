export const severities = [
  'critical',
  'high',
  'moderate',
  'low',
  'info',
] as const

export type Severity = (typeof severities)[number]

export type VulnerabilityCounts = Record<Severity, number>

export type Advisory = {
  module_name: string
  severity: Severity
  title: string
}

type AuditReport = {
  advisories: Record<string, Advisory>
  metadata: { vulnerabilities: VulnerabilityCounts }
}

export default AuditReport
