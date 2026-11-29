import { test } from 'vitest'
import { mainNetworkId } from '../../constants/networkId.js'
import { hexAddressToBase32 } from './hexAddressToBase32.js'

test('hexAddressToBase32', async ({ bench }) => {
  await bench('hexAddressToBase32', () => {
    const hexAddress = '1a2f80341409639ea6a35bbcab8299066109aa55'
    hexAddressToBase32({
      hexAddress: `0x${hexAddress}`,
      networkId: mainNetworkId,
    })
  }).run()
})
