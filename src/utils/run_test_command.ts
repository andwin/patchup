import type PackageManager from '../types/package_manager'
import logger from './logger'
import runCommand from './run_command'
import runTests from './run_tests'

const runTestCommand = async (
  packageManager: PackageManager,
  customTestCommand: string | undefined,
) => {
  if (customTestCommand) {
    logger.info('🧪 Running custom test command')
    await runCommand(customTestCommand)

    return
  }

  logger.info('🧪 Running tests')
  await runTests(packageManager)
}

export default runTestCommand
