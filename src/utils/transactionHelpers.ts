/**
 * Transaction types enum matching schema.graphql
 */
export type TransactionType =
  | "VAULT_CREATION"
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "TRANSFER";

/**
 * Helper function to create a Transaction entity from event data
 *
 * @param event - The blockchain event
 * @param context - The handler context
 * @param type - The type of transaction
 * @returns Transaction hash
 *
 * Note: After schema changes, run `pnpm codegen` to regenerate types
 */
export function createTransactionEntity(
  event: any,
  context: any,
  type: TransactionType
) {
  const txHash = event.transaction.hash;

  context.Transaction.set({
    id: txHash,
    hash: txHash,
    transactionType: type,
    blockNumber: BigInt(event.block.number),
    timestamp: BigInt(event.block.timestamp),
    from: event.transaction.from ?? "",
    to: event.transaction.to ?? "",
    gasUsed: event.transaction.gasUsed,
  });

  return txHash;
}
