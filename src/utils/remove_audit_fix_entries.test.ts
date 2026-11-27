import { expect, test } from 'vitest'
import { removeAuditFixEntries } from './remove_audit_fix_entries'

test('remove the overrides and keep the other settings and comments', () => {
  const content = [
    '# Workspace settings',
    'allowBuilds:',
    '  esbuild: true # needed for vite',
    '',
    'overrides:',
    "  rollup@<4.59.0: '>=4.59.0'",
    "  vite@<7.3.2: '>=7.3.2'",
    '',
    'catalog:',
    '  react: ^19.0.0',
    '',
  ].join('\n')

  expect(removeAuditFixEntries(content)).toBe(
    [
      '# Workspace settings',
      'allowBuilds:',
      '  esbuild: true # needed for vite',
      '',
      'catalog:',
      '  react: ^19.0.0',
      '',
    ].join('\n'),
  )
})

test('leave the content untouched when there are no overrides', () => {
  const content = 'allowBuilds:\n  esbuild:   true\n'

  expect(removeAuditFixEntries(content)).toBe(content)
})

test('leave an empty file when the overrides were the only setting', () => {
  const content = "overrides:\n  rollup@<4.59.0: '>=4.59.0'\n"

  expect(removeAuditFixEntries(content)).toBe('')
})

test('remove the versioned release age exclusions and keep the package names', () => {
  const content = [
    'minimumReleaseAgeExclude:',
    '  - rollup@4.59.0',
    '  - vite@7.3.2 || 7.3.5',
    "  - '@babel/core@7.28.0'",
    '  - webpack',
    "  - '@myorg/*'",
    '',
  ].join('\n')

  expect(removeAuditFixEntries(content)).toBe(
    ['minimumReleaseAgeExclude:', '  - webpack', "  - '@myorg/*'", ''].join(
      '\n',
    ),
  )
})

test('remove the release age exclusions when only versioned entries were left', () => {
  const content = [
    'allowBuilds:',
    '  esbuild: true',
    'minimumReleaseAgeExclude:',
    '  - rollup@4.59.0',
    '',
  ].join('\n')

  expect(removeAuditFixEntries(content)).toBe('allowBuilds:\n  esbuild: true\n')
})
