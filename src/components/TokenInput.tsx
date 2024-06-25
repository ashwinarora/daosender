import { useState, useEffect } from "react";
import BigNumber from "bignumber.js";
import {
  fetchTokenData,
  fetchUserBalance,
  toHumanNumber,
  zeroAdddress,
} from "../utils/utils";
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
  const [sendMainCoin, setSendMainCoin] = useState<boolean>(false);
  const [mainCoin, setMainCoin] = useState<IERC20Info | null>(null);
  const { account: address, web3 } = thePoolz;

  useEffect(() => {
    getMainCoin();
  }, [thePoolz.chainId]);

  const getMainCoin = async () => {
    const mainCoin = await thePoolz.getChaincoinInfo();
    const coinInfo = {
      name: mainCoin?.nativeCurrency.name,
      symbol: mainCoin?.nativeCurrency.symbol,
      address: zeroAdddress,
      decimals: mainCoin?.nativeCurrency.decimals ?? 18,
    };
    if (sendMainCoin) {
      setTokenAddress(zeroAdddress);
      setTokenData(coinInfo);
      setBalance(new BigNumber(thePoolz.balance));
    }
    setMainCoin(coinInfo);
  };

  useEffect(() => {
    if (!web3) return;
    if (!tokenAddress) return;
    if (!web3.utils.isAddress(tokenAddress)) {
      setError("Invalid Ethereum address format");
      return;
    }
    if (tokenAddress === zeroAdddress) return;
    const fetchTokenInfo = async () => {
      try {
        if (!address) return;
        const fetchedTokenData = await fetchTokenData(thePoolz, tokenAddress);
        const fetchedBalance = await fetchUserBalance(
          thePoolz,
          tokenAddress,
          address
        );

        if (tokenAddress !== zeroAdddress) {
          setSendMainCoin(false);
        }
        setTokenData(fetchedTokenData);
        setBalance(fetchedBalance);
        setError(null);
      } catch (error: unknown) {
        if (error instanceof Error) {
          setError(error.message);
          setTokenData(null);
        }
      }
    };

    fetchTokenInfo();
  }, [tokenAddress]);

  useEffect(() => {
    mainCoinCheck();
  }, [sendMainCoin]);

  const mainCoinCheck = async () => {
    if (!sendMainCoin) {
      if (tokenAddress === zeroAdddress) {
        setTokenData(null);
        setBalance(null);
        setTokenAddress("");
      }
      return;
    }
    if (!mainCoin) return;
    setTokenAddress(zeroAdddress);
    setTokenData({ ...mainCoin });
    setBalance(new BigNumber(thePoolz.balance));
  };

  return (
    <div
      className="flex flex-col justify-start w-full mx-auto text-lg"
      data-testid="token-input"
    >
      <div className="flex justify-between">
        <div className="w-full h-8 justify-between items-center inline-flex">
          <div className="font-medium">Select token to send</div>
          <div className="h-8 justify-end items-center gap-1.5 flex">
            <div className="mx-4 border border-slate-500 rounded-lg px-4">
              <label
                htmlFor="sendMainCoinCheckbox"
                className="flex items-center space-x-1 w-full cursor-pointer"
              >
                <input
                  type="checkbox"
                  id="sendMainCoinCheckbox"
                  checked={sendMainCoin}
                  onChange={() => setSendMainCoin(!sendMainCoin)}
                />
                <span className="ml-2">
                  Send Main Coin ({mainCoin?.symbol})
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>
      <input
        type="text"
        className="px-4 py-2 mt-1 text-neutral-300 bg-gray-900 rounded-lg border border-slate-600"
        value={tokenAddress}
        onChange={(e) => setTokenAddress(e.target.value)}
      />
      {
        tokenData && balance && (
          <div className="w-8/12 h-9 pl-4 mt-2 bg-slate-700 rounded-lg flex items-center justify-between">
            <div>{tokenData.name}</div>
            <div>{tokenData.decimals} Decimals</div>
            <div className="px-3 py-1.5 bg-green-900 rounded-md justify-start items-center gap-2.5 flex">
              <div className="text-green-500 text-base">
                {toHumanNumber(balance, tokenData.decimals)} {tokenData?.symbol}
              </div>
            </div>
          </div>
        )
      }
      {error && <div className="mt-0 text-red-600 text-lg">{error}</div>}
    </div>
  );
};

export default TokenInput;