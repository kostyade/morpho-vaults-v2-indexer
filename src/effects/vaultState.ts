import { experimental_createEffect, S } from "envio";
import { createPublicClient, http, parseAbi } from "viem";
import { mainnet } from "viem/chains";

// Create a public client for RPC calls
const client = createPublicClient({
  chain: mainnet,
  transport: http(process.env.RPC_URL_1 || "https://eth.drpc.org"),
});

// Vault ABI for the functions we need
const vaultAbi = parseAbi([
  "function totalAssets() external view returns (uint256)",
  "function convertToAssets(uint256 shares) external view returns (uint256)",
]);

/**
 * Schema for vault state data
 */
const vaultStateSchema = {
  totalAssets: S.bigint,
  sharePrice: S.bigint, // Price of 1 share in assets
};

type VaultState = S.Infer<typeof vaultStateSchema>;

/**
 * Effect to fetch vault state from the blockchain
 * Gets totalAssets and the price of 1 share (convertToAssets(1e18))
 */
export const getVaultState = experimental_createEffect(
  {
    name: "getVaultState",
    input: {
      vaultAddress: S.string,
      chainId: S.number,
    },
    output: vaultStateSchema,
    // Enable caching to avoid duplicate calls
    cache: true,
  },
  async ({ input }) => {
    const { vaultAddress } = input;

    try {
      // Batch both calls using multicall for efficiency
      const results = await client.multicall({
        allowFailure: false,
        contracts: [
          {
            address: vaultAddress as `0x${string}`,
            abi: vaultAbi,
            functionName: "totalAssets",
          },
          {
            address: vaultAddress as `0x${string}`,
            abi: vaultAbi,
            functionName: "convertToAssets",
            args: [BigInt(1e18)], // 1 share (18 decimals)
          },
        ],
      });
      console.log("results", results);
      const [totalAssets, sharePrice] = results;

      return {
        totalAssets,
        sharePrice,
      };
    } catch (error) {
      // If the vault doesn't implement these functions or call fails,
      // return zeros
      console.error(`Failed to fetch vault state for ${vaultAddress}:`, error);
      return {
        totalAssets: 0n,
        sharePrice: 0n,
      };
    }
  }
);
