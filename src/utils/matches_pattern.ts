// Match a name against a pattern where `*` matches any sequence of characters,
// including `/`, so that `@vitest/*` matches `@vitest/ui` and `react*` matches `react-dom`
const matchesPattern = (pattern: string, name: string): boolean => {
  const regexSource = pattern.split('*').map(escapeRegex).join('.*')

  return new RegExp(`^${regexSource}$`).test(name)
}

export const matchesAnyPattern = (patterns: string[], name: string): boolean =>
  patterns.some((pattern) => matchesPattern(pattern, name))

export const hasWildcard = (pattern: string): boolean => pattern.includes('*')

const escapeRegex = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export default matchesPattern
