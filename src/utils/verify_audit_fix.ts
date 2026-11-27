import type PackageManager from '../types/package_manager'

export const verifyAuditFix = (
  packageManager: PackageManager,
  auditFixEnabled: boolean,
) => {
  if (!auditFixEnabled || packageManager === 'pnpm') return

  console.error('--audit-fix and --audit-fix-only only support pnpm')
  process.exit(1)
}
