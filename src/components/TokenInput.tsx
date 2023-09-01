import { useState, useEffect, useContext } from "react";
import BigNumber from "bignumber.js";
import { ITokenData, fetchTokenData, fetchUserBalance, toHumanNumber } from "../utils/utils";
import { Web3Context } from "../context/Web3Provider";

interface ITokenInputProps {
  tokenAddress: string;
  setTokenAddress: React.Dispatch<React.SetStateAction<string>>;
  tokenData: ITokenData | null;
  setTokenData: React.Dispatch<React.SetStateAction<ITokenData | null>>;
  balance: BigNumber | null;
  setBalance: React.Dispatch<React.SetStateAction<BigNumber | null>>;
  credits: BigNumber;
  creditSymbol?: string;
}

const TokenInput = ({
  tokenAddress,
  setTokenAddress,
  tokenData,
  setTokenData,
  balance,
  setBalance,
  credits, 
  creditSymbol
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
  
  return (
    <div className="flex flex-col items-center justify-center mt-24 bg-gray-100">
      <div className="bg-white p-8 rounded-xl shadow-lg w-2/3">
        <input 
          type="text"
          className="border-b-2 border-gray-200 focus:border-blue-500 p-2 w-full text-lg outline-none"
          placeholder="Enter ERC20 Token Address"
          disabled={!address}
          onChange={(e) => setTokenAddress(e.target.value)}
        />
        {error && (
          <div className="mt-4 text-red-500 text-lg">
            {error}
          </div>
        )}
        {tokenData && balance && !error && (<>
          <div className="mt-4 grid grid-cols-3 gap-4 text-lg">
            <div className="bg-blue-100 p-4 rounded-md">
              <strong>Name: </strong>{tokenData.name}
            </div>
            <div className="bg-blue-100 p-4 rounded-md">
              <strong>Symbol: </strong>{tokenData.symbol}
            </div>
            <div className="bg-blue-100 p-4 rounded-md">
              <strong>Decimals: </strong>{tokenData.decimals}
            </div>
          </div>
          <div className="mt-4 bg-blue-100 p-4 rounded-md text-lg">
            <strong>Your Balance: </strong>{toHumanNumber(balance, tokenData?.decimals)} {tokenData.symbol}
          </div>
          <div className="mt-4 bg-blue-100 p-4 rounded-md text-lg">
            <strong>Credits: </strong>{toHumanNumber(credits, tokenData?.decimals)} {creditSymbol}
          </div>
          </>
        )}
      </div>
    </div>
  );
  
};

export default TokenInput;
