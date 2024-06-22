import { IRow } from "@poolzfinance/csvhandler";
import { IERC20Info, useThePoolz } from "@poolzfinance/reacthelper";
import BigNumber from "bignumber.js";
import { MultiSend, ercMethods, ethMethods, getValueToSend } from "../utils/MSv2Utils";
import { useMemo, useState } from "react";
import { toHumanNumber } from "../utils/utils";
import CopyIcon from "../assets/CopyIcon.svg";
import Spinner from "../utils/Spinner";

interface IMultisendStageProps {
  token: IERC20Info | null;
  feeToken?: IERC20Info;
  credits: BigNumber;
  fee: BigNumber;
  rows: IRow[];
  userLimit: BigNumber;
  selectedMethod?: (typeof ethMethods)[number] | (typeof ercMethods)[number];
}

const MultisendStage = ({
  token,
  feeToken,
  credits,
  fee,
  rows,
  userLimit,
  selectedMethod,
}: IMultisendStageProps) => {
  const [nextTxIndex, setNextTxIndex] = useState<number>(1)
  const [txHashs, setTxHashs] = useState<string[]>([])
  const [isMining, setIsMining] = useState<boolean>(false)

  const thePoolz = useThePoolz()
  const { account: address } = thePoolz

  const numOfTxs = useMemo(() => Math.ceil(rows.length / userLimit.toNumber()), [rows.length, userLimit])

  const getRowsByIndex = (index: number, userLimit: BigNumber) => {
    const startIndex = userLimit.multipliedBy(index - 1).toNumber()
    const endIndex = userLimit.multipliedBy(index).toNumber()
    return rows.slice(startIndex, endIndex)
  }

  const getTotalOfRowsByIndex = (index: number, userLimit: BigNumber) => {
    const rowsRange: IRow[] = getRowsByIndex(index, userLimit)
    return rowsRange.reduce((acc, row) => acc.plus(row.amount), new BigNumber(0))
  }

  return (
    <div>
      {
        isMining ? 
        <div className="w-full flex justify-center items-center">
          <Spinner isLoading={isMining} isBig={true} />
        </div> :
        <button
          className="w-full mt-5 px-5 py-3.5 bg-blue-600 rounded-md text-center text-white text-2xl cursor-pointer hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400 disabled:hover:bg-gray-400"
          onClick={async () => {
            if (!token) return;
            if (!address) return;
            if (!selectedMethod) return;
            if (!feeToken) return;
            try {
              setIsMining(true)
              const rowsRange: IRow[] = getRowsByIndex(nextTxIndex, userLimit)
              const value = getValueToSend({rowsRange, token, feeToken, feeAmount: fee, credits})
              const tx = await MultiSend(
                thePoolz,
                address,
                token,
                selectedMethod,
                rowsRange,
                value
              )
              setTxHashs(old => [...old, tx.transactionHash])
              setNextTxIndex(old => old++)
            } catch (error) {
              console.log(error)
            } finally {
              setIsMining(false)
            }
          }}
        >
          Send {toHumanNumber(getTotalOfRowsByIndex(nextTxIndex, userLimit), token?.decimals, 4)} {token?.symbol} to {getRowsByIndex(nextTxIndex, userLimit).length} addresses {nextTxIndex}/{numOfTxs}
        </button>
      }
      {!!txHashs.length && <div className="mt-4 text-white text-lg">Multisend transactions</div>}
      <div className="flex flex-col justify-center gap-y-2">
        {
          txHashs.map((txHash, index) => (
            <div key={index} className="text-neutral-400 text-lg ">
              <div className="flex items-center justify-between">
                <div className="flex gap-x-2">
                  <div>{index + 1}.</div>
                  <div>{txHash}</div>
                </div>
                <img src={CopyIcon} className="inline " />
              </div>
              {index < numOfTxs - 1 && <div className="w-full h-px border border-slate-800 mt-2"></div>}
            </div>
          ))
        }
      </div>
    </div> 
  )
}

export default MultisendStage