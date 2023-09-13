import { useState, useEffect, useContext } from "react";
import BigNumber from "bignumber.js";
import { ITokenData, fetchTokenData, fetchUserBalance, toHumanNumber } from "../utils/utils";
import { Web3Context } from "../context/Web3Provider";
import Spinner from "../utils/Spinner";

interface ITokenInputProps {
  tokenAddress: string;
  setTokenAddress: React.Dispatch<React.SetStateAction<string>>;
  tokenData: ITokenData | null;
  setTokenData: React.Dispatch<React.SetStateAction<ITokenData | null>>;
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
  const { web3, address } = useContext(Web3Context);

  useEffect(() => {
    if (!web3) return;
    if (!tokenAddress) return;
    if (!web3.utils.isAddress(tokenAddress)) {
        setError("Invalid Ethereum address format");
        return;
    }
    const fetchTokenInfo = async () => {
      try {
        const fetchedTokenData = await fetchTokenData(web3, tokenAddress);
        const fetchedBalance = await fetchUserBalance(web3, tokenAddress, address);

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

  const getTokenString = (tokenAddress: string, tokenData: ITokenData | null) => {
    if (!tokenAddress) return "";
    if (!tokenData) return tokenAddress;
    return `${tokenData.name}, ${tokenData.symbol} - ${tokenData.address} (${tokenData.decimals} decimals)`;
  }

  return (
    <div className="flex flex-col items-center justify-center mt-20">
      <div className="bg-white p-8 rounded-xl w-full md:w-2/3 lg:w-1/2">
        <div className="flex justify-between items-center">
          <div className="text-2xl font-semibold">Enter Token Address</div>
          {tokenData && balance && !error && (
            <div className="text-sm text-blue-900 font-medium p-2 border-2 border-blue-300 bg-blue-100">
              Balance: {toHumanNumber(balance, tokenData?.decimals)} {tokenData.symbol}
            </div>
          )}
        </div>
        <input
          type="text"
          className="flex mt-2 border-b-2 transition duration-200 ease-in-out border-gray-300 focus:border-blue-500 px-3 py-2 w-full text-lg outline-none"
          placeholder="Enter ERC20 Token Address"
          disabled={!address}
          value={getTokenString(tokenAddress, tokenData)}
          onChange={(e) => setTokenAddress(e.target.value)}
        >
        </input>
        {error && (
          <div className="mt-4 text-red-600 text-lg">
            {error}
          </div>
        )}  
      </div>
    </div>
  );  
  
};

export default TokenInput;
