import { VaultV2Factory } from "generated";
import { VaultRegistry } from "./VaultRegistry";

// Register the VaultV2 contract dynamically when created by the factory
// This tells Envio to start indexing events from this vault address
VaultV2Factory.CreateVaultV2.contractRegister(({ event, context }) => {
  const vaultAddress = event.params.newVaultV2;

  context.addVaultV2(vaultAddress);

  // Add to vault registry for snapshot tracking
  VaultRegistry.add(vaultAddress);

  context.log.info(`Registered VaultV2 contract at ${vaultAddress}`);
});

// Handler for CreateVaultV2 event from the Factory
VaultV2Factory.CreateVaultV2.handler(async ({ event, context }) => {
  const vaultAddress = event.params.newVaultV2;
  const txHash = event.transaction.hash;

  // Create Transaction entity
  context.Transaction.set({
    id: txHash,
    hash: txHash,
    transactionType: "VAULT_CREATION",
    blockNumber: BigInt(event.block.number),
    timestamp: BigInt(event.block.timestamp),
    from: event.transaction.from || "",
    to: event.transaction.to || "",
    gasUsed: event.transaction.gasUsed,
  });

  // Create VaultV2 entity
  context.VaultV2.set({
    id: vaultAddress,
    owner: event.params.owner,
    asset: event.params.asset,
    createdAtBlock: BigInt(event.block.number),
    createdAtTimestamp: BigInt(event.block.timestamp),
  });

  context.log.info(
    `Created VaultV2 entity at ${vaultAddress} for asset ${event.params.asset} in tx ${txHash}`
  );
});
