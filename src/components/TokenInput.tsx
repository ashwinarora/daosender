import { useState, useEffect } from "react";
import BigNumber from "bignumber.js";
import { fetchTokenData, fetchUserBalance, toHumanNumber } from "../utils/utils";
import { IERC20Info, useThePoolz } from "@poolzfinance/reacthelper";

export interface ITokenInputProps {
  tokenAddress: string;
  setTokenAddress: React.Dispatch<React.SetStateAction<string>>;
  tokenData: IERC20Info | null;
  setTokenData: React.Dispatch<React.SetStateAction<IERC20Info | null>>;
  balance: BigNumber | null;
  setBalance: React.Dispatch<React.SetStateAction<BigNumber | null>>;
}

const TokenInput = ({
  tokenAddress,
  setTokenAddress,
  tokenData,
  setTokenData,
  balance,
  setBalance,
}: ITokenInputProps) => {
  const [error, setError] = useState<string | null>(null);
  const thePoolz = useThePoolz();
  const { account: address, web3 } = thePoolz;  

  useEffect(() => {
    if (!web3) return;
    if (!tokenAddress) return;
    if (!web3.utils.isAddress(tokenAddress)) {
        setError("Invalid Ethereum address format");
        return;
    }
    const fetchTokenInfo = async () => {
      try {
        if(!address) return;
        const fetchedTokenData = await fetchTokenData(thePoolz, tokenAddress);
        const fetchedBalance = await fetchUserBalance(thePoolz, tokenAddress, address);

        setTokenData(fetchedTokenData);
        setBalance(fetchedBalance);
        setError(null);
      } catch (error: unknown) {
        if (error instanceof Error) {
          setError(error.message);
          setTokenData(null);
        }
      }
    }

    fetchTokenInfo();
  }, [tokenAddress]);

  return (
    <div className="flex flex-col justify-start w-full mx-auto text-lg mt-24" data-testid="token-input">
      <div className="flex justify-between">
        <h2>{"Input Token Addrress"}</h2>
        {tokenData && balance && (
          <span className="space-x-6 bg-blue-100 rounded-lg pl-2">
            <span>{tokenData?.name}</span>
            <span>{tokenData?.decimals} Decimals</span>
            <span className="bg-green-100 px-3 py-[0.12rem] rounded-lg">
              {toHumanNumber(balance, tokenData.decimals)}{" "}
              {tokenData?.symbol}
            </span>
          </span>
        )}
      </div>
      <input
        type="text"
        className="px-4 py-2 mt-1 border border-solid border-gray-500 rounded-md"
        value={tokenAddress}
        onChange={(e) => setTokenAddress(e.target.value)}
      />
      {error && (
          <div className="mt-0 text-red-600 text-lg">
            {error}
          </div>
        )}  
    </div>
  )
  
};

export default TokenInput;
