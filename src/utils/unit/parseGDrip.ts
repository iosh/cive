import { parseUnits } from 'viem/utils'
import { gDripUnits } from '../../constants/unit.js'

export function parseGDrip(cfx: string, unit: 'drip' = 'drip') {
  return parseUnits(cfx, gDripUnits[unit])
}
