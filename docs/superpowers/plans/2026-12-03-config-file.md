# Config File Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Read `below`, `exclude`, `group`, `test` and `pre-update` from `patchup.json`, or from the file given with `--config`, and combine them with the arguments.

**Architecture:** A pure `parseConfig` turns the file content into a typed `Config` or throws with a description of the problem. `loadConfig` finds and reads the file and turns every failure into an error message that names the file and exit code 1. A pure `mergeSettings` combines the config with the arguments into the structures the program already uses. `src/index.ts` calls them once, after `--help` and `--version` are handled, and the rest of the program is unchanged.

**Tech Stack:** TypeScript, Node >= 24 (`node:fs`, `node:path`), `command-line-args`, vitest, biome.

**Spec:** `docs/superpowers/specs/2026-12-03-config-file-design.md`

## Global Constraints

- Arrow functions only, never `function` declarations. `type`, never `interface`
- Single quotes, no semicolons, two spaces. Blank lines between logical steps and before `return`
- The most important function first in a file, helpers below in the order they are used
- Module level constants in camelCase, kept at module level
- Comments in English
- The valid keys are exactly `below`, `exclude`, `group`, `test` and `pre-update`. Any other key is an error
- Errors caused by the file are written with `console.error`, name the file as the user gave it (`patchup.json` for the default) and end with `process.exit(1)`, like the existing `verify*` functions
- No new dependencies
- Existing error messages for `--below` and `--group` stay word for word
- Commits follow Conventional Commits without scope, in English, without any `Co-Authored-By` or other attribution. Never push
- `pnpm test` (type check, lint and unit tests) passes after every task

## Review Focus

- A file saved with a byte order mark, as some Windows editors do: it is read like any other file
- `group` written the way the flag is, `["react,react-dom"]`: the error shows the expected shape, `[["react", "react-dom"]]`
- `--config` pointing at a directory or an unreadable file: one error line that names the path, not a stack trace
- `--config` as the last argument, without a value: an error about the missing value, not a silent fall back to `patchup.json`
- `--test` or `--pre-update` without a value while the file has one: the command from the file is used

Each of these has a test in the task that owns the code.

---

### Task 1: Parse and validate the content of the file

**Files:**
- Create: `src/types/config.ts`
- Create: `src/utils/parse_config.ts`
- Test: `src/utils/parse_config.test.ts`
- Modify: `src/utils/verify_below.ts`

**Interfaces:**
- Produces: `type Config = { below?: string[]; exclude?: string[]; group?: string[][]; test?: string; 'pre-update'?: string }`, default export of `src/types/config.ts`
- Produces: `parseConfig(content: string): Config`, default export of `src/utils/parse_config.ts`. Throws an `Error` whose message describes the problem without naming the file
- Produces: `describeBelowProblem(values: string[]): string | undefined`, named export of `src/utils/verify_below.ts`

- [ ] **Step 1: Extract `describeBelowProblem` from `verifyBelow`**

Move the loop over the values in `verifyBelow` into `describeBelowProblem`, which returns the first problem without the `Invalid --below: ` prefix, or `undefined`:

- `"react@^7". Expected <package>@<version>, e.g. react@7 or react@6.3`
- `"react@0". No version is below 0.0.0`
- `"react" is given more than once`

`verifyBelow` keeps the missing value check and prints `Invalid --below: ${problem}`, so its messages are unchanged.

- [ ] **Step 2: Run the existing tests**

Run: `pnpm vitest run src/utils/verify_below.test.ts`
Expected: PASS, without changes to the test file

- [ ] **Step 3: Write the failing tests in `src/utils/parse_config.test.ts`**

