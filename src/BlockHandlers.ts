import { onBlock } from "generated";
import { getVaultState } from "./effects/vaultState";
import { VaultRegistry } from "./VaultRegistry";
import { createPublicClient, http } from "viem";
import { mainnet } from "viem/chains";

// Create a public client for block queries
const client = createPublicClient({
  chain: mainnet,
  transport: http(process.env.RPC_URL_1 || "https://eth.drpc.org"),
});

/**
 * Daily Vault Snapshot Handler
 *
 * Runs once per day to capture vault state (totalAssets and sharePrice)
 * for all vaults in the system.
 *
 * According to the Envio Block Handlers documentation:
 * https://docs.envio.dev/docs/HyperIndex/block-handlers
 *
 * Time calculation:
 * - 24 hours = 86,400 seconds
 * - Ethereum block time ≈ 12 seconds
 * - Blocks per day = 86,400 / 12 = 7,200 blocks
 */

const SECONDS_PER_DAY = 24 * 60 * 60; // 86,400 seconds
const ETHEREUM_BLOCK_TIME = 12; // seconds per block
const BLOCKS_PER_DAY = SECONDS_PER_DAY / ETHEREUM_BLOCK_TIME; // 7,200 blocks

onBlock(
  {
    name: "DailyVaultSnapshot",
    chain: 1, // Ethereum mainnet
    interval: BLOCKS_PER_DAY, // Run once per day (~7,200 blocks)
    startBlock: 23390011, // Same as config.yaml start block
  },
  async ({ block, context }) => {
    // Skip preload phase for this handler
    // As per documentation, block handlers run twice with preload optimization
    if (context.isPreload) {
      return;
    }

    context.log.info(`Creating daily vault snapshots at block ${block.number}`);

    // Get all registered vaults
    const vaultAddresses = VaultRegistry.getAll();

    if (vaultAddresses.length === 0) {
      context.log.info("No vaults registered yet, skipping snapshot");
      return;
    }

    context.log.info(
      `Processing ${vaultAddresses.length} vaults for daily snapshot`
    );

    // Fetch block data to get timestamp
    const blockData = await client.getBlock({
      blockNumber: BigInt(block.number),
    });
    const timestamp = blockData.timestamp;

    // Create snapshots for each vault
    for (const vaultAddress of vaultAddresses) {
      try {
        // Fetch vault state using the effect
        // This uses the Effect API as documented in:
        // https://docs.envio.dev/docs/HyperIndex/contract-state
        const vaultState = await context.effect(getVaultState, {
          vaultAddress,
          chainId: block.chainId,
        });

        // Create snapshot entity
        // ID format: {vaultAddress}-{blockNumber}
        const snapshotId = `${vaultAddress}-${block.number}`;

        context.VaultSnapshot.set({
          id: snapshotId,
          vault: vaultAddress,
          totalAssets: vaultState.totalAssets,
          sharePrice: vaultState.sharePrice,
          blockNumber: BigInt(block.number),
          timestamp,
        });

        context.log.info(
          `Created snapshot for vault ${vaultAddress}: totalAssets=${vaultState.totalAssets}, sharePrice=${vaultState.sharePrice}`
        );
      } catch (error) {
        context.log.error(
          `Failed to create snapshot for vault ${vaultAddress}: ${error}`
        );
      }
    }

    context.log.info(
      `Completed daily vault snapshots for ${vaultAddresses.length} vaults`
    );
  }
);
