import BigNumber from "bignumber.js";
import Web3 from "web3";
import ERC20 from "../data/ERC20.json";
import MultiSender from "../data/MultiSender.json";
import Whitelist from "../data/WhiteList.json";
import { IWhitelistInfo } from "../pages/Home";

export interface ITokenData {
  name: string;
  symbol: string;
  address: string;
  decimals: number;
}

const getContract = (web3: Web3, abi: any, address: string) => {
  return new web3.eth.Contract(abi, address);
};

export const zeroAdddress = "0x0000000000000000000000000000000000000000"

export const toHumanNumber = (value: BigNumber, decimals: number = 18): string => {
  const numString = value.dividedBy(new BigNumber(10).pow(decimals)).toString();
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 18,
  }).format(parseFloat(numString));
}

export const fetchTokenData = async (
  web3: Web3,
  tokenAddress: string
): Promise<ITokenData> => {
  try {
    const tokenContract = getContract(web3, ERC20.abi, tokenAddress);

    const name = await tokenContract.methods.name().call();
    const symbol = await tokenContract.methods.symbol().call();
    const decimals = await tokenContract.methods.decimals().call();

    return {
      name,
      symbol,
      address: tokenAddress,
      decimals: parseInt(decimals),
    };
  } catch (error) {
    throw new Error(
      "Invalid token address or the contract does not comply with ERC20 standards."
    );
  }
};

export const fetchUserBalance = async (
  web3: Web3,
  tokenAddress: string,
  userAccount: string
): Promise<BigNumber> => {
  try {
    const tokenContract = getContract(web3, ERC20.abi, tokenAddress);
    const balance = await tokenContract.methods.balanceOf(userAccount).call();
    return new BigNumber(balance);
  } catch (error) {
    throw new Error(
      "Failed to fetch balance. Make sure you are connected to the correct network."
    );
  }
};

export const fetchWhitelistInfo = async (web3: Web3, msAddress: string): Promise<IWhitelistInfo> => {
  try {
    const msContract = getContract(web3, MultiSender.abi, msAddress);
    const whitelistAddress = await msContract.methods.WhiteListAddress().call();
    const whitelistId = await msContract.methods.WhiteListId().call();
    return {
      address: whitelistAddress,
      id: whitelistId
    }
  } catch (error) {
    console.log(error)
    throw new Error(
      "Failed to fetch whitelist info. Make sure you are connected to the correct network."
    );
  }
}

export const fetchWhitelistAllowance = async (web3: Web3, whitelistAddress: string, userAccount: string, whitelistId: string): Promise<BigNumber> => {
  try {
    const whitelistContract = getContract(web3, Whitelist.abi, whitelistAddress);
    const allowance = await whitelistContract.methods.Check(userAccount, whitelistId).call();
    return new BigNumber(allowance);
  } catch (error) {
    console.log(error)
    throw new Error(
      "Failed to fetch whitelist allowance. Make sure you are connected to the correct network."
    );
  }
}

export const fetchFeeTokenData = async (web3: Web3, msAddress: string): Promise<ITokenData> => {
  try {
    const msContract = getContract(web3, MultiSender.abi, msAddress);
    const feeTokenAddress = await msContract.methods.FeeToken().call();
    return await fetchTokenData(web3, feeTokenAddress);
  } catch (error) {
    console.log(error)
    throw new Error(
      "Failed to fetch fee token data. Make sure you are connected to the correct network."
    );
  }
}

export const fetchMsFee = async (web3: Web3, msAddress: string): Promise<BigNumber> => {
  try {
    const msContract = getContract(web3, MultiSender.abi, msAddress);
    const fee = await msContract.methods.Fee().call();
    return new BigNumber(fee);
  } catch (error) {
    console.log(error)
    throw new Error(
      "Failed to fetch fee. Make sure you are connected to the correct network."
    );
  }
}
