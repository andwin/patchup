import commandLineArgs from 'command-line-args'
import commandLineArgsDefinitions from './command_line_args_definitions'

// The parser throws on unknown options and on options given twice, which
// would otherwise end the program with a stack trace
const parseCommandLineArguments = (
  argv: string[] = process.argv.slice(2),
): commandLineArgs.CommandLineOptions => {
  try {
    return commandLineArgs(commandLineArgsDefinitions, { argv })
  } catch (error) {
    console.error(`${(error as Error).message}. Use --help to list the options`)
    process.exit(1)
  }
}

export default parseCommandLineArguments
