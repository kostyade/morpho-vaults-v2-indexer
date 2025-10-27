/**
 * Vault Registry
 *
 * Simple in-memory registry to track all vault addresses
 * This is used by the block handler to create snapshots for all vaults
 */

const vaultAddresses = new Set<string>();

export const VaultRegistry = {
  /**
   * Register a new vault address
   */
  add(address: string) {
    vaultAddresses.add(address.toLowerCase());
  },

  /**
   * Get all registered vault addresses
   */
  getAll(): string[] {
    return Array.from(vaultAddresses);
  },

  /**
   * Check if a vault is registered
   */
  has(address: string): boolean {
    return vaultAddresses.has(address.toLowerCase());
  },

  /**
   * Get the count of registered vaults
   */
  count(): number {
    return vaultAddresses.size;
  },
};
