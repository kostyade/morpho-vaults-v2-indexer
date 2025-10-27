/**
 * Event Handlers Entry Point
 *
 * This file imports all event handlers for the Vault V2 Indexer.
 * Handlers are organized by contract in separate files for better maintainability.
 *
 * Handler files:
 * - VaultV2FactoryHandlers.ts: Handles factory events (CreateVaultV2)
 * - VaultV2Handlers.ts: Handles vault events (Transfer, Deposit, Withdraw)
 * - BlockHandlers.ts: Handles block-based logic (Daily snapshots)
 */

import "./VaultV2FactoryHandlers";
import "./VaultV2Handlers";
import "./BlockHandlers";
