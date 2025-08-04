"use client";
import {
  Transaction,
  PublicKey,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  getAssociatedTokenAddress,
  createTransferInstruction,
  createAssociatedTokenAccountInstruction,
  getAccount,
  getMint,
} from "@solana/spl-token";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useState } from "react";

export default function Transfer() {
  const { connection } = useConnection();
  const { publicKey, signTransaction } = useWallet();
  const [destinationWalletAddress, setDestinationWalletAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [mintAddress, setMintAddress] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTransfer = async () => {
    if (!publicKey || !signTransaction) {
      console.error("Wallet not connected or cannot sign transactions!");
      return;
    }

    if (!destinationWalletAddress || !amount) {
      console.error("Please fill in all fields!");
      return;
    }

    setLoading(true);

    try {
      const destinationPublicKey = new PublicKey(destinationWalletAddress);
      const transaction = new Transaction(); // Create new transaction for each transfer

      // Check if this is a SOL transfer (no mint address provided) or SPL token transfer
      if (!mintAddress || mintAddress.trim() === "") {
        // SOL transfer
        const amountInLamports = Number(amount) * LAMPORTS_PER_SOL; // Convert SOL to lamports
        transaction.add(
          SystemProgram.transfer({
            fromPubkey: publicKey,
            toPubkey: destinationPublicKey,
            lamports: amountInLamports,
          })
        );
      } else {
        // SPL Token transfer
        const mintPublicKey = new PublicKey(mintAddress);
        const senderTokenAccount = await getAssociatedTokenAddress(
          mintPublicKey,
          publicKey
        );
        const recipientTokenAccount = await getAssociatedTokenAddress(
          mintPublicKey,
          destinationPublicKey
        );

        // Check if recipient token account exists
        let recipientAccountExists = false;
        try {
          await getAccount(connection, recipientTokenAccount);
          recipientAccountExists = true;
        } catch (error) {
          // Account doesn't exist, we'll create it
          recipientAccountExists = false;
        }

        // Add instruction to create recipient token account if it doesn't exist
        if (!recipientAccountExists) {
          transaction.add(
            createAssociatedTokenAccountInstruction(
              publicKey, // payer
              recipientTokenAccount, // associated token account
              destinationPublicKey, // owner
              mintPublicKey // mint
            )
          );
        }

        // Get token decimals for proper amount calculation
        let tokenDecimals = 6; // Default to 6 decimals
        try {
          const mintInfo = await getMint(connection, mintPublicKey);
          if (mintInfo && typeof mintInfo.decimals === 'number') {
            tokenDecimals = mintInfo.decimals;
          }
        } catch (error) {
          console.log("Could not get token decimals, using default 6");
        }

        // Calculate amount in smallest units
        const amountInSmallestUnits = Number(amount) * Math.pow(10, tokenDecimals);

        // Add transfer instruction
        transaction.add(
          createTransferInstruction(
            senderTokenAccount,
            recipientTokenAccount,
            publicKey,
            amountInSmallestUnits // Amount in smallest units (e.g., if decimals=6, 1 token = 1000000)
            // No extra signers or mintPublicKey here
          )
        );
      }

      // Get the latest blockhash
      const { blockhash } = await connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = publicKey;

      // Sign the transaction
      const signedTransaction = await signTransaction(transaction);

      // Send the signed transaction
      const signature = await connection.sendRawTransaction(
        signedTransaction.serialize()
      );

      // Confirm the transaction
      const confirmation = await connection.confirmTransaction(
        signature
      );

      if (confirmation.value.err) {
        throw new Error("Transaction failed");
      }

      console.log("Transaction confirmed:", signature);
      alert(`Transaction successful! Signature: ${signature}`);
      // Clear form fields
      setDestinationWalletAddress("");
      setMintAddress("");
      setAmount("");
    } catch (error) {
      console.error("Error transferring tokens:", error);
      // Try to get simulation logs if available
      if (error && typeof error === 'object' && 'logs' in error) {
        // Some errors may have logs directly
        console.error('Simulation logs:', error.logs);
      } else if (error && typeof error === 'object' && 'getLogs' in error && typeof error.getLogs === 'function') {
        // Wallet adapter errors may have getLogs()
        try {
          const logs = await error.getLogs();
          console.error('Simulation logs:', logs);
        } catch (logErr) {
          console.error('Could not get simulation logs:', logErr);
        }
      }
      alert(
        `Transaction failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  if (!publicKey || !signTransaction) {
    console.error("Wallet not connected or cannot sign transactions.");
    return (
      <div className="text-2xl font-bold text-center text-orange-300 font-sans mt-24">
        <span className="text-3xl">
          Please connect your wallet to transfer tokens
        </span>
      </div>
    );
  }

  return (
    <div className="text-2xl font-bold text-center text-orange-300 font-sans mt-24">
      <span className="text-3xl">Transfer Token: </span>
      <div className="flex-col w-screen">
        <input
          name="Recepient Address"
          type="text"
          placeholder="Enter recepient address"
          onChange={(e) => setDestinationWalletAddress(e.target.value)}
          value={destinationWalletAddress}
          className="flex mx-auto my-4 h-10 w-96 p-2 text-orange-900 border border-gray-300 rounded-lg bg-gray-100 text-sm focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-orange-400 dark:text-orange-500 dark:focus:ring-blue-500 dark:focus:border-blue-500"
        />
        <input
          name="Mint Address"
          type="text"
          placeholder="Enter Mint Address (leave empty for SOL transfer)"
          onChange={(e) => setMintAddress(e.target.value)}
          value={mintAddress}
          className="flex mx-auto my-4 h-10 w-96 p-2 text-orange-900 border border-gray-300 rounded-lg bg-gray-100 text-sm focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-orange-400 dark:text-orange-500 dark:focus:ring-blue-500 dark:focus:border-blue-500"
        />
        <input
          name="Amount"
          type="text"
          placeholder="Enter Amount"
          onChange={(e) => setAmount(e.target.value)}
          value={amount}
          className="flex mx-auto my-4 h-10 w-96 p-2 text-orange-900 border border-gray-300 rounded-lg bg-gray-100 text-sm focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-orange-400 dark:text-orange-500 dark:focus:ring-blue-500 dark:focus:border-blue-500"
        />
        <button
          className="border-2 rounded-xl border-orange-700 px-8 py-2 my-4 disabled:opacity-50"
          onClick={handleTransfer}
          disabled={loading}
        >
          {loading ? "Sending..." : "Send"}
        </button>
      </div>
    </div>
  );
}
