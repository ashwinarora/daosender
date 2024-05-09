import BigNumber from "bignumber.js";
import {
  fetchTokenAllowance,
  sendMaxApproval,
  zeroAdddress,
} from "../utils/utils";
import { useEffect, useState } from "react";
import Spinner from "../utils/Spinner";
import { IRow } from "@poolzfinance/csvhandler";
import { IERC20Info, UINT_MINUS_ONE, useThePoolz } from "@poolzfinance/reacthelper";
import { ercMethods, ethMethods, runEstimation } from "../utils/MSv2Utils";
import SenderButtons from "./SenderButtons";

export interface IButtonBuilderProps {
  rows: IRow[];
  token: IERC20Info | null;
  totalAmount: BigNumber;
  tokenBalance: BigNumber | null;
  feeToken?: IERC20Info;
  fee: BigNumber;
  feeBalance: BigNumber;
  credits: BigNumber;
  setNumberOfTxs: React.Dispatch<React.SetStateAction<number>>;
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
  setNumberOfTxs
}: IButtonBuilderProps) => {
  const [tokenAllowance, setTokenAllowance] = useState<BigNumber>(new BigNumber(0));
  const [feeTokenAllowance, setFeeTokenAllowance] = useState<BigNumber>(new BigNumber(0));
  const [userLimit, setUserLimit] = useState<BigNumber>(new BigNumber(10000000));
  const [isApproving, setIsApproving] = useState<boolean>(false);
  const [txReceipts, setTxReceipts] = useState(new Map<number, string>());
  const [miningStatus, setMiningStatus] = useState(new Map<number, boolean>());
  const [selectedMethod, setSelectedMethod] = useState<typeof ethMethods[number] | typeof ercMethods[number]>();
  const [isEstimating, setIsEstimating] = useState<boolean>(false);
  const thePoolz = useThePoolz();
  const { account: address } = thePoolz;

  useEffect(() => {
    getTokenAllowance(token).then((allowance) => {
      setTokenAllowance(new BigNumber(allowance ? allowance : 0))
    })
    getTokenAllowance(feeToken).then((allowance) => {
      setFeeTokenAllowance(new BigNumber(allowance ? allowance : 0))
    })
  }, [feeToken, token, thePoolz]);

  useEffect(() => {
    setNumberOfTxs(Math.ceil(rows.length / userLimit.toNumber()))
  }, [rows.length, userLimit])

  useEffect(() => {
    setSelectedMethod(undefined) // need to estimate again
  }, [totalAmount, token, feeTokenAllowance, tokenAllowance])

  const estimate = async () => {
    if (!thePoolz) return;
    if (!rows.length) return;
    if (!token) return;
    if (!feeToken) return;
    if (txReceipts.size > 0) return;
    if ([...miningStatus.values()].some((status) => status)) return;
    if (isTokenInsufficient()) return;
    if (isFeeInsufficient()) return;
    if (isFeeApprovalNeeded()) return;
    if (isTokenApprovalNeeded()) return;
    try {
      setIsEstimating(true)
      const info = await runEstimation(thePoolz, {rowsRange: rows, token, feeToken, feeAmount: fee, credits})
      console.log(info)
      setUserLimit(new BigNumber(info.userLimit))
      setSelectedMethod(info.selectedMethod)
    } catch (error) {
      console.log(error)
    } finally {
      setIsEstimating(false)
    }
  }

  const getTokenAllowance = async (tokenData?: IERC20Info | null) => {
    if (!tokenData) return;
    if (!address) return;
    if (!thePoolz.multiSenderV2Contract?.address) return;
    if (tokenData.address === zeroAdddress) return UINT_MINUS_ONE

    const allowance = await fetchTokenAllowance(
      thePoolz,
      tokenData.address,
      address,
      thePoolz.multiSenderV2Contract.address
    );
    return allowance
  }

  const handleTokenApproval = async (tokenData?: IERC20Info | null) => {
    if (!tokenData) return;
    if (!address) return;
    if (!thePoolz.multiSenderV2Contract?.address) return;
    if (tokenData.address === zeroAdddress) return;
    try {
      setIsApproving(true);
      await sendMaxApproval(
        thePoolz,
        tokenData.address,
        address,
        thePoolz.multiSenderV2Contract.address
      );
      setIsApproving(false);
    } catch (error) {
      console.log(error);
      setIsApproving(false);
    }
  };

  const isTokenInsufficient = () => {
    return tokenBalance?.isLessThan(totalAmount)
  }

  const isFeeInsufficient = () => {
    return fee.isGreaterThan(feeBalance)
  }

  const isFeeApprovalNeeded = () => {
    if (feeToken?.address === zeroAdddress) return false
    return fee.isGreaterThan(credits.plus(feeTokenAllowance))
  }

  const isTokenApprovalNeeded = () => {
    if (token?.address === zeroAdddress) return false
    return totalAmount.isGreaterThan(tokenAllowance)
  }

  const isEstimationNeeded = () => {
    if (selectedMethod) return false
    return true
  }

  const getButton = () => {
    if (!thePoolz) return;
    if (!rows.length) return;
    if (!token) return;
    if (!feeToken) return;

    if(isTokenInsufficient()) {
      return (
        <button className="main-button" disabled>
          Insufficient {token?.symbol} Balance
        </button>
      )
    }

    if(isFeeInsufficient()) {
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
          <Spinner isLoading={isApproving} />
        </button>
      );
    }

    if (isTokenApprovalNeeded()) {
      return (
        <button className="main-button" data-testid="allowance-button" onClick={ async () => {
          await  handleTokenApproval(token)
          const allowance = await getTokenAllowance(token)
          setTokenAllowance(new BigNumber(allowance ? allowance : 0))
        }} >
          Approve {token?.symbol}
          <Spinner isLoading={isApproving} />
        </button>
      );
    }

    if (isEstimationNeeded()) {
      return (
        <button
          data-testid="estimate-button"
          className="main-button"
          onClick={estimate}
        >
          Peform Estimations
        </button>
      )
    }
    
    return <SenderButtons
      rows = {rows}
      token = {token}
      selectedMethod = {selectedMethod}
      feeToken = {feeToken}
      fee = {fee}
      credits = {credits}
      userLimit = {userLimit}
      setUserLimit = {setUserLimit}
      txReceipts = {txReceipts}
      setTxReceipts = {setTxReceipts}
      miningStatus = {miningStatus}
      setMiningStatus = {setMiningStatus}
    />
  };

  return (
    <div className="flex justify-center mt-10 mb-32">
      {
        isEstimating ?
        <Spinner isLoading={isEstimating} isBig /> :
        getButton()
      }
    </div>
  )
};

export default ButtonBuilder;