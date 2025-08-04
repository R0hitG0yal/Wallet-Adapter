"use client";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { mplTokenMetadata } from "@metaplex-foundation/mpl-token-metadata";
import { RPC_ENDPOINT } from "../utils";
import { fetchDigitalAssetWithAssociatedToken } from "@metaplex-foundation/mpl-token-metadata";
import { publicKey } from "@metaplex-foundation/umi";
import { PublicKey } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useEffect, useState } from "react";

// Token Metadata Program ID
const TOKEN_METADATA_PROGRAM_ID = new PublicKey(
  "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s"
);

// Initialize Metaplex Umi Library
const umi = createUmi(RPC_ENDPOINT).use(mplTokenMetadata());

export default function ShowMetadata() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const [metadata, setMetadata] = useState<Record<string, unknown> | null>(
    null
  );
  const [searchType, setSearchType] = useState<string>("mint");
  const [searchValue, setSearchValue] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  // Search by mint address
  async function searchByMint(mintAddress: string) {
    try {
      const mintPublicKey = new PublicKey(mintAddress);
      const [metadataAccount] = await PublicKey.findProgramAddress(
        [
          Buffer.from("metadata"),
          TOKEN_METADATA_PROGRAM_ID.toBuffer(),
          mintPublicKey.toBuffer(),
        ],
        TOKEN_METADATA_PROGRAM_ID
      );

      // Try to get metadata from Jupiter API first
      try {
        const response = await fetch("https://token.jup.ag/all");
        if (response.ok) {
          const tokenList = await response.json();
          let tokens = [];
          if (tokenList.tokens && Array.isArray(tokenList.tokens)) {
            tokens = tokenList.tokens;
          } else if (Array.isArray(tokenList)) {
            tokens = tokenList;
          }

          const token = tokens.find(
            (t: { address: string }) => t.address === mintAddress
          );
          if (token) {
            return {
              searchType: "Mint Address",
              mint: mintAddress,
              metadataAccount: metadataAccount.toBase58(),
              tokenInfo: {
                name: token.name,
                symbol: token.symbol,
                logoURI: token.logoURI,
                decimals: token.decimals,
                address: token.address,
              },
              message: "Token found in Jupiter list",
            };
          }
        }
      } catch (error) {
        console.log("Jupiter API lookup failed, using basic metadata");
      }

      // Try to get the actual metadata from the blockchain
      let metadataContent = null;
      let tokenSupply = null;

      try {
        const accountInfo = await connection.getAccountInfo(metadataAccount);
        if (accountInfo) {
          metadataContent = {
            accountExists: true,
            accountSize: accountInfo.data.length,
            owner: accountInfo.owner.toBase58(),
            lamports: accountInfo.lamports,
          };
        }
      } catch (error) {
        console.log("Could not fetch metadata account info");
      }

      // Try to get token supply info
      try {
        const mintInfo = await connection.getTokenSupply(mintPublicKey);
        if (mintInfo.value) {
          tokenSupply = {
            amount: mintInfo.value.amount,
            decimals: mintInfo.value.decimals,
            uiAmount: mintInfo.value.uiAmount,
            uiAmountString: mintInfo.value.uiAmountString,
          };
        }
      } catch (error) {
        console.log("Could not fetch token supply info");
      }

      // Fallback to basic metadata account info
      return {
        searchType: "Mint Address",
        mint: mintAddress,
        metadataAccount: metadataAccount.toBase58(),
        message: "Custom token found (not in Jupiter list)",
        note: "This appears to be a custom token you created",
        metadataInfo: metadataContent,
        tokenSupply: tokenSupply,
        suggestions: [
          "This token exists on the blockchain",
          "It has a metadata account but may not have metadata content",
          "You can view it in Solana Explorer",
          "Try searching by wallet address to see if you own any",
        ],
        explorerLinks: {
          mint: `https://explorer.solana.com/address/${mintAddress}?cluster=devnet`,
          metadata: `https://explorer.solana.com/address/${metadataAccount.toBase58()}?cluster=devnet`,
        },
      };
    } catch (error) {
      throw new Error("Invalid mint address or metadata not found");
    }
  }

  // Search by token symbol (using Jupiter API)
  async function searchBySymbol(symbol: string) {
    try {
      console.log("Searching for symbol:", symbol);
      const response = await fetch("https://token.jup.ag/all");

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const tokenList = await response.json();
      console.log("Raw API response:", tokenList);
      console.log("Response keys:", Object.keys(tokenList));

      // Handle different possible response formats
      let tokens = [];
      if (tokenList.tokens && Array.isArray(tokenList.tokens)) {
        tokens = tokenList.tokens;
      } else if (Array.isArray(tokenList)) {
        tokens = tokenList;
      } else {
        console.error("Unexpected API response format:", tokenList);
        throw new Error("Unexpected API response format");
      }

      console.log("Processing tokens:", tokens.length);

      const filteredTokens = tokens.filter(
        (token: { symbol: string }) =>
          token.symbol &&
          token.symbol.toLowerCase().includes(symbol.toLowerCase())
      );

      console.log("Found tokens for symbol:", filteredTokens.length);

      return {
        searchType: "Symbol",
        symbol: symbol,
        results: filteredTokens,
        count: filteredTokens.length,
      };
    } catch (error) {
      console.error("Error in searchBySymbol:", error);
      throw new Error(
        `Failed to fetch token list: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  // Search by token name (using Jupiter API)
  async function searchByName(name: string) {
    try {
      console.log("Searching for name:", name);
      const response = await fetch("https://token.jup.ag/all");

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const tokenList = await response.json();
      console.log("Raw API response:", tokenList);
      console.log("Response keys:", Object.keys(tokenList));

      // Handle different possible response formats
      let tokens = [];
      if (tokenList.tokens && Array.isArray(tokenList.tokens)) {
        tokens = tokenList.tokens;
      } else if (Array.isArray(tokenList)) {
        tokens = tokenList;
      } else {
        console.error("Unexpected API response format:", tokenList);
        throw new Error("Unexpected API response format");
      }

      console.log("Processing tokens:", tokens.length);

      const filteredTokens = tokens.filter(
        (token: { name: string }) =>
          token.name && token.name.toLowerCase().includes(name.toLowerCase())
      );

      console.log("Found tokens for name:", filteredTokens.length);

      return {
        searchType: "Name",
        name: name,
        results: filteredTokens,
        count: filteredTokens.length,
      };
    } catch (error) {
      console.error("Error in searchByName:", error);
      throw new Error(
        `Failed to fetch token list: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  // Search by wallet address (tokens owned by this wallet)
  async function searchByWallet(walletAddress: string) {
    try {
      const walletPublicKey = new PublicKey(walletAddress);
      const tokenAccounts = await connection.getParsedTokenAccountsByOwner(
        walletPublicKey,
        {
          programId: new PublicKey(
            "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
          ),
        }
      );

      // Get Jupiter token list for additional info
      let jupiterTokens: Record<string, unknown>[] = [];
      try {
        const response = await fetch("https://token.jup.ag/all");
        if (response.ok) {
          const tokenList = await response.json();
          if (tokenList.tokens && Array.isArray(tokenList.tokens)) {
            jupiterTokens = tokenList.tokens;
          } else if (Array.isArray(tokenList)) {
            jupiterTokens = tokenList;
          }
        }
      } catch (error) {
        console.log("Failed to fetch Jupiter tokens for wallet search");
      }

      // Enhance token accounts with Jupiter data
      const enhancedTokenAccounts = tokenAccounts.value.map(
        (account: Record<string, unknown>) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const accountData = account.account as any;
          const tokenInfo = accountData?.data?.parsed?.info;
          const jupiterToken = jupiterTokens.find(
            (t: Record<string, unknown>) => t.address === tokenInfo?.mint
          );

          return {
            ...account,
            jupiterInfo: jupiterToken
              ? {
                  name: jupiterToken.name,
                  symbol: jupiterToken.symbol,
                  logoURI: jupiterToken.logoURI,
                  decimals: jupiterToken.decimals,
                }
              : null,
          };
        }
      );

      return {
        searchType: "Wallet Address",
        wallet: walletAddress,
        tokenAccounts: enhancedTokenAccounts,
        count: enhancedTokenAccounts.length,
      };
    } catch (error) {
      throw new Error("Invalid wallet address or no tokens found");
    }
  }

  const handleSearch = async () => {
    if (!searchValue.trim()) return;

    setLoading(true);
    setError("");
    setMetadata(null);

    console.log("Starting search:", { searchType, searchValue });

    try {
      let result;

      switch (searchType) {
        case "mint":
          result = await searchByMint(searchValue);
          break;
        case "symbol":
          result = await searchBySymbol(searchValue);
          break;
        case "name":
          result = await searchByName(searchValue);
          break;
        case "wallet":
          result = await searchByWallet(searchValue);
          break;
        default:
          throw new Error("Invalid search type");
      }

      console.log("Search result:", result);
      setMetadata(result);
    } catch (error) {
      console.error("Search error:", error);
      setError(error instanceof Error ? error.message : "Search failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="text-orange-300 h-full">
      <div className="p-4 w-120 mx-auto">
        <h2 className="text-3xl text-center my-8">Token Metadata Search</h2>

        <div className="my-2">
          <select
            value={searchType}
            onChange={(e) => setSearchType(e.target.value)}
            className="w-full p-2 border rounded mb-2"
          >
            <option value="mint">Search by Mint Address</option>
            <option value="symbol">Search by Symbol</option>
            <option value="name">Search by Name</option>
            <option value="wallet">Search by Wallet Address</option>
          </select>
        </div>

        <div className="my-2">
          <input
            type="text"
            placeholder={`Enter ${
              searchType === "mint"
                ? "Mint Address"
                : searchType === "symbol"
                ? "Token Symbol (e.g., USDC)"
                : searchType === "name"
                ? "Token Name (e.g., USD Coin)"
                : "Wallet Address"
            }`}
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="w-full p-2 border rounded mb-2"
          />
          <button
            onClick={handleSearch}
            disabled={loading || !searchValue.trim()}
            className="border-2 rounded-xl border-orange-700 px-8 w-[100%] py-3 text-2xl font-bold my-4 disabled:opacity-50"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </div>
      </div>
      <div className="p-4 w-[60%] mx-auto">
        {error && (
          <div className="mt-4 p-2 bg-red-500 text-white rounded">
            Error: {error}
          </div>
        )}

        {metadata && (
          <div className="mt-4">
            <h3>Search Results:</h3>
            <pre className="bg-gray-800 p-4 rounded text-sm overflow-auto max-h-96">
              {JSON.stringify(metadata, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