```ts
test('parse a file with every setting', () => {
  const content = JSON.stringify({
    below: ['react@7', '@lexical/*@0.22'],
    exclude: ['@types/*', 'eslint'],
    group: [
      ['react', 'react-dom'],
      ['vitest', '@vitest/*'],
    ],
    test: 'pnpm test:ci',
    'pre-update': 'pnpm build',
  })

  expect(parseConfig(content)).toEqual(JSON.parse(content))
})

test('accept an empty object', () => {
  expect(parseConfig('{}')).toEqual({})
})

test('accept a file that starts with a byte order mark', () => {
  expect(parseConfig('﻿{"test":"pnpm test:ci"}')).toEqual({
    test: 'pnpm test:ci',
  })
})

test.each(['', '{', '{"test": "a",}', '// comment\n{}'])(
  'reject content that is not JSON: %j',
  (content) => {
    expect(() => parseConfig(content)).toThrow('not valid JSON')
  },
)

test.each(['null', '[]', '"react@7"', '7'])(
  'reject JSON that is not an object: %s',
  (content) => {
    expect(() => parseConfig(content)).toThrow('expected an object')
  },
)

test.each(['target', 'preUpdate', 'groups', 'workspace'])(
  'reject the unknown key %s',
  (key) => {
    expect(() => parseConfig(JSON.stringify({ [key]: 'a' }))).toThrow(
      `unknown key "${key}". Valid keys are "below", "exclude", "group", "test", "pre-update"`,
    )
  },
)

test.each([
  ['below', 'react@7'],
  ['below', [7]],
  ['below', { react: '7' }],
  ['exclude', 'eslint'],
  ['exclude', [['eslint']]],
])('reject %s that is not a list of strings: %j', (key, value) => {
  expect(() => parseConfig(JSON.stringify({ [key]: value }))).toThrow(
    `"${key}" must be a list of strings`,
  )
})

test.each([
  [['react,react-dom']],
  ['react,react-dom'],
  [[['react', 7]]],
  [{ react: ['react-dom'] }],
])('reject group that is not a list of lists of strings: %j', (group) => {
  expect(() => parseConfig(JSON.stringify({ group }))).toThrow(
    '"group" must be a list of groups, where each group is a list of package names, e.g. [["react", "react-dom"]]',
  )
})

test.each([
  ['test', 7],
  ['test', ['pnpm test']],
  ['pre-update', true],
  ['pre-update', null],
])('reject %s that is not a string: %j', (key, value) => {
  expect(() => parseConfig(JSON.stringify({ [key]: value }))).toThrow(
    `"${key}" must be a string`,
  )
})

test.each([
  { test: '' },
  { test: '   ' },
  { 'pre-update': '' },
  { below: ['react@7', ''] },
  { exclude: [' '] },
  { group: [['react', '']] },
])('reject an empty value: %j', (config) => {
  const key = Object.keys(config)[0]

  expect(() => parseConfig(JSON.stringify(config))).toThrow(
    `"${key}" has an empty value`,
  )
})

test.each([
  [['react@^7'], '"below": "react@^7". Expected <package>@<version>'],
  [['react@0'], '"below": "react@0". No version is below 0.0.0'],
  [['react@7', 'react@6'], '"below": "react" is given more than once'],
])('reject the below entries %j', (below, message) => {
  expect(() => parseConfig(JSON.stringify({ below }))).toThrow(message)
})
```

- [ ] **Step 4: Run the tests to verify they fail**

Run: `pnpm vitest run src/utils/parse_config.test.ts`
Expected: FAIL, `parse_config` cannot be resolved

- [ ] **Step 5: Create `src/types/config.ts` and implement `parseConfig(content: string): Config` in `src/utils/parse_config.ts`**

Checks run in the order of the tests: byte order mark stripped, JSON, object, keys, types, empty values, then `describeBelowProblem` on `below` with the problem prefixed by `"below": `. The groups are only checked for shape here. The rules for what a group may contain are checked by `verifyGroups` on the combined list in Task 4.

- [ ] **Step 6: Run the tests to verify they pass**

