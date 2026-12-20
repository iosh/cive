import { formatUnits } from 'viem/utils'
import { gDripUnits } from '../../constants/unit.js'

export function formatGDrip(drip: bigint, unit: 'drip' = 'drip') {
  return formatUnits(drip, gDripUnits[unit])
}
