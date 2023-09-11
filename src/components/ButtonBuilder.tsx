import BigNumber from "bignumber.js";
import { IRow, IWhitelistInfo } from "../pages/Home";
import {
  ITokenData,
  MultiSend,
  fetchMsUserLimit,
  fetchTokenAllowance,
  sendMaxApproval,
  zeroAdddress,
} from "../utils/utils";
import { useContext, useEffect, useState } from "react";
import { Web3Context } from "../context/Web3Provider";
import IChainConfig from "../chainConfig/IChainConfig";

interface IButtonBuilderProps {
  rows: IRow[];
  token: ITokenData | null;
  totalAmount: BigNumber;
  tokenBalance: BigNumber | null;
  feeToken?: ITokenData;
  fee: BigNumber;
  feeBalance: BigNumber;
  credits: BigNumber;
  activeChain?: IChainConfig;
  whitelist?: IWhitelistInfo
}

const Spinner = ({isLoading}: {isLoading: boolean}) => {
  if (!isLoading) return null
  return (
    <span className="ml-2 inline-block animate-spin rounded-full border-2 border-transparent border-t-2 border-white h-5 w-5"></span>
  )
}


const ButtonBuilder = ({
  rows,
  token,
  totalAmount,
  tokenBalance,
  feeToken,
  fee,
  feeBalance,
  credits,
  activeChain,
  whitelist
}: IButtonBuilderProps) => {
  const [tokenAllowance, setTokenAllowance] = useState<BigNumber>(new BigNumber(0));
  const [feeTokenAllowance, setFeeTokenAllowance] = useState<BigNumber>(new BigNumber(0));
  const [userLimit, setUserLimit] = useState<BigNumber>(new BigNumber(0));
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { address, web3 } = useContext(Web3Context);

  // useeffect to check if approve is needed
  useEffect(() => {
    if (!feeToken) return;
    if (!token) return;
    if (!web3) return;
    if (!activeChain) return;
    const getAllowance = async () => {
      const allowance = await fetchTokenAllowance(
        web3,
        token.address,
        address,
        activeChain.multiSenderAddress
      );
      const feeAllowance = await fetchTokenAllowance(
        web3,
        feeToken.address,
        address,
        activeChain.multiSenderAddress
      );
      setTokenAllowance(allowance);
      setFeeTokenAllowance(feeAllowance);
    };
    const getUserLimit = async () => {
      const limit = await fetchMsUserLimit(web3, activeChain.multiSenderAddress)
      setUserLimit(limit)
    }
    getUserLimit()
    getAllowance();
  }, [feeToken, token, address, activeChain]);

  const handleTokenApproval = async (token?: ITokenData | null) => {
    if (!web3) return;
    if (!token) return;
    if (!address) return;
    if (!activeChain) return;
    try {
      setIsLoading(true);
      await sendMaxApproval(
        web3,
        token.address,
        address,
        activeChain.multiSenderAddress
      );
      setIsLoading(false);
    } catch (error) {
      console.log(error);
      setIsLoading(false);
    }
  };

  const multiSendIndex = (index: number) => async () => {
    if (!web3) return;
    if (!token) return;
    if (!address) return;
    if (!activeChain) return;
    try {
      setIsLoading(true);
      const rowsOfIndex: IRow[] = getRowsByIndex(rows, index, userLimit.toNumber())
      await MultiSend(
        web3,
        activeChain.multiSenderAddress,
        token.address,
        rowsOfIndex.map((row) => row.address),
        rowsOfIndex.map((row) => row.amount),
        address,
      );
      setIsLoading(false);
    } catch (error) {
      console.log(error);
      setIsLoading(false);
    }
  }

  const getRowsByIndex = (rows: IRow[], index: number, userLimit: number) => {
    const startIndex = (index - 1) * userLimit
    const endIndex = index * userLimit
    return rows.slice(startIndex, endIndex)
  }

  const isFeeApprovalNeeded = () => {
    if (!whitelist) return false
    if (whitelist.address === zeroAdddress) return false
    if (whitelist.id === "0") return false
    return fee.isGreaterThan(credits.plus(feeTokenAllowance))
  }

  const getButton = () => {
    // debugger
    if(tokenBalance?.isLessThan(totalAmount)) {
      return (
        <button className="main-button" disabled>
          Insufficient {token?.symbol} Balance
        </button>
      )
    }

    if(fee.isGreaterThan(credits.plus(feeBalance)) ) {
      return (
        <button className="main-button" disabled>
          Insufficient {feeToken?.symbol} Balance to Pay Fee
        </button>
      )
    }

    if(isFeeApprovalNeeded()){
      return (
        <button className="main-button" onClick={() => handleTokenApproval(feeToken)} >
          Approve {feeToken?.symbol} to Pay Fee
          <Spinner isLoading={isLoading} />
        </button>
      );
    }

    if (tokenAllowance.isLessThan(totalAmount)) {
      return (
        <button className="main-button" onClick={() => handleTokenApproval(token)} >
          Approve {token?.symbol}
          <Spinner isLoading={isLoading} />
        </button>
      );
    }
    
    const numberOfButtons = Math.ceil(rows.length / userLimit.toNumber())
    const buttonsArray = Array.from({ length: numberOfButtons }, (_, index) => index + 1)

    return (
      <div className="flex flex-col space-y-5">
        {
          buttonsArray.map((buttonNumber) => {
            return (
              <button className="main-button" key={buttonNumber} onClick={multiSendIndex(buttonNumber)}>
                Send {buttonNumber} of {numberOfButtons} Transactions
              </button>
            )
          })
        }
      </div>
    )
  };

  return <div className="flex justify-center mt-10 mb-32">{getButton()}</div>;
};

export default ButtonBuilder;
