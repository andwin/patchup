# `--below`: a version limit per package

## Intent

When a known problem is introduced in a certain version of a package, e.g. version 7, it should be possible to keep updating that package to everything below the problem version, while all other packages are updated as usual.

`--target minor` does not solve this: it applies to every package and also stops 5 → 6.

## Goals

- Keep one or more packages below a version given on the command line
- Still pick up every update below the limit, including major updates
- Let the user type the version where the problem was introduced, straight from a bug report or changelog
- Parse the flag into a structure that a future config file can produce too

## Non-goals

- Reading limits from a config file (planned as a separate change)
- Semver ranges such as `<7` or `>=6 <6.3`
- Rejecting single versions while allowing later ones
- Downgrading a package that is already at or above its limit

## Usage

```bash
# Anything lower than 7.0.0
npx patchup --below react@7

# Anything lower than 6.3.0
npx patchup --below react@6.3

# Anything lower than 6.3.2
npx patchup --below react@6.3.2

# Several packages, scoped names and wildcards
npx patchup -b react@7 -b "@lexical/*@0.22" -b "@scope/name@3"
```

- Name: `--below`, alias `-b`, can be used multiple times
- Value: `<package>@<version>`, split on the last `@` so scoped names work
- `<package>` supports `*` as a wildcard, like `--package`
- `<version>` is `major`, `major.minor` or `major.minor.patch`, digits only. Left out parts count as 0, so `7` is `7.0.0` and `6.3` is `6.3.0`
- The limit is exclusive: the given version itself is not allowed

## Behavior

- An update whose latest version is below the limit is left untouched, without looking up the version list
- Otherwise the version list is looked up and the highest version is picked that is newer than the current one, below the limit, not above `latest` and not a pre-release. Apart from the limit, these are the rules `--target` uses today
- If there is no such version, the package is left out of the list of updates. This includes a package that is already at or above its limit
- Combined with `--target patch` or `--target minor`, a version has to satisfy both limits
- If several `--below` patterns match the same package, the lowest limit wins
- If the version list cannot be looked up, the package is skipped with a warning, as today
- A pre-release is compared to the limit by its numbers, so `7.0.0-rc.1` is not below `7`. A pre-release update that is below the limit is left untouched. A package on a pre-release whose latest version is not below the limit is left out, since a version can only be picked between two plain versions
- The limit only affects which version is chosen. `--package`, `--exclude`, `--group`, `--combine` and `--auto` work as before
- Ignored with `--audit-fix-only`, like the other package filters. `--audit-fix` is not affected by the limit

## Validation

Checked at startup, next to `verifyTarget` and `verifyGroups`, with an error message and exit code 1:

- Missing `@<version>`, or an empty package name
- A version that is not one to three dot separated numbers, e.g. `react@^7`, `react@7.x` or `react@latest`
- The exact same package name or pattern given twice
- The flag without a value, also when another `--below` has one
- A package part with a comma, a space or a second `@`, e.g. `react@7,react-dom@7`
- A version of 0, e.g. `react@0`, since no version is below it

## Approaches

1. **Exclusive limit, `--below react@7` (picked).** The user states the version where the problem was introduced. No prefix interpretation: `react@7` is simply lower than 7.0.0. Needs no shell quoting
2. **Highest allowed version as a prefix, `--max-version react@6`.** Reads like `npm install react@6`, but the user has to work out the version before the problem, and `react@6` meaning "latest 6.x.x" is less obvious
3. **Semver range, `"react@<7"`.** What Renovate and Dependabot use. Most flexible, but needs quoting in the shell and a new dependency or a range parser of our own
4. **Target per package, `-t react=minor`.** Least work, but cannot express "up to 6" from 5, or a limit in the middle of a major
5. **Reject versions, `--reject-version react@7`.** Lets 8 through when it is released, which is not what is wanted here

## How it fits the code

- `src/utils/limit_updates_to_target.ts` already looks up version lists and `src/utils/pick_target_version.ts` picks the highest allowed version. The limit is applied in the same step, so a package limited by both `--target` and `--below` is looked up once
- The parsed limits travel with the other filters in `UpdateFilter`
- `README.md` gets the option, an example, and a mention of the flag in the wildcards section and the `--audit-fix-only` row

## Left to the builder

- Names and file layout of the parser, the validator and the limit type
- Whether the limiting step is renamed now that it does more than `--target`
- Exact wording of error messages and help text
