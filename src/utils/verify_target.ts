import type Target from '../types/target'
import { targets } from '../types/target'

const validTargetsString = targets.map((target) => `"${target}"`).join(', ')

export const verifyTarget = (target: string | null | undefined) => {
  // Only a left out --target means latest, an empty value is most likely a mistake
  if (target === undefined) return

  if (!target) {
    console.error(
      `Missing value for --target. Valid values are ${validTargetsString}`,
    )
    process.exit(1)
  }

  if (!isTarget(target)) {
    console.error(
      `Invalid --target: "${target}". Valid values are ${validTargetsString}`,
    )
    process.exit(1)
  }
}

const isTarget = (value: string): value is Target =>
  (targets as readonly string[]).includes(value)
