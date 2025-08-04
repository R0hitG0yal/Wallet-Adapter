"use client";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useEffect, useState } from "react";
import { TOTAL_DECIMALS } from "../utils";

export default function Balance() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const [balance, setBalance] = useState(0);

  const getBalance = async () =>
    setBalance(await connection.getBalance(publicKey!));

  useEffect(() => {
    getBalance();

    const interval = setInterval(getBalance, 3000);
    return () => clearInterval(interval);
  }, [publicKey]);

  return (
    <div className="text-2xl font-bold text-center text-orange-300 font-sans mt-24">
      Balance:{" "}
      <span className="text-4xl text-orange-500 mx-2 underline">
        {balance / TOTAL_DECIMALS}
      </span>{" "}
      SOL
    </div>
  );
}
