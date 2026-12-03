# Patchup

Automatically update npm packages one at a time, running tests after each update and committing successful updates to git.

## Features

- Updates packages individually with automatic test verification
- Rolls back failed updates automatically
- Creates a git commit for each successful update
- Supports npm and pnpm workspaces
- Interactive package selection
- Filter by workspace or package name
- Update to the latest patch or minor instead of the latest version
- Keep a package below a version, e.g. below a major with a known problem
- Exclude packages you do not want to update
- Match workspace and package names with `*` wildcards, e.g. `@lexical/*`
- Update related packages together in a single batch
- Keep the settings of a project in a config file
- Fix vulnerabilities with `pnpm audit --fix` and clean out old overrides

## Usage

```bash
npx patchup [options]
```

### Options

| Option | Alias | Description |
|--------|-------|-------------|
| `--help` | `-h` | Display usage guide |
| `--workspace <name>` | `-w` | Filter by workspace name (can be used multiple times). Supports `*` as a wildcard |
| `--package <name>` | `-p` | Filter by package name (can be used multiple times). Supports `*` as a wildcard |
| `--exclude <name>` | `-x` | Exclude updates by package name (can be used multiple times). Supports `*` as a wildcard. Takes precedence over `--package` |
| `--target <target>` | `-t` | Which version to update to: `patch`, `minor`, or `latest` (default). With `patch`, a package on 3.0.1 is updated to the latest 3.0.x even when 3.1.0 or 4.0.0 exists. With `minor`, it is updated to the latest 3.x.x |
| `--below <package>@<version>` | `-b` | Keep a package below a version (can be used multiple times). `react@7` allows everything lower than 7.0.0, `react@6.3` everything lower than 6.3.0. The package name supports `*` as a wildcard. A package that is already at or above the version is skipped. Combined with `--target`, both limits apply |
| `--test <command>` | | Custom test command (default: `pnpm test`) |
| `--pre-update <command>` | | Custom command to run before updating packages |
| `--config <path>` | | Path to a config file (default: `patchup.json` in the current directory, when it exists). See [Config file](#config-file) |
| `--auto` | `-a` | Automatically apply all updates matching the filters |
| `--combine` | `-c` | Apply all updates together, run the tests once, and commit as a single commit |
| `--group <packages>` | `-g` | Comma separated packages to update together (can be used multiple times). Supports `*` as a wildcard. Ignored when `--combine` is used |
| `--audit-fix` | | After updating packages, remove **all** existing overrides from `pnpm-workspace.yaml` and fix vulnerabilities with `pnpm audit --fix`. See [Fixing vulnerabilities](#fixing-vulnerabilities). pnpm only |
| `--audit-fix-only` | | Like `--audit-fix`, but skip the package updates. `--workspace`, `--package`, `--exclude`, `--target`, `--below`, `--auto`, `--combine` and `--group` are ignored. pnpm only |

### Examples

```bash
# Update all packages interactively
npx patchup

# Only update to the latest patch in a specific workspace
npx patchup -w admin -t patch

# Only update packages in the @repo/* workspaces
npx patchup -w "@repo/*"

# Use a custom test command
npx patchup --test "npm run test:ci"

# Filter for specific packages
npx patchup -p sass -p dayjs

# Skip all @types/* packages and eslint
npx patchup -x "@types/*" -x eslint

# Update react, but stay below version 7
npx patchup -b react@7

# Keep all @lexical/* packages below 0.22
npx patchup -b "@lexical/*@0.22"

# Apply all updates together and run the tests just once
npx patchup -a -c

# Update react and react-dom together in a single commit
npx patchup -g "react,react-dom"

# Update vitest and all @vitest/* packages together in a single commit
npx patchup -g "vitest,@vitest/*"

# Use another config file
npx patchup --config patchup.ci.json

# Update all packages, then fix vulnerabilities
npx patchup -a --audit-fix

# Only fix vulnerabilities
npx patchup --audit-fix-only
```

### Config file

Settings that belong to the project can be kept in a `patchup.json` in the directory where `patchup` is run, so that every developer and CI use the same ones:

```json
{
  "below": ["react@7", "@lexical/*@0.22"],
  "exclude": ["@types/*", "eslint"],
  "group": [
    ["react", "react-dom"],
    ["vitest", "@vitest/*"]
  ],
  "test": "pnpm test:ci",
  "pre-update": "pnpm build"
}
```

The keys are named after their options and every key is optional. No other keys are allowed, so e.g. `target` is still only an option. `below` and `exclude` are written like the values of the options. `group` differs: in the file a group is a list of package names, while `--group` takes them comma separated.

The options are combined with the file:

- `--below`, `--exclude` and `--group` add to what is in the file. Nothing in the file can be removed from the command line
- `--test` and `--pre-update` replace the command in the file
- The same package in `below` in the file and in `--below` is allowed, and the lowest version wins. With `react@8` in the file, `-b react@7` keeps react below 7, while `-b react@9` changes nothing

Use `--config <path>` to read another file instead of `patchup.json`. A file given with `--config` has to exist, while `patchup.json` is simply not used when it is missing. The file is only looked for in the current directory, not in the directories above it.

Check the file in. `patchup` needs a repository without uncommitted changes, and a file that is checked in is what gives everyone the same settings.

### Fixing vulnerabilities

Overrides added by `pnpm audit --fix` pile up over time, since pnpm never removes the ones that are no longer needed. `--audit-fix` starts over instead:

1. **All** existing `overrides` in `pnpm-workspace.yaml` are removed, along with the `minimumReleaseAgeExclude` entries that have a version, e.g. `rollup@4.59.0`. Entries without a version, e.g. `webpack`, are kept
2. `pnpm audit --fix update` updates the lockfile to non-vulnerable versions where possible
3. `pnpm audit --fix override` adds overrides for the vulnerabilities that remain
4. The tests are run, just like for package updates
5. If the tests pass, the changes are committed with the number of vulnerabilities before and after, and the new overrides. If they fail, everything is rolled back

Do not use `--audit-fix` if you have overrides you added by hand, since they are removed too.

`--audit-fix` does not take `--below` into account, so fixing a vulnerability can still raise a package to or above its limit.

### Log file

When an update or fixing vulnerabilities fails, the error and the command output are written to `patchup.log` in the directory where `patchup` is run. The output is also written there when `pnpm audit --fix update` exits with a non-zero code. That happens when vulnerabilities remain, but also on other errors, so `patchup` carries on in both cases. The log from the previous run is removed when a new run starts.

`patchup` adds `patchup.log` to `.git/info/exclude`, unless it is already listed there. It works like `.gitignore`, but is local to your clone and never committed. That way the log survives rollbacks, is not committed with the updates and does not make the repository count as changed. The entry stays after `patchup` has finished.

In CI the log is lost with the runner, so save it as an artifact to be able to read it:

```yaml
- uses: actions/upload-artifact@v4
  if: always()
  with:
    name: patchup-log
    path: patchup.log
    if-no-files-found: ignore
```

### Wildcards

`--workspace`, `--package`, `--exclude`, `--group` and the package name in `--below` accept `*` as a wildcard matching any characters, including `/`. Quote the pattern so your shell does not expand it against the file system. The patterns in `below`, `exclude` and `group` in the [config file](#config-file) follow the same rules.

A package name in one group may not be matched by a pattern in another group, e.g. `-g "react*" -g "react-dom,scheduler"` is rejected. Two patterns that match the same package cannot be detected up front. In that case the first group wins.

When several `--below` patterns match the same package, the lowest version wins, e.g. `-b "@lexical/*@0.22" -b "@lexical/react@0.20"` keeps `@lexical/react` below 0.20.

Workspace names differ between package managers. With npm the name is the directory path, e.g. `packages/utils`, so `packages/*` works. With pnpm the name comes from `package.json`, e.g. `@repo/utils`, so use `@repo/*` instead.

## Development

```bash
# Type check, lint and run the tests
pnpm test

# Lint, and fix what can be fixed automatically
pnpm lint
pnpm lint:fix
```

Husky runs lint-staged on the staged files before each commit, and `pnpm run verify` before each push.

```bash
# Bump version
pnpm version <patch|minor|major>

# Publish
pnpm test
pnpm build
pnpm publish

# Install globally from local checkout
pnpm add -g .
pnpm remove -g patchup
pnpm list -g
```
