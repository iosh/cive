import type {
  RpcEpochTrace,
  RpcLocalizedTrace,
  RpcTrace,
  RpcTraceBlock,
} from '../../types/rpc.js'
import type {
  EpochTrace,
  LocalizedTrace,
  Trace,
  TraceAction,
  TraceBlock,
  TransactionTrace,
} from '../../types/trace.js'
import type { ExactPartial } from '../../types/utils.js'

function formatTraceAction(action: RpcTrace['action']): TraceAction {
  const result = { ...action } as Record<string, unknown>

  if (result.value !== undefined) {
    result.value = BigInt(result.value as string)
  }
  if (result.gas !== undefined) {
    result.gas = BigInt(result.gas as string)
  }
  if (result.gasLeft !== undefined) {
    result.gasLeft = BigInt(result.gasLeft as string)
  }
  if (result.balance !== undefined) {
    result.balance = BigInt(result.balance as string)
  }
  if (result.chainId !== undefined) {
    result.chainId = BigInt(result.chainId as string)
  }
  if (result.nonce !== undefined) {
    result.nonce = BigInt(result.nonce as string)
  }

  return result as TraceAction
}

export function formatTrace(trace: ExactPartial<RpcTrace>): Trace {
  return {
    ...trace,
    action: trace.action ? formatTraceAction(trace.action) : undefined,
  } as Trace
}

export function formatLocalizedTrace(
  trace: ExactPartial<RpcLocalizedTrace>,
): LocalizedTrace {
  return {
    ...formatTrace(trace),
    epochNumber:
      trace.epochNumber !== undefined ? BigInt(trace.epochNumber) : undefined,
    transactionPosition:
      trace.transactionPosition !== undefined
        ? BigInt(trace.transactionPosition)
        : undefined,
  } as LocalizedTrace
}

export function formatTransactionTrace(
  transactionTrace: ExactPartial<RpcTraceBlock['transactionTraces'][number]>,
): TransactionTrace {
  return {
    ...transactionTrace,
    transactionPosition:
      transactionTrace.transactionPosition !== undefined
        ? BigInt(transactionTrace.transactionPosition)
        : undefined,
    traces: transactionTrace.traces
      ? transactionTrace.traces.map(formatTrace)
      : undefined,
  } as TransactionTrace
}

export function formatTraceBlock(
  block: ExactPartial<RpcTraceBlock>,
): TraceBlock {
  return {
    ...block,
    epochNumber:
      block.epochNumber !== undefined ? BigInt(block.epochNumber) : undefined,
    transactionTraces: block.transactionTraces
      ? block.transactionTraces.map(formatTransactionTrace)
      : undefined,
  } as TraceBlock
}

export function formatEpochTrace(
  epochTrace: ExactPartial<RpcEpochTrace>,
): EpochTrace {
  return {
    ...epochTrace,
    cfxTraces: epochTrace.cfxTraces
      ? epochTrace.cfxTraces.map(formatLocalizedTrace)
      : undefined,
  } as EpochTrace
}
