import { execa } from 'execa'
import type AuditReport from '../types/audit_report'
import type CommandError from '../types/command_error'

// pnpm audit exits non-zero when it finds vulnerabilities, so check the report instead of the exit code
const runAudit = async (): Promise<AuditReport> => {
  const { stdout, stderr } = await execa('pnpm', ['audit', '--json'], {
    reject: false,
  })

  const report = parseReport(stdout)
  if (!report?.metadata?.vulnerabilities) {
    const error: CommandError = new Error('pnpm audit failed')
    error.stdout = stdout
    error.stderr = stderr
    throw error
  }

  return report
}

const parseReport = (stdout: string): AuditReport | undefined => {
  try {
    return JSON.parse(stdout)
  } catch {
    return undefined
  }
}

export default runAudit
