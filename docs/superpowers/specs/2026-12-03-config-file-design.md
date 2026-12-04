# Config file: `patchup.json`

## Intent

The command lines have grown long. The settings that belong to the project rather than to a single run should live in a file that is checked in, so that a local run, a GitHub Action and every developer in the repository use the same settings without repeating them.

## Goals

- Read `below`, `exclude`, `group`, `test` and `pre-update` from a JSON file
- Use `patchup.json` in the directory where `patchup` is run when it exists
- Point out another file with `--config <path>`
- Let arguments add to the lists in the file and replace the commands in the file
- Fail early with a message that names the file when the file is wrong

## Non-goals

- `target`, `workspace`, `package`, `auto`, `combine`, `audit-fix` and `audit-fix-only` in the file. They stay arguments only, for now
- A way to turn the file off or to remove its groups, limits or exclusions for a single run, e.g. `--no-config`
- Searching parent directories for the file
- Other formats than JSON, comments in the file, or a JSON schema
- Several config files, or a file that extends another

## Anti-goals

- A file that silently does less than the user thinks. A misspelled or unsupported key must stop the run, not be ignored

## The file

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

- The keys are the names of the flags
- `below` and `exclude` are lists of strings, written exactly like the values of the flags
- `group` is a list of groups, and each group is a list of package names or patterns. This is the one place where the file differs from the arguments, where a group is a comma separated string
- `test` and `pre-update` are strings
- Every key is optional. An empty object is a valid file

## Finding the file

- Without `--config`, `patchup.json` in the current directory is used when it exists. When it does not exist, `patchup` behaves exactly as it does today
- `--config <path>` uses that file instead. A relative path is relative to the current directory. `patchup.json` is then not read
- A file given with `--config` that does not exist is an error
- `--config` has no short alias (my call: the single letters `-c` and `-C` are too easy to mix up with `--combine`)

## Combining the file and the arguments

| Setting | Result |
|---------|--------|
| `below` | The limits in the file, plus the ones from `--below` |
| `exclude` | The patterns in the file, plus the ones from `--exclude` |
| `group` | The groups in the file, plus the ones from `--group` |
| `test` | `--test` when given, otherwise the file, otherwise the default |
| `pre-update` | `--pre-update` when given, otherwise the file |

- The same `below` pattern in both the file and an argument is allowed, and the lowest limit wins, which is the rule already used when several patterns match one package (my call). An argument can therefore tighten a limit from the file but not loosen it
- The same pattern twice within the file, or twice among the arguments, is still an error
- The groups from the file and the arguments are checked together with the rules `verifyGroups` has today, so a package in a group from an argument may not also be in, or be matched by, a group in the file
- With `--audit-fix-only`, `test` and `pre-update` from the file are used, and `below`, `exclude` and `group` are ignored, like their flags
- `--help` and `--version` work even when the file is wrong (my call)

## Validation

Checked at startup, before anything is installed or updated, with an error message that names the file and exit code 1:

- The file given with `--config` does not exist, or a file cannot be read
- The content is not valid JSON, or is not an object
- A key that is not one of the five, e.g. `target` or `preUpdate`
- A value of the wrong type: `below` or `exclude` that is not a list of strings, `group` that is not a list of lists of strings, `test` or `pre-update` that is not a string
- An empty string as `test` or `pre-update`, or as an entry in a list
- A `below` entry that the flag would reject: wrong format, a version of 0, or a pattern given twice
- A group that the flag would reject: fewer than two names without a wildcard, the same name twice, or a name already matched by a pattern

The messages for values from the file point at the file and the key, not at the flag. The exception is the rules for what a group may contain: they are checked on the groups from the file and the arguments together, and reported as `Invalid group: ...` without a source.

## Approaches

For the format of the file:

1. **Same notation as the arguments.** Every value is the string that follows the flag, so `group` is `["react,react-dom"]`. Values move straight between the command line and the file, and parsing and validation are reused as they are. Comma separated strings look odd in JSON
2. **JSON all the way.** `below` as an object, `{ "react": "7" }`, `groups` as lists in lists and `preUpdate` in camelCase. Reads best as JSON, but gives two notations to document and validate
3. **Same as the arguments, except `group` as lists in lists (picked).** Avoids the comma separated strings, at the cost of one setting that differs from its flag

Picked because it keeps the file close to the command lines it replaces, without strings that have to be split.

For where the values are combined, there is one sensible way: build the settings once in `src/index.ts`, before the `verify*` calls, and let the rest of the program use them as it uses the arguments today. Reading the file further down would spread the knowledge of two sources over several modules.

## How it fits the code

- `src/index.ts` builds `filter`, `customCommands` and `groups` straight from the arguments. That is where the file comes in
- `parseVersionLimits` and `parseVersionLimit` in `src/utils/parse_version_limits.ts` already take the strings the file holds
- `parseGroups` gives `string[][]`, which is the shape `group` has in the file, so the groups from the file are appended without parsing
- `verifyBelow` in `src/utils/verify_below.ts` reports errors as `--below` and looks at `process.argv` to find a flag without a value. The values from the file need the same checks with their own messages, and the check for a repeated pattern has to stay per source
- `verifyGroups` in `src/utils/verify_groups.ts` takes the combined list. Its messages say `Invalid group: ...` without naming the flag or the file, since a group can come from either
- `src/utils/command_line_args_definitions.ts` gets `--config`
- `README.md` gets the option, a section about the file with an example and the rules for combining it with arguments, and a GitHub Actions example if it adds anything

## Left to the builder

- Names and file layout of the reader, the validator and the config type
- How the checks are shared between the flags and the file
- Exact wording of error messages and help text
- What is written to the debug log about the file
