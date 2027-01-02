/**
 * Core Space prepends these bytes to both unsigned and signed RLP payloads.
 * Typed transactions use ASCII "cfx" (0x636678) followed by one type byte.
 */
export const transactionPrefixes = {
  legacy: '0x', // No prefix. The transaction starts with the RLP list.
  eip2930: '0x63667801',
  eip1559: '0x63667802',
} as const
