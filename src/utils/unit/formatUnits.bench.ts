import { describe, test } from 'vitest'

import { formatUnits } from './formatUnits.js'

describe('Format Unit', () => {
  test('viem: `formatUnits`', async ({ bench }) => {
    await bench('viem: `formatUnits`', () => {
      formatUnits(40000000000000000000n, 18)
    }).run()
  })
})
