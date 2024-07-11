import BigNumber from "bignumber.js";
import { IERC20Info, IThePoolzInterface } from "@poolzfinance/reacthelper";
import EthIcon from "../assets/chainIcons/ethereum.svg"
import BscIcon from "../assets/chainIcons/BscLogo.svg"
import PolygonIcon from "../assets/chainIcons/Polygon.png"
import ArbitrumIcon from "../assets/chainIcons/Arbitrum.svg"
import BaseIcon from "../assets/chainIcons/BaseLogo.png"
import TelosIcon from "../assets/chainIcons/telosLogo.png"
import MantaIcon from "../assets/chainIcons/Manta.svg"

export const Icons: {[key: number]: string} = {
  1: EthIcon,
  56: BscIcon,
  137: PolygonIcon,
  97: BscIcon,
  42161: ArbitrumIcon,
  8453: BaseIcon,
  40: TelosIcon,
  169: MantaIcon
}

export const chainSymbol: {[key: number]: string} = {
  1: "ETH",
  56: "BSC",
  137: "MATIC",
  97: "BSC",
  42161: "ARB",
  8453: "BASE",
  40: "TLOS",
  169: "MANTA"
}

export const zeroAdddress = "0x0000000000000000000000000000000000000000";

export const toHumanNumber = (
  value: BigNumber,
  decimals: number = 18,
  toFixed?: number
): string => {
  const num = value.dividedBy(new BigNumber(10).pow(decimals));
  const numString =
    toFixed === undefined ? num.toFixed() : num.toFixed(toFixed);
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 18,
  }).format(parseFloat(numString));
};

export const toRealNumber = (
  value: string,
  decimals: number = 18
): BigNumber => {
  return new BigNumber(value).multipliedBy(new BigNumber(10).pow(decimals));
};

export const fetchTokenData = async (
  thePoolz: IThePoolzInterface,
  tokenAddress: string
): Promise<IERC20Info> => {
  try {
    if (tokenAddress === zeroAdddress) {
      const chainInfo = await thePoolz.getChaincoinInfo();
      return {
        name: chainInfo?.nativeCurrency.name,
        symbol: chainInfo?.nativeCurrency.symbol,
        address: zeroAdddress,
        decimals: chainInfo?.nativeCurrency.decimals ?? 18,
      };
    }
    const token = await thePoolz.ERC20Info(tokenAddress);
    return token;
  } catch (error) {
    throw new Error(
      "Invalid token address or the contract does not comply with ERC20 standards."
    );
  }
};

export const fetchUserBalance = async (
  thePoolz: IThePoolzInterface,
  tokenAddress: string,
  userAddress: string
): Promise<BigNumber> => {
  try {
    if (tokenAddress === zeroAdddress) {
      return new BigNumber(thePoolz.balance);
    }
    const balance = await thePoolz.ERC20Balance(tokenAddress, userAddress);
    return new BigNumber(balance);
  } catch (error) {
    throw new Error(
      "Failed to fetch balance. Make sure you are connected to the correct network."
    );
  }
};

export const fetchTokenAllowance = async (
  thePoolz: IThePoolzInterface,
  tokenAddress: string,
  ownerAddress: string,
  spenderAddress: string
): Promise<BigNumber> => {
  try {
    const allowance = await thePoolz.ERC20Allowance(
      tokenAddress,
      ownerAddress,
      spenderAddress
    );
    return new BigNumber(allowance);
  } catch (error) {
    console.error("An error occurred:", error);
    throw new Error(
      "Failed to fetch allowance. Make sure you are connected to the correct network."
    );
  }
};

export const truncateAddress = (address: string, length: number = 4) =>
  `${address.substring(0, length + 2)}...${address.substring(
    address.length - length
  )}`;
