import type CommandError from '../types/command_error'
import type CustomCommands from '../types/custom_commands'
import type PackageManager from '../types/package_manager'
import type Update from '../types/update'
import applyUpdate from './apply_update'
import buildBatches from './build_batches'
import commitUpdates from './commit_updates'
import describeUpdate from './describe_update'
import * as fileLogger from './file_logger'
import logger from './logger'
import rollbackUpdate from './rollback_update'
import runCommand from './run_command'
import runTestCommand from './run_test_command'

const applyUpdates = async (
  packageManager: PackageManager,
  updates: Update[],
  customCommands: CustomCommands,
  combine: boolean,
  groups: string[][],
): Promise<void> => {
  const batches = buildBatches(updates, combine, groups)

  for (const batch of batches) {
    await applyBatch(packageManager, batch, customCommands)
  }
}

const applyBatch = async (
  packageManager: PackageManager,
  batch: Update[],
  customCommands: CustomCommands,
): Promise<void> => {
  const plural = batch.length > 1

  logger.info('') // Space between batches

  try {
    if (customCommands.preUpdate) {
      logger.info('Running custom pre-update command')
      await runCommand(customCommands.preUpdate)
    }

    for (const update of batch) {
      logger.info('📦 Updating package', describeUpdate(update))
      await applyUpdate(packageManager, update)
    }

    await runTestCommand(packageManager, customCommands.test)

    await commitUpdates(batch)
  } catch (e) {
    const error = e as CommandError
    logger.error(`❌ ${error.message}`)

    await fileLogger.log(batch, error)

    logger.info(plural ? 'Rolling back updates' : 'Rolling back update')
    await rollbackUpdate(packageManager)

    return
  }

  logger.info(
    plural
      ? '✅ All updates applied successfully'
      : '✅ Update applied successfully',
  )
}

export default applyUpdates
