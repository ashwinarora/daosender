import BigNumber from "bignumber.js";
import Web3 from "web3";
import ERC20 from "../data/ERC20.json";


export interface ITokenData {
  name: string;
  symbol: string;
  decimals: number;
}

export const toHumanNumber = (value: BigNumber, decimals: number): string => {
  const numString = value.dividedBy(new BigNumber(10).pow(decimals)).toString();
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 18,
  }).format(parseFloat(numString));
}

export const fetchTokenData = async (
  web3: Web3,
  address: string
): Promise<ITokenData> => {
  try {
    const abi = ERC20.abi;
    //@ts-ignore
    const tokenContract = new web3.eth.Contract(abi, address);

    const name = await tokenContract.methods.name().call();
    const symbol = await tokenContract.methods.symbol().call();
    const decimals = await tokenContract.methods.decimals().call();

    return {
      name,
      symbol,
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
  address: string,
  userAccount: string
): Promise<BigNumber> => {
  try {
    const abi = ERC20.abi;
    //@ts-ignore
    const tokenContract = new web3.eth.Contract(abi, address);
    const balance = await tokenContract.methods.balanceOf(userAccount).call();
    return new BigNumber(balance);
  } catch (error) {
    throw new Error(
      "Failed to fetch balance. Make sure you are connected to the correct network."
    );
  }
};
