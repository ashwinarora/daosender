import BigNumber from "bignumber.js";
import { IWhitelistInfo } from "../pages/Home";
import { IERC20Info, IThePoolzInterface, UINT_MINUS_ONE } from "@poolzfinance/reacthelper";

export const zeroAdddress = "0x0000000000000000000000000000000000000000"

export const toHumanNumber = (value: BigNumber, decimals: number = 18): string => {
  const numString = value.dividedBy(new BigNumber(10).pow(decimals)).toString();
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 18,
  }).format(parseFloat(numString));
}

export const toRealNumber = (value: string, decimals: number = 18): BigNumber => {
  return new BigNumber(value).multipliedBy(new BigNumber(10).pow(decimals));
}

export const fetchTokenData = async (
  thePoolz: IThePoolzInterface,
  tokenAddress: string
): Promise<IERC20Info> => {
  try {
    if(tokenAddress === zeroAdddress) {
      const chainInfo = await thePoolz.getChaincoinInfo()
      return {
        name: chainInfo?.nativeCurrency.name,
        symbol: chainInfo?.nativeCurrency.symbol,
        address: zeroAdddress,
        decimals: chainInfo?.nativeCurrency.decimals ?? 18,
      }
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
    if(tokenAddress === zeroAdddress) {
      return new BigNumber(thePoolz.balance)
    }
    const balance = await thePoolz.ERC20Balance(tokenAddress, userAddress);
    return new BigNumber(balance)
  } catch (error) {
    throw new Error(
      "Failed to fetch balance. Make sure you are connected to the correct network."
    );
  }
};

export const fetchTokenAllowance = async (thePoolz: IThePoolzInterface, tokenAddress: string, ownerAddress: string, spenderAddress: string): Promise<BigNumber> => {
  try {
    const allowance = await thePoolz.ERC20Allowance(tokenAddress, ownerAddress, spenderAddress);
    return new BigNumber(allowance);
  } catch (error) {
    console.error("An error occurred:", error);
    throw new Error(
      "Failed to fetch allowance. Make sure you are connected to the correct network."
    );
  }
}

export const sendMaxApproval = async (thePoolz: IThePoolzInterface, tokenAddress: string, ownerAddress: string, spenderAddress: string): Promise<void> => {
  try {
    await thePoolz.ERC20Approve(tokenAddress, ownerAddress, spenderAddress, UINT_MINUS_ONE)
  } catch (error) {
    console.error("An error occurred:", error);
  }
};

export const fetchMultiSenderWhitelistInfo = async (thePoolz: IThePoolzInterface): Promise<IWhitelistInfo> => {
  try {
    
    const whitelistAddress = await thePoolz.multiSenderContract?.contract.methods.WhiteListAddress().call();
    const whitelistId = await thePoolz.multiSenderContract?.contract.methods.WhiteListId().call();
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

export const fetchWhitelistAllowance = async (thePoolz: IThePoolzInterface, whitelistAddress: string, userAccount: string, whitelistId: string): Promise<BigNumber> => {
  try {
    if(thePoolz.CWhiteList?.address !== whitelistAddress) {
      throw new Error("Different Whitelist Addresses found on-chain and config")
    }
    const allowance = await thePoolz.CWhiteList?.contract.methods.Check(userAccount, whitelistId).call();
    return new BigNumber(allowance);
  } catch (error) {
    console.log(error)
    throw new Error(
      "Failed to fetch whitelist allowance. Make sure you are connected to the correct network."
    );
  }
}

export const fetchFeeTokenData = async (thePoolz: IThePoolzInterface): Promise<IERC20Info> => {
  try {
    const feeTokenAddress = await thePoolz.multiSenderContract?.contract.methods.FeeToken().call();
    return await fetchTokenData(thePoolz, feeTokenAddress);
  } catch (error) {
    console.log(error)
    throw new Error(
      "Failed to fetch fee token data. Make sure you are connected to the correct network."
    );
  }
}

export const fetchMsFee = async (thePoolz: IThePoolzInterface): Promise<BigNumber> => {
  try {
    const fee = await thePoolz.multiSenderContract?.contract.methods.Fee().call();
    return new BigNumber(fee);
  } catch (error) {
    console.log(error)
    throw new Error(
      "Failed to fetch fee. Make sure you are connected to the correct network."
    );
  }
}

export const fetchMsUserLimit = async (thePoolz: IThePoolzInterface): Promise<BigNumber> => {
  try {
    const userLimit = await thePoolz.multiSenderContract?.contract.methods.UserLimit().call();
    return new BigNumber(userLimit);
  } catch (error) {
    console.log(error)
    throw new Error(
      "Failed to fetch user limit. Make sure you are connected to the correct network."
    );
  }
}


export const MultiSend = async (
  thePoolz: IThePoolzInterface,
  tokenAddress: string,
  recipients: string[],
  amounts: BigNumber[],
  senderAccount: string,
  {value}: {value?: string}
) => {
  const stringAmounts = amounts.map((amount) => amount.toString(10));
  const tx = await thePoolz.multiSenderContract?.contract.methods
    .MultiSendERC20(tokenAddress, recipients, stringAmounts)
    .send({ from: senderAccount, value: value});
  return tx;
}

export const truncateAddress = (address: string) => `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;