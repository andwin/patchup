import { expect, test } from 'vitest'
import mapWithConcurrency from './map_with_concurrency'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

test('never runs more than the given number of calls at once', async () => {
  let active = 0
  let maxActive = 0
  const items = Array.from({ length: 20 }, (_, index) => index)

  await mapWithConcurrency(items, 3, async () => {
    active++
    maxActive = Math.max(maxActive, active)
    await delay(1)
    active--
  })

  expect(maxActive).toBe(3)
})

test('returns the results in the same order as the items', async () => {
  const items = [30, 10, 20]

  const result = await mapWithConcurrency(items, 2, async (ms) => {
    await delay(ms)

    return ms * 2
  })

  expect(result).toEqual([60, 20, 40])
})

test('rejects when a call rejects', async () => {
  const result = mapWithConcurrency([1, 2, 3], 2, async (item) => {
    if (item === 2) throw new Error('failed')

    return item
  })

  await expect(result).rejects.toThrow('failed')
})
