// Match a name against a pattern where `*` matches any sequence of characters,
// including `/`, so that `@vitest/*` matches `@vitest/ui` and `react*` matches `react-dom`
const matchesPattern = (pattern: string, name: string): boolean => {
  const regexSource = pattern.split('*').map(escapeRegex).join('.*')

  return new RegExp(`^${regexSource}$`).test(name)
}

const escapeRegex = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export default matchesPattern
