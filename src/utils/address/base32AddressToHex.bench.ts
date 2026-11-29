import { test } from 'vitest'
import { base32AddressToHex } from './base32AddressToHex.js'

test('base32AddressToHex', async ({ bench }) => {
  await bench('base32AddressToHex', () => {
    const base32Address = 'net7876:aamue88kha4th1am7t3uvt94kr18t02xhac258u0wc'
    base32AddressToHex({
      address: base32Address,
    })
  }).run()
})
