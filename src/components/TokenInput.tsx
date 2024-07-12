import { useState, useEffect } from "react";
import BigNumber from "bignumber.js";
import {
  fetchTokenData,
  fetchUserBalance,
  StableCoinMap,
  toHumanNumber,
  zeroAdddress,
} from "../utils/utils";
import { IERC20Info, useThePoolz } from "@poolzfinance/reacthelper";
import Spinner from "../utils/Spinner";

export interface ITokenInputProps {
  tokenData: IERC20Info | null;
  setTokenData: React.Dispatch<React.SetStateAction<IERC20Info | null>>;
  balance: BigNumber | null;
  setBalance: React.Dispatch<React.SetStateAction<BigNumber | null>>;
}

interface IUserToken extends IERC20Info {
  balance: BigNumber;
  logo: string;
  usdQuote: string,
  isSpam: boolean
}

const TokenInput = ({
  tokenData,
  setTokenData,
  balance,
  setBalance,
}: ITokenInputProps) => {
  const [tokenAddress, setTokenAddress] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const thePoolz = useThePoolz();
  const [isSendMainCoin, setIsSendMainCoin] = useState<boolean>(false);
  const [mainCoin, setMainCoin] = useState<IERC20Info | null>(null);
  const [stableCoin, setStableCoin] = useState<IERC20Info | null>(null);
  const [isSendStableCoin, setIsSendStableCoin] = useState<boolean>(false);
  const [userTokens, setUserTokens] = useState<IUserToken[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { account: address, web3, chainId } = thePoolz;

  // effect to get user tokens
  useEffect(() => {
    const getUserTokens = async () => {
      if(!address) return
      try {
        setIsLoading(true)
        const apiUrl = 'https://api3.poolz.finance/balances'
        const params = new URLSearchParams({
          chain: chainId.toString(),
          address,
        });
        const response = await fetch(`${apiUrl}?${params.toString()}`);
        const data = await response.json();
        const userTokens: IUserToken[] = data.data.items
          .filter((token: any) => !token.native_token)
          .sort((a: any, b: any) => b.quote - a.quote)
          .map((token: any) => ({
            name: token.contract_name,
            symbol: token.contract_ticker_symbol,
            address: token.contract_address,
            decimals: token.contract_decimals,
            balance: new BigNumber(token.balance),
            logo: token.logo_url,
            usdQuote: token.pretty_quote,
            isSpam: token.is_spam
          }));
        setUserTokens(userTokens);
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false)
      }
    }
    getUserTokens()
  }, [chainId, address]);

  // effect to get main coin and stable coin
  useEffect(() => {
    const getMainCoin = async () => {
      const mainCoin = await thePoolz.getChaincoinInfo();
      const coinInfo = {
        name: mainCoin?.nativeCurrency.name,
        symbol: mainCoin?.nativeCurrency.symbol,
        address: zeroAdddress,
        decimals: mainCoin?.nativeCurrency.decimals ?? 18,
      };
      if (isSendMainCoin) {
        setTokenAddress(zeroAdddress);
        setTokenData(coinInfo);
        setBalance(new BigNumber(thePoolz.balance));
      }
      setMainCoin(coinInfo);
    };
    const getStableCoin = async () => {
      const stableCoinAddress = StableCoinMap[chainId];
      if(!stableCoinAddress) return
      try {
        const coin = await fetchTokenData(thePoolz, stableCoinAddress);
        console.log(coin)
        setStableCoin(coin);
      } catch (error) {
        console.log(error)
      }
    }
    getMainCoin();
    getStableCoin();
  }, [chainId]);

  // effect to fetch token data and balance
  useEffect(() => {
    setIsSearching(false)
    if (!web3) return;
    if (!tokenAddress) return;
    if (!web3.utils.isAddress(tokenAddress)) return setIsSearching(true) 
    if (tokenAddress === zeroAdddress) return;
    const fetchTokenInfo = async () => {
      try {
        if (!address) return;
        const [fetchedTokenData, fetchedBalance] = await Promise.all([
          fetchTokenData(thePoolz, tokenAddress),
          fetchUserBalance(thePoolz, tokenAddress, address),
        ]);
        if (tokenAddress !== zeroAdddress) {
          setIsSendMainCoin(false);
        }
        if (tokenAddress !== stableCoin?.address) {
          setIsSendStableCoin(false);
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
  }, [tokenAddress, address]);

  // effect to handle main coin
  useEffect(() => {
    const mainCoinCheck = async () => {
      if (!isSendMainCoin) {
        if(isSendStableCoin) return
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
      setIsSendStableCoin(false)
    };
    mainCoinCheck();
  }, [isSendMainCoin]);

  // effect to handle stable coin
  useEffect(() => {
    const stableCoinCheck = async () => {
      if (!isSendStableCoin) {
        if(isSendMainCoin) return
        if (tokenAddress === zeroAdddress) {
          setTokenData(null);
          setBalance(null);
          setTokenAddress("");
        }
        return;
      }
      if (!mainCoin) return;
      setTokenAddress(stableCoin?.address || "");
      setTokenData(stableCoin);
      setIsSendMainCoin(false)
    };
    stableCoinCheck();
  }, [isSendStableCoin]);


  return (
    <div
      className="flex flex-col justify-start w-full mx-auto text-lg relative"
      data-testid="token-input"
    >
      <div className="flex justify-between">
        <div className="w-full h-8 justify-between items-center inline-flex">
          <div className="font-medium">Select token to send</div>
          <div className="flex justify-end items-center gap-x-2">
            <div className={`h-8 my-2 justify-end items-center gap-1.5 flex border border-textBorder rounded-lg px-5 py-[0.28rem] text-base text-neutral-200 font-light ${isSendMainCoin && "bg-blue-950"}`} >
              <label
                htmlFor="isSendMainCoinCheckbox"
                className="flex items-center gap-x-1 w-full cursor-pointer"
              >
                <input
                  type="checkbox"
                  id="isSendMainCoinCheckbox"
                  checked={isSendMainCoin}
                  className={`h-4 w-4 border border-blue-700 rounded bg-slate-900 checked:bg-blue-500 checked:border-transparent focus:outline-none
                    ${!isSendMainCoin && "appearance-none"}
                  `}
                  onChange={() => setIsSendMainCoin(!isSendMainCoin)}
                />
                <span className="ml-2">
                  Send Main Coin ({mainCoin?.symbol})
                </span>
              </label>
            </div>
            <div className={`h-8 my-2 justify-end items-center gap-1.5 flex border border-textBorder rounded-lg px-5 py-[0.28rem] text-base text-neutral-200 font-light ${isSendStableCoin && "bg-blue-950"}`} >
              <label
                htmlFor="sendStableCoin"
                className="flex items-center gap-x-1 w-full cursor-pointer"
              >
                <input
                  type="checkbox"
                  id="sendStableCoin"
                  checked={isSendStableCoin}
                  className={`h-4 w-4 border border-blue-700 rounded bg-slate-900 checked:bg-blue-500 checked:border-transparent focus:outline-none
                    ${!isSendStableCoin && "appearance-none"}
                  `}
                  onChange={() => setIsSendStableCoin(!isSendStableCoin)}
                />
                <span className="ml-2">
                  Send Stable Coin ({stableCoin?.symbol})
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>
      <div className="relative w-full">
        <div className="absolute inset-y-0 right-3 flex items-center pl-3">
          {
            isLoading ? 
              <Spinner /> :
              tokenAddress.length ?
                <button type="button"  className="z-50 px-1 cursor-pointer flex items-center"
                  onClick={() => {
                    setTokenAddress("")
                    setTokenData(null)
                    setIsSendStableCoin(false)
                    setIsSendMainCoin(false)
                  }}
                >
                  <svg fill="currentColor" className="w-6 h-6" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path clipRule="evenodd" fillRule="evenodd" d="M5.47 5.47a.75.75 0 0 1 1.06 0L12 10.94l5.47-5.47a.75.75 0 1 1 1.06 1.06L13.06 12l5.47 5.47a.75.75 0 1 1-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 0 1-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 0 1 0-1.06Z" />
                  </svg>
                </button> :
                <svg fill="currentColor" className="w-6 h-6" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path clipRule="evenodd" fillRule="evenodd" d="M10.5 3.75a6.75 6.75 0 1 0 0 13.5 6.75 6.75 0 0 0 0-13.5ZM2.25 10.5a8.25 8.25 0 1 1 14.59 5.28l4.69 4.69a.75.75 0 1 1-1.06 1.06l-4.69-4.69A8.25 8.25 0 0 1 2.25 10.5Z" />
                </svg>
          }
        </div>
        <input
          type="text"
          className="w-full px-4 py-2 mt-1 text-neutral-300 bg-textBoxBg rounded-lg border border-textBorder"
          value={tokenAddress}
          onChange={(e) => setTokenAddress(e.target.value)}
          placeholder="Search by Token Name/Symbol or Input Token Address"
          onFocus={() => setIsSearching(true)}
          onBlur={() => setTimeout(() => setIsSearching(false), 200)}
        />
      </div>
      {
        tokenData && balance && (
          <div className="inline-block">
            <div className="h-9 pl-5 mt-2 bg-tokenBg rounded-lg inline-flex items-center justify-start gap-x-8 text-base">
              <div>{tokenData.name}</div>
              <div>{tokenData.decimals} Decimals</div>
              <div className="px-3 py-1.5 bg-green-900 rounded-md justify-start items-center gap-2.5 flex">
                <div className="text-green-500 text-base">
                  {toHumanNumber(balance, tokenData.decimals)} {tokenData?.symbol}
                </div>
              </div>
            </div>
          </div>
        )
      }
      {
        isSearching && userTokens && (
          <div className="text-lg w-full max-h-96 overflow-y-scroll px-6 absolute top-24 z-20 bg-textBoxBg bg-opacity-95 rounded-2xl">
            {
              userTokens.filter(token => {
                if(!token.name || !token.symbol) return false
                return token.name.toLowerCase().includes(tokenAddress.toLowerCase()) || token.symbol.toLowerCase().includes(tokenAddress.toLowerCase())
              }).map(token => {
                return (
                  <button key={token.address} className="grid grid-cols-[auto_1fr_1fr] gap-x-5 border-b border-neutral-600 w-full text-left h-14 pl-4 mt-2 hover:bg-blue-950 "
                    onClick={(e) => {
                      e.preventDefault()
                      console.log(token)
                      setTokenAddress(token.address)
                    }}
                  >
                    <div className="min-w-full h-full flex items-center justify-center">
                      <img className="h-10 w-full" src={token.logo} alt={"LO"} onError={e => e.currentTarget.classList.add("invisible")} />
                    </div>
                    <div className="flex flex-col items-start justify-center leading-6">
                      <div>{token.symbol}</div>
                      <div>{token.name}</div>
                    </div>
                    <div className="flex flex-col items-end justify-center leading-6 mr-5">
                      <div className="text-lg">{toHumanNumber(token.balance, token.decimals,2)} {token.symbol}</div>
                      <div className="text-neutral-400 text-base">{token.usdQuote}</div>
                    </div>
                  </button>
                )
              })
            }
          </div>
        )
      }
      {error && <div className="mt-0 text-red-600 text-lg">{error}</div>}
    </div>
  );
};

export default TokenInput;