# `--below` Flag Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `--below <package>@<version>` so a package is only updated to versions lower than the given one.

**Architecture:** The flag values are parsed into `VersionLimit` objects and validated at startup. They travel in `UpdateFilter` to the existing limiting step (`limitUpdatesToTarget`), which already looks up version lists for `--target`. `pickTargetVersion` gets an optional exclusive upper limit, so one lookup serves both `--target` and `--below`.

**Tech Stack:** TypeScript, Node >= 24, vitest, command-line-args, biome. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-03-below-design.md`

## Global Constraints

- Flag name `--below`, alias `-b`, `multiple: true`
- Value is `<package>@<version>`, split on the **last** `@`
- `<version>` is one to three dot separated numbers, digits only. Left out parts count as 0
- The limit is exclusive
- When several patterns match a package, the lowest limit wins
- No new dependencies, no semver ranges, no downgrades
- Code style: arrow functions only, `type` not `interface`, single quotes, no semicolons, two spaces, module-level constants in camelCase, main function at the top of the file with helpers below, blank lines between logical steps, comments in English
- Commit messages: Conventional Commits without scope, imperative, lower case, no `Co-Authored-By` or other attribution
- Never run `git push`
- Before the first commit, run `git branch --show-current` and `git branch -vv`. Do not commit on `main`; use the branch the user names

## Review Focus

1. `-b` without a value. command-line-args yields `[]`, and the user expects an error, not a silently ignored flag (Task 1)
2. `--below` set for one package while another package has an `unknown` version diff, e.g. a pre-release as current version. The other package must stay in the list (Task 3)
3. Numeric comparison: `react@6.10` must allow `6.9.0`. A string comparison would not (Task 2)
4. Scoped names and wildcards: `@lexical/*@0.22` must split into `@lexical/*` and `0.22`, and `@scope/name` without a version must be rejected (Task 1)
5. A package already at or above its limit must be left out, never downgraded (Task 3)

---

### Task 1: Parse and validate `--below` values

**Files:**
- Create: `src/types/parsed_version.ts`, `src/types/version_limit.ts`
- Create: `src/utils/parse_version_limits.ts`, `src/utils/verify_below.ts`
- Test: `src/utils/parse_version_limits.test.ts`, `src/utils/verify_below.test.ts`

**Interfaces:**
- Produces:
  - `type ParsedVersion = [number, number, number]` (default export of `src/types/parsed_version.ts`)
  - `type VersionLimit = { pattern: string; below: ParsedVersion }` (default export of `src/types/version_limit.ts`)
  - `parseVersionLimit(value: string): VersionLimit | undefined` (named export)
  - `parseVersionLimits(values: string[] | undefined): VersionLimit[]` (default export). Skips values that cannot be parsed, since `verifyBelow` reports them
  - `verifyBelow(values: string[] | undefined): void` (named export). Prints with `console.error` and calls `process.exit(1)`, like `verifyTarget`

- [ ] **Step 1: Write the failing parser tests** in `src/utils/parse_version_limits.test.ts`

```ts
test.each([
  ['react@7', { pattern: 'react', below: [7, 0, 0] }],
  ['react@6.3', { pattern: 'react', below: [6, 3, 0] }],
  ['react@6.3.2', { pattern: 'react', below: [6, 3, 2] }],
  ['@scope/name@3', { pattern: '@scope/name', below: [3, 0, 0] }],
  ['@lexical/*@0.22', { pattern: '@lexical/*', below: [0, 22, 0] }],
  [' react@7 ', { pattern: 'react', below: [7, 0, 0] }],
])('parses %s', (value, expected) => {
  expect(parseVersionLimit(value)).toEqual(expected)
})

test.each([
  'react',
  'react@',
  '@7',
  '@scope/name',
  'react@^7',
  'react@7.x',
  'react@latest',
  'react@7.0.0.1',
  'react@7.',
  'react@7.0.0-beta.1',
  '',
])('returns undefined for %j', (value) => {
  expect(parseVersionLimit(value)).toBeUndefined()
})

test('parses a list and skips invalid values', () => {
  expect(parseVersionLimits(['react@7', 'nope', 'zod@4.2'])).toEqual([
    { pattern: 'react', below: [7, 0, 0] },
    { pattern: 'zod', below: [4, 2, 0] },
  ])
})

test('returns an empty list when the flag is left out', () => {
  expect(parseVersionLimits(undefined)).toEqual([])
})
```

- [ ] **Step 2: Run it and see it fail**

Run: `pnpm vitest run src/utils/parse_version_limits.test.ts`
Expected: FAIL, the module does not exist

- [ ] **Step 3: Create the two type files and implement `parse_version_limits.ts`**

Trim the value, split on `lastIndexOf('@')` (an index of 0 or -1 means there is no version), and match the version against `/^(\d+)(?:\.(\d+))?(?:\.(\d+))?$/`.

- [ ] **Step 4: Run the parser tests**

Run: `pnpm vitest run src/utils/parse_version_limits.test.ts`
Expected: PASS

- [ ] **Step 5: Write the failing validator tests** in `src/utils/verify_below.test.ts`

Use the same `console.error` and `process.exit` spies as `src/utils/verify_target.test.ts`.

```ts
test('accept when the flag is left out', () => {
  verifyBelow(undefined)

  expect(processExit).not.toHaveBeenCalled()
})

test('accept valid values', () => {
  verifyBelow(['react@7', '@lexical/*@0.22', 'react-dom@7'])

  expect(processExit).not.toHaveBeenCalled()
})

test('reject --below without a value', () => {
  expect(() => verifyBelow([])).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Missing value for --below. Expected <package>@<version>, e.g. react@7',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test.each(['react', '@scope/name', 'react@^7', 'react@7.x'])(
  'reject %s',
  (value) => {
    expect(() => verifyBelow(['zod@4', value])).toThrow()

    expect(consoleError).toHaveBeenCalledWith(
      `Invalid --below: "${value}". Expected <package>@<version>, e.g. react@7 or react@6.3`,
    )
    expect(processExit).toHaveBeenCalledWith(1)
  },
)

test('reject the same package given twice', () => {
  expect(() => verifyBelow(['react@7', 'react@6.3'])).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid --below: "react" is given more than once',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})
```

- [ ] **Step 6: Run it and see it fail**

Run: `pnpm vitest run src/utils/verify_below.test.ts`
Expected: FAIL, the module does not exist

- [ ] **Step 7: Implement `verifyBelow` in `src/utils/verify_below.ts`** using `parseVersionLimit`, with the three messages exactly as in the tests

- [ ] **Step 8: Run both test files**

Run: `pnpm vitest run src/utils/parse_version_limits.test.ts src/utils/verify_below.test.ts`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
git add src/types/parsed_version.ts src/types/version_limit.ts src/utils/parse_version_limits.ts src/utils/parse_version_limits.test.ts src/utils/verify_below.ts src/utils/verify_below.test.ts
git commit -m "feat: parse and validate --below values"
```

---

### Task 2: Pick a version below a limit

**Files:**
- Modify: `src/utils/pick_target_version.ts`
- Create: `src/utils/find_version_limit.ts`
- Test: `src/utils/pick_target_version.test.ts`, `src/utils/find_version_limit.test.ts`

**Interfaces:**
- Consumes: `ParsedVersion`, `VersionLimit` from Task 1
- Produces:
  - `pickTargetVersion(currentVersion: string, latestVersion: string, versions: string[], target: Target | undefined, below?: ParsedVersion): string | undefined`. `undefined` or `'latest'` as target means no target restriction. Existing call sites and tests keep working
  - Named exports from `pick_target_version.ts`: `parseVersion(version: string): ParsedVersion | undefined` and `compareVersions(a: ParsedVersion, b: ParsedVersion): number`. Both exist today as private helpers; the local `ParsedVersion` type is replaced by the one from `src/types/parsed_version.ts`
  - `findVersionLimit(versionLimits: VersionLimit[], packageName: string): ParsedVersion | undefined` (default export). The lowest `below` among the limits whose pattern matches, via `matchesPattern`

- [ ] **Step 1: Add failing tests** to `src/utils/pick_target_version.test.ts`

```ts
const reactVersions = ['5.9.0', '6.0.0', '6.2.4', '6.3.0', '6.3.1', '6.3.2', '6.9.0', '6.10.0', '7.0.0', '7.1.0']

test('picks the latest version below a major limit', () => {
  expect(pickTargetVersion('6.0.0', '7.1.0', reactVersions, undefined, [7, 0, 0])).toBe('6.10.0')
})

test('allows a major update below the limit', () => {
  expect(pickTargetVersion('5.9.0', '7.1.0', reactVersions, 'latest', [7, 0, 0])).toBe('6.10.0')
})

test('picks the latest version below a minor limit', () => {
  expect(pickTargetVersion('6.0.0', '7.1.0', reactVersions, undefined, [6, 3, 0])).toBe('6.2.4')
})

test('picks the latest version below a patch limit', () => {
  expect(pickTargetVersion('6.0.0', '7.1.0', reactVersions, undefined, [6, 3, 2])).toBe('6.3.1')
})

test('compares the limit numerically', () => {
  expect(pickTargetVersion('6.0.0', '7.1.0', reactVersions, undefined, [6, 10, 0])).toBe('6.9.0')
})

test('returns undefined when the current version is at or above the limit', () => {
  expect(pickTargetVersion('7.0.0', '7.1.0', reactVersions, undefined, [7, 0, 0])).toBeUndefined()
  expect(pickTargetVersion('7.0.0', '7.1.0', reactVersions, undefined, [6, 0, 0])).toBeUndefined()
})

test('applies both the target and the limit', () => {
  expect(pickTargetVersion('6.0.0', '7.1.0', reactVersions, 'minor', [6, 3, 0])).toBe('6.2.4')
  expect(pickTargetVersion('5.9.0', '7.1.0', reactVersions, 'minor', [7, 0, 0])).toBeUndefined()
})
```

- [ ] **Step 2: Run it and see the new tests fail**

Run: `pnpm vitest run src/utils/pick_target_version.test.ts`
Expected: the new tests FAIL, the existing ones PASS

- [ ] **Step 3: Change `pickTargetVersion`** to the signature above. A candidate must also satisfy `compareVersions(candidate, below) < 0` when `below` is given, and the target check only applies for `patch` and `minor`. Export `parseVersion` and `compareVersions`

- [ ] **Step 4: Run the tests**

Run: `pnpm vitest run src/utils/pick_target_version.test.ts`
Expected: PASS

- [ ] **Step 5: Write the failing tests** in `src/utils/find_version_limit.test.ts`

```ts
const versionLimits: VersionLimit[] = [
  { pattern: 'react', below: [7, 0, 0] },
  { pattern: '@lexical/*', below: [0, 22, 0] },
  { pattern: '@lexical/react', below: [0, 20, 0] },
  { pattern: '@lexical/utils', below: [0, 30, 0] },
]

test('returns the limit for a matching package name', () => {
  expect(findVersionLimit(versionLimits, 'react')).toEqual([7, 0, 0])
})

test('does not match a package that only starts with the name', () => {
  expect(findVersionLimit(versionLimits, 'react-dom')).toBeUndefined()
})

test('matches wildcards', () => {
  expect(findVersionLimit(versionLimits, '@lexical/list')).toEqual([0, 22, 0])
})

test('returns the lowest limit when several patterns match', () => {
  expect(findVersionLimit(versionLimits, '@lexical/react')).toEqual([0, 20, 0])
  expect(findVersionLimit(versionLimits, '@lexical/utils')).toEqual([0, 22, 0])
})

test('returns undefined without limits', () => {
  expect(findVersionLimit([], 'react')).toBeUndefined()
})
```

- [ ] **Step 6: Run it and see it fail**

Run: `pnpm vitest run src/utils/find_version_limit.test.ts`
Expected: FAIL, the module does not exist

- [ ] **Step 7: Implement `findVersionLimit`** in `src/utils/find_version_limit.ts`

- [ ] **Step 8: Run both test files**

Run: `pnpm vitest run src/utils/pick_target_version.test.ts src/utils/find_version_limit.test.ts`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
git add src/utils/pick_target_version.ts src/utils/pick_target_version.test.ts src/utils/find_version_limit.ts src/utils/find_version_limit.test.ts
git commit -m "feat: pick the latest version below a limit"
```

---

### Task 3: Apply the limits when listing updates

**Files:**
- Modify: `src/utils/limit_updates_to_target.ts`
- Test: `src/utils/limit_updates_to_target.test.ts`

**Interfaces:**
- Consumes: `findVersionLimit`, `pickTargetVersion`, `parseVersion`, `compareVersions` from Task 2
- Produces: `limitUpdatesToTarget(updates: Update[], target: Target | undefined, listVersions: ListVersions, versionLimits: VersionLimit[] = []): Promise<Update[]>`. The file and function keep their names

Rules for one update, in this order:

1. No `patch`/`minor` target and no limit matching the package: return the update unchanged, also when its version diff is `unknown`
2. A `patch`/`minor` target and an `unknown` version diff: leave it out (as today)
3. The target is satisfied (as today, or there is none) and the limit is satisfied (there is none, or the latest version parses and is below it): return the update unchanged, without calling `listVersions`
4. Otherwise look up the versions and call `pickTargetVersion` with the target and the limit. A failed lookup is skipped with the existing warning. No picked version means the update is left out

- [ ] **Step 1: Add failing tests** to `src/utils/limit_updates_to_target.test.ts`

Add `react: ['5.9.0', '6.0.0', '6.2.4', '6.3.0', '7.0.0', '7.1.0']` to `versionsByPackage`. `update(...)` below stands for an `Update` literal written out like the existing tests do.

```ts
const reactLimit = [{ pattern: 'react', below: [7, 0, 0] as ParsedVersion }]

test('limits an update to the latest version below the limit', async () => {
  // react 5.9.0 => 7.1.0 (major)
  const result = await limitUpdatesToTarget([reactUpdate], undefined, listVersions, reactLimit)

  expect(result).toEqual([{ ...reactUpdate, targetVersion: '6.3.0', versionDiff: 'major' }])
})

test('keeps updates below the limit without listing versions', async () => {
  // react 5.9.0 => 6.3.0 with latest 6.3.0, and zod without a limit
  const listVersionsSpy = vi.fn(listVersions)
  const result = await limitUpdatesToTarget(updates, 'latest', listVersionsSpy, reactLimit)

  expect(result).toEqual(updates)
  expect(listVersionsSpy).not.toHaveBeenCalled()
})

test('keeps updates with an unknown version diff when no limit matches them', async () => {
  // canary 1.0.0-beta.1 => 1.0.0 (unknown), together with the react update
  const result = await limitUpdatesToTarget([canaryUpdate, reactUpdate], undefined, listVersions, reactLimit)

  expect(result.map((update) => update.packageName)).toEqual(['canary', 'react'])
})

test('removes an update when the current version is at or above the limit', async () => {
  // react 7.0.0 => 7.1.0
  const result = await limitUpdatesToTarget([reactOnSeven], undefined, listVersions, reactLimit)

  expect(result).toEqual([])
})

test('removes an update when the latest version cannot be parsed and a limit matches', async () => {
  // react 6.0.0 => 8.0.0-rc.1 (unknown)
  const result = await limitUpdatesToTarget([reactToPreRelease], undefined, listVersions, reactLimit)

  expect(result).toEqual([])
})

test('applies both the target and the limit', async () => {
  // react 6.0.0 => 7.1.0 with -t minor and below 6.3
  const result = await limitUpdatesToTarget(
    [reactOnSix],
    'minor',
    listVersions,
    [{ pattern: 'react', below: [6, 3, 0] }],
  )

  expect(result).toEqual([{ ...reactOnSix, targetVersion: '6.2.4', versionDiff: 'minor' }])
})

test('looks up the versions once for a package limited by both the target and the limit', async () => {
  const listVersionsSpy = vi.fn(listVersions)
  await limitUpdatesToTarget([reactOnSix], 'patch', listVersionsSpy, reactLimit)

  expect(listVersionsSpy).toHaveBeenCalledTimes(1)
})

test('skips a package with a limit when its versions cannot be listed', async () => {
  const failingListVersions = async () => {
    throw new Error('E404')
  }
  const result = await limitUpdatesToTarget([reactUpdate], undefined, failingListVersions, reactLimit)

  expect(result).toEqual([])
})
```

- [ ] **Step 2: Run it and see the new tests fail**

Run: `pnpm vitest run src/utils/limit_updates_to_target.test.ts`
Expected: the new tests FAIL, the existing ones PASS

- [ ] **Step 3: Implement the four rules** in `src/utils/limit_updates_to_target.ts`. The early return at the top only applies when there is neither a `patch`/`minor` target nor any version limits

- [ ] **Step 4: Run the tests**

Run: `pnpm vitest run src/utils/limit_updates_to_target.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/utils/limit_updates_to_target.ts src/utils/limit_updates_to_target.test.ts
git commit -m "feat: keep updates below a version limit"
```

---

### Task 4: Wire up the flag and document it

**Files:**
- Modify: `src/utils/command_line_args_definitions.ts`, `src/types/update_filter.ts`, `src/utils/build_choices.ts`, `src/index.ts`, `README.md`

**Interfaces:**
- Consumes: `parseVersionLimits`, `verifyBelow` from Task 1 and the fourth parameter of `limitUpdatesToTarget` from Task 3

- [ ] **Step 1: Add the option** to `command_line_args_definitions.ts`, after `target`

```ts
{
  name: 'below',
  alias: 'b',
  type: String,
  multiple: true,
  description:
    'Keep a package below a version, as <package>@<version>. "react@7" allows everything lower than 7.0.0, "react@6.3" everything lower than 6.3.0. Supports * as a wildcard in the package name.',
},
```

- [ ] **Step 2: Add `versionLimits?: VersionLimit[]` to `UpdateFilter`** and pass `filter.versionLimits` as the fourth argument to `limitUpdatesToTarget` in `build_choices.ts`

- [ ] **Step 3: Update `src/index.ts`**

- `filter.versionLimits = parseVersionLimits(commandLineArguments.below)`
- Call `verifyBelow(commandLineArguments.below)` right after `verifyTarget(filter.target)`
- Add `logger.debug('Version limits', filter.versionLimits)` next to the other filter debug lines

- [ ] **Step 4: Update `README.md`**

- Features: `- Keep a package below a version, e.g. below a major with a known problem`
- Options table, after `--target`: `` | `--below <package>@<version>` | `-b` | Keep a package below a version (can be used multiple times). `react@7` allows everything lower than 7.0.0, `react@6.3` everything lower than 6.3.0. The package name supports `*` as a wildcard. A package that is already at or above the version is skipped. Combined with `--target`, both limits apply | ``
- Examples:

```bash
# Update react, but stay below version 7
npx patchup -b react@7

# Keep all @lexical/* packages below 0.22
npx patchup -b "@lexical/*@0.22"
```

- `--audit-fix-only` row: add `--below` to the list of ignored options
- Wildcards section: add `--below` to the list of flags that accept `*`, and one sentence: when several `--below` patterns match the same package, the lowest version wins

- [ ] **Step 5: Verify everything**

Run: `pnpm run verify`
Expected: typecheck, lint and all unit tests pass

- [ ] **Step 6: Commit**

```bash
git add src/utils/command_line_args_definitions.ts src/types/update_filter.ts src/utils/build_choices.ts src/index.ts README.md
git commit -m "feat: add --below to keep a package below a version"
```

- [ ] **Step 7: Check the built CLI**

The working tree must be clean for this, since patchup refuses to run otherwise.

Run: `pnpm build && node dist/index.js -b react; echo "exit $?"`
Expected: `Invalid --below: "react". Expected <package>@<version>, e.g. react@7 or react@6.3` and `exit 1`

Run: `node dist/index.js -b; echo "exit $?"`
Expected: `Missing value for --below. Expected <package>@<version>, e.g. react@7` and `exit 1`

Run: `node dist/index.js --help`
Expected: `--below` is listed with its description
