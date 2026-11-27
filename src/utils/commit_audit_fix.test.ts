import { expect, test } from 'vitest'
import type AuditReport from '../types/audit_report'
import { generateAuditFixMessage } from './commit_audit_fix'

const before: AuditReport = {
  advisories: {},
  metadata: {
    vulnerabilities: { info: 0, low: 1, moderate: 3, high: 2, critical: 0 },
  },
}

const after: AuditReport = {
  advisories: {},
  metadata: {
    vulnerabilities: { info: 0, low: 1, moderate: 0, high: 0, critical: 0 },
  },
}

test('describe the vulnerabilities before and after and list the overrides', () => {
  const overrides = {
    'rollup@<4.59.0': '>=4.59.0',
    'vite@<7.3.2': '>=7.3.2',
  }

  expect(generateAuditFixMessage(before, after, overrides)).toEqual([
    '-m',
    'Fixing vulnerabilities with pnpm audit',
    '-m',
    [
      'Vulnerabilities before: 6 (high 2, moderate 3, low 1)',
      'Vulnerabilities after: 1 (low 1)',
      '',
      'Overrides:',
      '- rollup@<4.59.0: >=4.59.0',
      '- vite@<7.3.2: >=7.3.2',
    ].join('\n'),
  ])
})

test('leave out the overrides when there are none', () => {
  expect(generateAuditFixMessage(before, after, {})).toEqual([
    '-m',
    'Fixing vulnerabilities with pnpm audit',
    '-m',
    [
      'Vulnerabilities before: 6 (high 2, moderate 3, low 1)',
      'Vulnerabilities after: 1 (low 1)',
    ].join('\n'),
  ])
})