Run: `pnpm test`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/types/config.ts src/utils/parse_config.ts src/utils/parse_config.test.ts src/utils/verify_below.ts
git commit -m "feat: parse and validate the config file content"
```

---

### Task 2: Find and read the file

**Files:**
- Create: `src/utils/load_config.ts`
- Test: `src/utils/load_config.test.ts`

**Interfaces:**
- Consumes: `parseConfig(content: string): Config` from Task 1
- Produces: `loadConfig(configPath: string | null | undefined, directory?: string): Config`, default export. `directory` defaults to `process.cwd()`. `configPath` is the value of `--config`: `undefined` when the flag is left out, `null` when it has no value
- Produces: `defaultConfigFileName = 'patchup.json'`, named export

- [ ] **Step 1: Write the failing tests in `src/utils/load_config.test.ts`**

Spy on `console.error` and `process.exit` as `src/utils/verify_below.test.ts` does. Each test gets its own directory from `mkdtempSync(join(tmpdir(), 'patchup-'))`, removed in `afterEach`.

```ts
test('return an empty config when there is no patchup.json', () => {
  expect(loadConfig(undefined, directory)).toEqual({})
  expect(processExit).not.toHaveBeenCalled()
})

test('read patchup.json from the directory', () => {
  writeFileSync(join(directory, 'patchup.json'), '{"test":"pnpm test:ci"}')

  expect(loadConfig(undefined, directory)).toEqual({ test: 'pnpm test:ci' })
})

test('read the file given with --config instead of patchup.json', () => {
  writeFileSync(join(directory, 'patchup.json'), '{"test":"default"}')
  mkdirSync(join(directory, 'config'))
  writeFileSync(join(directory, 'config/ci.json'), '{"test":"ci"}')

  expect(loadConfig('config/ci.json', directory)).toEqual({ test: 'ci' })
})

test('read an absolute path given with --config', () => {
  const path = join(directory, 'ci.json')
  writeFileSync(path, '{"test":"ci"}')

  expect(loadConfig(path, '/')).toEqual({ test: 'ci' })
})

