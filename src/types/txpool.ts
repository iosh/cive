export type TxPoolStatus<TQuantity = bigint> = {
  deferred: TQuantity
  ready: TQuantity
  received: TQuantity
  unexecuted: TQuantity
}
