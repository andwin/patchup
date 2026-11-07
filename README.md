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
- Exclude packages you do not want to update
- Match workspace and package names with `*` wildcards, e.g. `@lexical/*`
- Update related packages together in a single batch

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
| `--test <command>` | | Custom test command (default: `pnpm test`) |
| `--pre-update <command>` | | Custom command to run before updating packages |
| `--auto` | `-a` | Automatically apply all updates matching the filters |
| `--combine` | `-c` | Apply all updates together, run the tests once, and commit as a single commit |
| `--group <packages>` | `-g` | Comma separated packages to update together (can be used multiple times). Supports `*` as a wildcard. Ignored when `--combine` is used |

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

# Apply all updates together and run the tests just once
npx patchup -a -c

# Update react and react-dom together in a single commit
npx patchup -g "react,react-dom"

# Update vitest and all @vitest/* packages together in a single commit
npx patchup -g "vitest,@vitest/*"
```

### Wildcards

`--workspace`, `--package`, `--exclude` and `--group` accept `*` as a wildcard matching any characters, including `/`. Quote the pattern so your shell does not expand it against the file system.

A package name in one group may not be matched by a pattern in another group, e.g. `-g "react*" -g "react-dom,scheduler"` is rejected. Two patterns that match the same package cannot be detected up front. In that case the first group wins.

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