test('reject a file given with --config that does not exist', () => {
  expect(() => loadConfig('missing.json', directory)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Config file not found: missing.json',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('reject --config without a value', () => {
  writeFileSync(join(directory, 'patchup.json'), '{}')

  expect(() => loadConfig(null, directory)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Missing value for --config. Expected the path to a JSON file',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('reject a path that is a directory', () => {
  mkdirSync(join(directory, 'config'))

  expect(() => loadConfig('config', directory)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    expect.stringMatching(/^Could not read config file config: /),
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('name the default file when its content is invalid', () => {
  writeFileSync(join(directory, 'patchup.json'), '{"target":"minor"}')

  expect(() => loadConfig(undefined, directory)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid config file patchup.json: unknown key "target". Valid keys are "below", "exclude", "group", "test", "pre-update"',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('name the given file when its content is invalid', () => {
  writeFileSync(join(directory, 'ci.json'), '{')

  expect(() => loadConfig('ci.json', directory)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid config file ci.json: not valid JSON',
  )
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm vitest run src/utils/load_config.test.ts`
Expected: FAIL, `load_config` cannot be resolved

- [ ] **Step 3: Implement `loadConfig` in `src/utils/load_config.ts`**

Synchronous `node:fs`. The path is resolved against `directory`. A missing file is told apart from other read errors by the error code `ENOENT`: for the default file it gives `{}`, for a given file `Config file not found`. Every other read error gives `Could not read config file <path>: <error message>`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/utils/load_config.ts src/utils/load_config.test.ts
git commit -m "feat: find and read the config file"
```

---

### Task 3: Combine the file and the arguments

**Files:**
- Create: `src/types/settings.ts`
- Create: `src/utils/merge_settings.ts`
- Test: `src/utils/merge_settings.test.ts`
- Modify: `src/utils/find_version_limit.test.ts`

**Interfaces:**
- Consumes: `Config` from Task 1, `parseVersionLimits` from `src/utils/parse_version_limits.ts`, `parseGroups` from `src/utils/parse_groups.ts`
- Produces: `type Settings = { versionLimits: VersionLimit[]; excludedPackages: string[]; groups: string[][]; customCommands: CustomCommands }`, default export of `src/types/settings.ts`
- Produces: `mergeSettings(config: Config, commandLineArguments: SettingArguments): Settings`, default export, with `type SettingArguments = { below?: string[]; exclude?: string[]; group?: string[]; test?: string | null; 'pre-update'?: string | null }` as a named export

- [ ] **Step 1: Write the failing tests in `src/utils/merge_settings.test.ts`**

```ts
const config = {
  below: ['react@8'],
  exclude: ['@types/*'],
  group: [['react', 'react-dom']],
  test: 'pnpm test:ci',
  'pre-update': 'pnpm build',
}

test('use the config when there are no arguments', () => {
  expect(mergeSettings(config, {})).toEqual({
    versionLimits: [{ pattern: 'react', below: [8, 0, 0] }],
    excludedPackages: ['@types/*'],
    groups: [['react', 'react-dom']],
    customCommands: { test: 'pnpm test:ci', preUpdate: 'pnpm build' },
  })
})

test('use the arguments when the config is empty', () => {
  expect(
    mergeSettings(
      {},
      {
        below: ['zod@4'],
        exclude: ['eslint'],
        group: ['vitest,@vitest/*'],
        test: 'pnpm test:unit',
        'pre-update': 'pnpm codegen',
      },
    ),
  ).toEqual({
    versionLimits: [{ pattern: 'zod', below: [4, 0, 0] }],
    excludedPackages: ['eslint'],
    groups: [['vitest', '@vitest/*']],
    customCommands: { test: 'pnpm test:unit', preUpdate: 'pnpm codegen' },
  })
})

test('return empty settings when both are empty', () => {
  expect(mergeSettings({}, {})).toEqual({
    versionLimits: [],
    excludedPackages: [],
    groups: [],
    customCommands: { test: undefined, preUpdate: undefined },
  })
})

test('add below, exclude and group from the arguments to the config', () => {
  const settings = mergeSettings(config, {
    below: ['zod@4', 'react@7'],
    exclude: ['eslint'],
    group: ['vitest,@vitest/*'],
  })

  expect(settings.versionLimits).toEqual([
    { pattern: 'react', below: [8, 0, 0] },
    { pattern: 'zod', below: [4, 0, 0] },
    { pattern: 'react', below: [7, 0, 0] },
  ])
  expect(settings.excludedPackages).toEqual(['@types/*', 'eslint'])
  expect(settings.groups).toEqual([
    ['react', 'react-dom'],
    ['vitest', '@vitest/*'],
  ])
})

test('replace test and pre-update from the config with the arguments', () => {
  const settings = mergeSettings(config, {
    test: 'pnpm test:unit',
    'pre-update': 'pnpm codegen',
  })

  expect(settings.customCommands).toEqual({
    test: 'pnpm test:unit',
    preUpdate: 'pnpm codegen',
  })
})

test.each([null, ''])(
  'keep the commands from the config when the flags have the value %j',
  (value) => {
    const settings = mergeSettings(config, { test: value, 'pre-update': value })

    expect(settings.customCommands).toEqual({
      test: 'pnpm test:ci',
      preUpdate: 'pnpm build',
    })
  },
)
```

Add to `src/utils/find_version_limit.test.ts`, to pin that a limit from an argument can tighten one from the file:

```ts
test('pick the lowest limit when the same pattern is given twice', () => {
  const versionLimits = [
    { pattern: 'react', below: [8, 0, 0] },
    { pattern: 'react', below: [7, 0, 0] },
  ] satisfies VersionLimit[]

  expect(findVersionLimit(versionLimits, 'react')).toEqual([7, 0, 0])
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm vitest run src/utils/merge_settings.test.ts src/utils/find_version_limit.test.ts`
Expected: `merge_settings` cannot be resolved. The new `find_version_limit` test passes already

- [ ] **Step 3: Create `src/types/settings.ts` and implement `mergeSettings` in `src/utils/merge_settings.ts`**

The values from the config come first in every list.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/types/settings.ts src/utils/merge_settings.ts src/utils/merge_settings.test.ts src/utils/find_version_limit.test.ts
git commit -m "feat: combine the config file with the arguments"
```

---

### Task 4: Add `--config` and use the settings

**Files:**
- Modify: `src/utils/command_line_args_definitions.ts`
- Modify: `src/index.ts`
- Modify: `README.md`

**Interfaces:**
- Consumes: `loadConfig(configPath, directory?)` from Task 2, `mergeSettings(config, commandLineArguments)` and `Settings` from Task 3

- [ ] **Step 1: Add the option to `src/utils/command_line_args_definitions.ts`**

After `pre-update`: name `config`, type `String`, no alias, no default value. Description: `Path to a config file with below, exclude, group, test and pre-update. Defaults to patchup.json in the current directory, when it exists.`

- [ ] **Step 2: Use the settings in `src/index.ts`**

- Remove the module level `filter`, `customCommands` and `groups`
- In `run`, after the `--help` and `--version` checks and `enableDebug`, and before `verifyGitRepo`: `const config = loadConfig(commandLineArguments.config)`, log it with `logger.debug('Config', config)`, then `const settings = mergeSettings(config, commandLineArguments)`
- `verifyBelow(commandLineArguments.below, process.argv.slice(2))` stays as it is, so a pattern is only rejected as repeated within the arguments
- `verifyGroups(settings.groups)` checks the combined groups
- `updatePackages(packageManager, settings)` builds the filter from `commandLineArguments.workspace`, `commandLineArguments.package`, `commandLineArguments.target`, `settings.versionLimits` and `settings.excludedPackages`, and passes `settings.customCommands` and `settings.groups` to `applyUpdates`
- `auditFix(settings.customCommands)`

- [ ] **Step 3: Verify by hand that the built program reads the file**

```bash
pnpm build
cd "$(mktemp -d)"
echo '{"target":"minor"}' > patchup.json
node /Users/anders.windelhed/src/private/patchup/dist/index.js --help
node /Users/anders.windelhed/src/private/patchup/dist/index.js
echo '{}' > other.json
node /Users/anders.windelhed/src/private/patchup/dist/index.js --config other.json
node /Users/anders.windelhed/src/private/patchup/dist/index.js --config missing.json
```

Expected, in order: the usage guide with `--config` in it; `Invalid config file patchup.json: unknown key "target". ...` and exit code 1; the error from `verifyGitRepo`, since the directory is not a git repository, which shows that the file was accepted; `Config file not found: missing.json` and exit code 1.

- [ ] **Step 4: Update `README.md`**

- Features: `- Keep the settings of a project in a config file`
- Options table, after `--pre-update`: `--config <path>`, no alias, `Path to a config file (default: patchup.json in the current directory, when it exists). See [Config file](#config-file)`
- Examples: `# Use another config file` with `npx patchup --config patchup.ci.json`
- A `### Config file` section before `### Fixing vulnerabilities`, with the example file from the spec and these rules, in the README's own words: the five keys and that no other keys are allowed; `group` is a list of lists while the flag is comma separated; `--below`, `--exclude` and `--group` add to the file; `--test` and `--pre-update` replace the file; the same `below` pattern in the file and an argument is allowed and the lowest version wins; a missing `patchup.json` is fine but a missing `--config` file is an error; the file is not searched for in parent directories; check the file in, since `patchup` needs a clean repository
- Wildcards section: the patterns in `below`, `exclude` and `group` in the file follow the same rules

- [ ] **Step 5: Run everything**

Run: `pnpm test`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/utils/command_line_args_definitions.ts src/index.ts README.md
git commit -m "feat: read settings from a config file"
```
