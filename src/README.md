# Vault V2 Event Handlers

This directory contains event handlers for the Vault V2 indexer, organized by contract for better maintainability and clarity.

## Structure

```
src/
├── EventHandlers.ts             # Entry point - imports all handlers
├── VaultV2FactoryHandlers.ts    # Factory contract events
├── VaultV2Handlers.ts           # Vault contract events
├── BlockHandlers.ts             # Block-based handlers (daily snapshots)
├── VaultRegistry.ts             # In-memory vault address registry
├── effects/
│   └── vaultState.ts            # Effect for fetching vault state via RPC
└── utils/
    └── transactionHelpers.ts    # Transaction entity helpers
```

## Handler Files

### VaultV2FactoryHandlers.ts

Handles events from the VaultV2Factory contract:

- **CreateVaultV2**: Creates a new VaultV2 entity when a vault is deployed
  - Stores vault address, owner, asset, and creation metadata
  - Logs vault creation for monitoring

### VaultV2Handlers.ts

Handles events from VaultV2 vault contracts:

- **Transfer**: Tracks share transfers between addresses
  - Creates Account entities for sender and receiver if they don't exist
  - Records transfer event with vault, addresses, amount, and timestamp
- **Deposit**: Records deposit events

  - Stores sender, beneficiary (onBehalf), assets, shares, and timestamp
  - Useful for tracking vault inflows

- **Withdraw**: Records withdrawal events
  - Stores sender, receiver, beneficiary (onBehalf), assets, shares, and timestamp
  - Useful for tracking vault outflows

## Entity Relationships

```
VaultV2
  ├── owner (address)
  ├── asset (address)
  └── creation metadata

Transaction
  ├── hash (unique)
  ├── transactionType (VAULT_CREATION | DEPOSIT | WITHDRAWAL | TRANSFER)
  ├── blockNumber
  ├── timestamp
  ├── from (address)
  ├── to (address)
  └── gasUsed

Account (created from Transfer events)
  └── id (address)

DepositEvent
  ├── vault → VaultV2
  ├── sender → Account
  ├── onBehalf → Account
  └── transaction → Transaction

WithdrawalEvent
  ├── vault → VaultV2
  ├── sender → Account
  ├── receiver → Account
  ├── onBehalf → Account
  └── transaction → Transaction

TransferEvent
  ├── vault → VaultV2
  ├── from → Account
  ├── to → Account
  └── transaction → Transaction
```

## Key Features

### Transaction Type Categorization

All transactions are categorized by type for easy filtering and analysis:

- **VAULT_CREATION** - Factory creates a new vault
- **DEPOSIT** - User deposits assets into a vault
- **WITHDRAWAL** - User withdraws assets from a vault
- **TRANSFER** - Vault shares are transferred between accounts

This allows you to query transactions by type in your GraphQL queries:

```graphql
query GetAllDeposits {
  transactions(where: { transactionType: "DEPOSIT" }) {
    hash
    timestamp
    from
    to
    gasUsed
  }
}
```

### Context Methods Used

- `context.<Entity>.get(id)` - Retrieves entity by ID
- `context.<Entity>.set(data)` - Creates or updates entity
- `context.log.info()` - Logs handler activity for monitoring

### Event Properties Accessed

- `event.params.*` - Event parameters from the contract
- `event.srcAddress` - Contract address that emitted the event
- `event.chainId` - Chain ID of the network
- `event.block.number` - Block number
- `event.block.timestamp` - Block timestamp
- `event.logIndex` - Position of log in the block

### Unique ID Generation

Event entities use the pattern: `${chainId}-${blockNumber}-${logIndex}`

This ensures uniqueness across:

- Multiple chains (multichain indexing)
- Events within the same block
- Events with identical parameters

## Development

After modifying handlers or schema, run:

```bash
pnpm codegen  # Regenerate types from config.yaml and schema.graphql
```

## Best Practices

1. **Preload Optimization**: With `preload_handlers: true` in config.yaml, handlers run twice for efficient batch loading
2. **Logging**: Use `context.log.*` instead of `console.log` for Hosted Service visibility
3. **Entity Checks**: Always check if entities exist before accessing their properties
4. **Immutable IDs**: Never change entity IDs after creation

## References

- [Envio Event Handlers Documentation](https://docs.envio.dev/docs/HyperIndex/event-handlers)
- [Schema Guide](https://docs.envio.dev/docs/HyperIndex/schema-definition)
- [Configuration File](https://docs.envio.dev/docs/HyperIndex/configuration-file)
