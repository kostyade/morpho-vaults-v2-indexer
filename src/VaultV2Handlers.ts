import { VaultV2 } from "generated";

// Handler for Transfer event
VaultV2.Transfer.handler(async ({ event, context }) => {
  const fromAddress = event.params.from;
  const toAddress = event.params.to;
  const txHash = event.transaction.hash;

  // Create Transaction entity
  context.Transaction.set({
    id: txHash,
    hash: txHash,
    transactionType: "TRANSFER",
    blockNumber: BigInt(event.block.number),
    timestamp: BigInt(event.block.timestamp),
    from: event.transaction.from ?? "",
    to: event.transaction.to ?? "",
    gasUsed: event.transaction.gasUsed ?? undefined,
  });

  // Create or update Account entities
  const existingFromAccount = await context.Account.get(fromAddress);
  if (!existingFromAccount) {
    context.Account.set({
      id: fromAddress,
    });
  }

  const existingToAccount = await context.Account.get(toAddress);
  if (!existingToAccount) {
    context.Account.set({
      id: toAddress,
    });
  }

  // Create TransferEvent entity
  context.TransferEvent.set({
    id: `${event.chainId}-${event.block.number}-${event.logIndex}`,
    vault: event.srcAddress,
    from: fromAddress,
    to: toAddress,
    shares: event.params.shares,
    timestamp: BigInt(event.block.timestamp),
    transaction_id: txHash,
  });

  context.log.info(
    `Transfer of ${event.params.shares} shares from ${fromAddress} to ${toAddress} in tx ${txHash}`
  );
});

// Handler for Deposit event
VaultV2.Deposit.handler(async ({ event, context }) => {
  const txHash = event.transaction.hash;

  // Create Transaction entity
  context.Transaction.set({
    id: txHash,
    hash: txHash,
    transactionType: "DEPOSIT",
    blockNumber: BigInt(event.block.number),
    timestamp: BigInt(event.block.timestamp),
    from: event.transaction.from ?? "",
    to: event.transaction.to ?? "",
    gasUsed: event.transaction.gasUsed,
  });

  // Create DepositEvent entity
  context.DepositEvent.set({
    id: `${event.chainId}-${event.block.number}-${event.logIndex}`,
    vault: event.srcAddress,
    sender: event.params.sender,
    onBehalf: event.params.onBehalf,
    assets: event.params.assets,
    shares: event.params.shares,
    timestamp: BigInt(event.block.timestamp),
    transaction_id: txHash,
  });

  context.log.info(
    `Deposit of ${event.params.assets} assets for ${event.params.shares} shares by ${event.params.sender} in tx ${txHash}`
  );
});

// Handler for Withdraw event
VaultV2.Withdraw.handler(async ({ event, context }) => {
  const txHash = event.transaction.hash;

  // Create Transaction entity
  context.Transaction.set({
    id: txHash,
    hash: txHash,
    transactionType: "WITHDRAWAL",
    blockNumber: BigInt(event.block.number),
    timestamp: BigInt(event.block.timestamp),
    from: event.transaction.from ?? "",
    to: event.transaction.to ?? "",
    gasUsed: event.transaction.gasUsed,
  });

  // Create WithdrawalEvent entity
  context.WithdrawalEvent.set({
    id: `${event.chainId}-${event.block.number}-${event.logIndex}`,
    vault: event.srcAddress,
    sender: event.params.sender,
    receiver: event.params.receiver,
    onBehalf: event.params.onBehalf,
    assets: event.params.assets,
    shares: event.params.shares,
    timestamp: BigInt(event.block.timestamp),
    transaction_id: txHash,
  });

  context.log.info(
    `Withdraw of ${event.params.assets} assets for ${event.params.shares} shares to ${event.params.receiver} in tx ${txHash}`
  );
});
