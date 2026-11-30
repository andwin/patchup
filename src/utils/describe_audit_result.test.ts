import { expect, test } from 'vitest'
import type AuditReport from '../types/audit_report'
import { describeRemaining, describeUnchanged } from './describe_audit_result'

const clean: AuditReport = {
  advisories: {},
  metadata: {
    vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0 },
  },
}

const vulnerable: AuditReport = {
  advisories: {
    '1': { module_name: 'foo', severity: 'high', title: 'Some vulnerability' },
    '2': { module_name: 'foo', severity: 'high', title: 'Some vulnerability' },
  },
  metadata: {
    vulnerabilities: { info: 0, low: 0, moderate: 0, high: 2, critical: 0 },
  },
}

test('say that no changes are needed when there are no vulnerabilities', () => {
  expect(describeUnchanged(clean)).toEqual([
    '✅ No changes needed to fix vulnerabilities',
  ])
})

test('warn and list the vulnerabilities when nothing could be fixed', () => {
  expect(describeUnchanged(vulnerable)).toEqual([
    '⚠️ No vulnerabilities could be fixed automatically',
    'Vulnerabilities: 2 (high 2)',
    'Remaining:',
    '  foo (high): Some vulnerability',
  ])
})

test('leave out the list when no vulnerabilities remain', () => {
  expect(describeRemaining(clean)).toEqual([])
})
