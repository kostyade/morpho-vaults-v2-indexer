# Vault Snapshots Implementation

This document explains how daily vault snapshots are implemented in the indexer.

## Overview

The indexer creates daily snapshots of each vault's state, capturing:

- **totalAssets**: Total assets managed by the vault
- **sharePrice**: The value of 1 share in assets (via `convertToAssets(1e18)`)
- **blockNumber**: The block when the snapshot was taken
- **timestamp**: The timestamp of that block

## Implementation

### 1. Schema (`schema.graphql`)

```graphql
type VaultSnapshot {
  id: ID! # Format: {vaultAddress}-{blockNumber}
  vault: String! # Vault address
  totalAssets: BigInt! # Total assets in the vault
  sharePrice: BigInt! # Price of 1 share (18 decimals)
  blockNumber: BigInt! # Block number
  timestamp: BigInt! # Block timestamp
}
```

### 2. Block Handler (`src/BlockHandlers.ts`)

Following the [Envio Block Handlers documentation](https://docs.envio.dev/docs/HyperIndex/block-handlers):

```typescript
onBlock(
  {
    name: "DailyVaultSnapshot",
    chain: 1, // Ethereum mainnet
    interval: 7200, // ~1 day (86,400s / 12s per block)
    startBlock: 23390010,
  },
  async ({ block, context }) => {
    // Handler logic...
  }
);
```

**Key Points:**

- Runs every 7,200 blocks (~24 hours on Ethereum)
- Skips preload phase with `context.isPreload` check
- Iterates through all registered vaults
- Creates snapshot for each vault

### 3. Effect for RPC Calls (`src/effects/vaultState.ts`)

Following the [Contract State Access guide](https://docs.envio.dev/docs/HyperIndex/contract-state):

```typescript
export const getVaultState = experimental_createEffect(
  {
    name: "getVaultState",
    input: { vaultAddress: S.string, chainId: S.number },
    output: { totalAssets: S.bigint, sharePrice: S.bigint },
    cache: true, // Cache results to avoid duplicate RPC calls
  },
  async ({ input }) => {
    // Use multicall to batch RPC calls
    const results = await client.multicall({
      contracts: [
        { ...vault, functionName: "totalAssets" },
        { ...vault, functionName: "convertToAssets", args: [1e18] },
      ],
    });
    // Return results...
  }
);
```

**Features:**

- **Multicall**: Batches both calls into one RPC request
- **Caching**: Avoids duplicate calls for the same vault/block
- **Error Handling**: Returns zeros if vault calls fail

### 4. Vault Registry (`src/VaultRegistry.ts`)

Simple in-memory registry to track all vault addresses:

```typescript
export const VaultRegistry = {
  add(address: string),      // Register new vault
  getAll(): string[],        // Get all vaults
  has(address: string),      // Check if vault exists
  count(): number,           // Get vault count
};
```

**Usage:**

- Factory handler calls `VaultRegistry.add()` when vaults are created
- Block handler calls `VaultRegistry.getAll()` to get vaults for snapshots

## Time Interval Calculation

```
Daily Interval = 24 hours × 60 min × 60 sec = 86,400 seconds
Ethereum Block Time ≈ 12 seconds
Blocks Per Day = 86,400 ÷ 12 = 7,200 blocks
```

## Example Queries

### Get latest snapshot for a vault

```graphql
query GetLatestSnapshot($vault: String!) {
  vaultSnapshots(
    where: { vault: $vault }
    orderBy: { blockNumber: "desc" }
    limit: 1
  ) {
    totalAssets
    sharePrice
    blockNumber
    timestamp
  }
}
```

### Get time series for a vault

```graphql
query GetVaultTimeSeries($vault: String!, $days: Int!) {
  vaultSnapshots(
    where: { vault: $vault }
    orderBy: { blockNumber: "desc" }
    limit: $days
  ) {
    totalAssets
    sharePrice
    timestamp
  }
}
```

### Compare all vaults at latest snapshot

```graphql
query CompareVaults {
  vaultSnapshots(
    orderBy: { blockNumber: "desc" }
  ) # Use pagination to get latest for each vault
  {
    vault
    totalAssets
    sharePrice
    timestamp
  }
}
```

## Performance Considerations

1. **Effect API Caching**: Enabled to prevent duplicate RPC calls
2. **Multicall**: Batches multiple contract calls into one RPC request
3. **Preload Optimization**: Handler skips preload phase to run only once
4. **Error Handling**: Gracefully handles vault call failures

## Environment Setup

Make sure to set your RPC endpoint in `.env`:

```bash
RPC_URL_1=https://eth.drpc.org  # or your preferred RPC provider
```

For production, use a paid RPC provider with higher rate limits.

## References

- [Envio Block Handlers](https://docs.envio.dev/docs/HyperIndex/block-handlers)
- [Effect API](https://docs.envio.dev/docs/HyperIndex/effect-api)
- [Contract State Access](https://docs.envio.dev/docs/HyperIndex/contract-state)
- [Preload Optimization](https://docs.envio.dev/docs/HyperIndex/preload-optimization)
