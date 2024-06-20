import { IERC20Info, useThePoolz } from "@poolzfinance/reacthelper";
import { useEffect, useState } from "react";
import { IRow, useRowsTotal } from "@poolzfinance/csvhandler";
import { ercMethods, ethMethods, runEstimation } from "../utils/MSv2Utils";
import BigNumber from "bignumber.js";
import { zeroAdddress } from "../utils/utils";

interface IApproveStageProps {
  token: IERC20Info | null
  feeToken?: IERC20Info
  credits: BigNumber
  tokenBalance: BigNumber | null
  fee: BigNumber;
  feeBalance: BigNumber
  rows: IRow[]
}

const ApproveStage = ({
  token,
  feeToken,
  credits,
  tokenBalance,
  fee,
  feeBalance,
  rows
}: IApproveStageProps) => {
  const [userLimit, setUserLimit] = useState<BigNumber>(new BigNumber(10000000));
  const [tokenAllowance, setTokenAllowance] = useState<BigNumber>(new BigNumber(0));
  const [feeTokenAllowance, setFeeTokenAllowance] = useState<BigNumber>(new BigNumber(0));
  const [selectedMethod, setSelectedMethod] = useState<typeof ethMethods[number] | typeof ercMethods[number]>();
  const [isEstimating, setIsEstimating] = useState<boolean>(false);
  
  const thePoolz = useThePoolz();
  const totalAmount = useRowsTotal({ rows });

  useEffect(() => {
    estimate()
  }, [])

  const estimate = async () => {
    if (!thePoolz) return;
    if (!rows.length) return;
    if (!token) return;
    if (!feeToken) return;
    // if (txReceipts.size > 0) return;
    // if ([...miningStatus.values()].some((status) => status)) return;
    // if (isTokenInsufficient()) return;
    // if (isFeeInsufficient()) return;
    // if (isFeeApprovalNeeded()) return;
    // if (isTokenApprovalNeeded()) return;
    try {
      console.log('esitmatin')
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

  return (
    <div>Approve</div>
  );
};

export default ApproveStage;
