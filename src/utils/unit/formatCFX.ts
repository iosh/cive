import { formatUnits } from 'viem/utils'
import { cfxUnits } from '../../constants/unit.js'

export function formatCFX(drip: bigint, unit: 'drip' | 'gDrip' = 'drip') {
  return formatUnits(drip, cfxUnits[unit])
}
