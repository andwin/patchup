import { execa } from 'execa'
import * as fileLogger from './file_logger'
import logger from './logger'

// pnpm audit --fix update exits non-zero when vulnerabilities remain, which the override step takes care of.
// Other errors give the same result, so the output is logged to make it possible to see what happened.
const fixWithUpdate = async () => {
  const { failed, exitCode, stdout, stderr } = await execa(
    'pnpm',
    ['audit', '--fix', 'update'],
    { reject: false },
  )
  if (!failed) return

  const message = `pnpm audit --fix update exited with code ${exitCode}`
  logger.info(`${message}, see patchup.log`)
  await fileLogger.logOutput(message, { stdout, stderr })
}

export default fixWithUpdate
