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
import Spinner from "../utils/Spinner";
import TxButton from "./TxButton";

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

  useEffect(() => {
    getUserLimit()
    getTokenAllowance(token).then((allowance) => {
      setTokenAllowance(new BigNumber(allowance ? allowance : 0))
    })
    getTokenAllowance(feeToken).then((allowance) => {
      setFeeTokenAllowance(new BigNumber(allowance ? allowance : 0))
    })
  }, [feeToken, token, address, activeChain]);

  const getUserLimit = async () => {
    if (!web3) return;
    if (!activeChain) return;
    const limit = await fetchMsUserLimit(web3, activeChain.multiSenderAddress)
    setUserLimit(limit)
  }

  const getTokenAllowance = async (tokenData?: ITokenData | null) => {
    if (!tokenData) return;
    if (!web3) return;
    if (!activeChain) return;
    if (tokenData.address === zeroAdddress) return
    const allowance = await fetchTokenAllowance(
      web3,
      tokenData.address,
      address,
      activeChain.multiSenderAddress
    );
    return allowance
  }

  const handleTokenApproval = async (tokenData?: ITokenData | null) => {
    if (!web3) return;
    if (!tokenData) return;
    if (!address) return;
    if (!activeChain) return;
    try {
      setIsLoading(true);
      await sendMaxApproval(
        web3,
        tokenData.address,
        address,
        activeChain.multiSenderAddress
      );
      setIsLoading(false);
    } catch (error) {
      console.log(error);
      setIsLoading(false);
    }
  };

  const multiSendIndex = async (index: number) => {
    if (!web3) return;
    if (!token) return;
    if (!address) return;
    if (!activeChain) return;
    try {
      setIsLoading(true);
      const rowsOfIndex: IRow[] = getRowsByIndex(rows, index, userLimit.toNumber())
      const feeToPay = fee.minus(credits).isNegative() ? new BigNumber(0) : fee.minus(credits);
      await MultiSend(
        web3,
        activeChain.multiSenderAddress,
        token.address,
        rowsOfIndex.map((row) => row.address),
        rowsOfIndex.map((row) => row.amount),
        address,
        {value: feeToken?.address === zeroAdddress ? feeToPay.toFixed(0) : "0"}
      );
      setIsLoading(false);
    } catch (error) {
      throw error;
    }
  }

  const getRowsByIndex = (rows: IRow[], index: number, userLimit: number) => {
    const startIndex = (index - 1) * userLimit
    const endIndex = index * userLimit
    return rows.slice(startIndex, endIndex)
  }

  const isFeeApprovalNeeded = () => {
    if (feeToken?.address === zeroAdddress) return false
    if (!whitelist) return false
    if (whitelist.address === zeroAdddress) return false
    if (whitelist.id === "0") return false
    return fee.isGreaterThan(credits.plus(feeTokenAllowance))
  }

  const getButton = () => {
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
        <button className="main-button" onClick={async () => {
          await  handleTokenApproval(feeToken)
          const allowance = await getTokenAllowance(feeToken)
          setFeeTokenAllowance(new BigNumber(allowance ? allowance : 0))
        }} >
          Approve {feeToken?.symbol} to Pay Fee
          <Spinner isLoading={isLoading} />
        </button>
      );
    }

    if (tokenAllowance.isLessThan(totalAmount)) {
      return (
        <button className="main-button" onClick={ async () => {
          await  handleTokenApproval(token)
          const allowance = await getTokenAllowance(token)
          setTokenAllowance(new BigNumber(allowance ? allowance : 0))
        }} >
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
            <TxButton
              key={buttonNumber}
              asyncTask={async () => {
                try {
                  await multiSendIndex(buttonNumber)
                  return true
                } catch (error) {
                  console.log(error)
                }
              }}
              overrideStyles="main-button"
            >
              {`Send ${buttonNumber} of ${numberOfButtons} Transactions`}
            </TxButton>
          )
        })
        }
      </div>
    )
  };

  return <div className="flex justify-center mt-10 mb-32">{getButton()}</div>;
};

export default ButtonBuilder;
