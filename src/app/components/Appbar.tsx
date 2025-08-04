"use client";

import { useConnection } from "@solana/wallet-adapter-react";
import {
  WalletDisconnectButton,
  WalletMultiButton,
} from "@solana/wallet-adapter-react-ui";
export default function Appbar() {
  const { connection } = useConnection();

  return (
    <div className="flex justify-between items-center px-8 py-4 bg-orange-900 text-orange-300">
      <div className="text-2xl font-bold text-center text-white font-mono">
        Wallet Adapter
      </div>
      {connection ? (
        <WalletMultiButton className="bg-blue-500 text-white px-4 py-2 rounded-xl"></WalletMultiButton>
      ) : (
        <WalletDisconnectButton className="bg-blue-500 text-white px-4 py-2 rounded-xl"></WalletDisconnectButton>
      )}
    </div>
  );
}
