import { IRow } from "@poolzfinance/csvhandler";
import { IERC20Info, useThePoolz } from "@poolzfinance/reacthelper";
import BigNumber from "bignumber.js";
import { MultiSend, ercMethods, ethMethods, getValueToSend } from "../utils/MSv2Utils";
import { useEffect, useMemo, useState } from "react";
import { toHumanNumber } from "../utils/utils";
import CopyIcon from "../assets/CopyIcon.svg";
import Tick from "../assets/tick.svg";
import Spinner from "../utils/Spinner";
import CSVDownloader from "./CSVDownloader";

interface IMultisendStageProps {
  token: IERC20Info | null;
  feeToken?: IERC20Info;
  credits: BigNumber;
  fee: BigNumber;
  rows: IRow[];
  userLimit: BigNumber;
  selectedMethod?: (typeof ethMethods)[number] | (typeof ercMethods)[number];
  show: boolean
}

const MultisendStage = ({
  token,
  feeToken,
  credits,
  fee,
  rows,
  userLimit,
  selectedMethod,
  show
}: IMultisendStageProps) => {
  const [txHashs, setTxHashs] = useState<string[]>([])
  const [isMining, setIsMining] = useState<boolean>(false)
  const [explorerUrl, setExplorerUrl] = useState<string>("")

  const thePoolz = useThePoolz()
  const { account: address } = thePoolz

  const numOfTxs = useMemo(() => Math.ceil(rows.length / userLimit.toNumber()), [rows.length, userLimit])
  const nextTxIndex = useMemo(() => txHashs.length + 1, [txHashs])

  useEffect(() => {
    const setExplorer = async () => {
      if (!thePoolz) return
      const chainInfo = await thePoolz.getChaincoinInfo()
      const explorers = chainInfo?.explorers
      if(!explorers) return
      setExplorerUrl(explorers[0]?.url || '')
    }
    setExplorer()
  }, [thePoolz])

  const getRowsByIndex = (index: number, userLimit: BigNumber) => {
    const startIndex = userLimit.multipliedBy(index - 1).toNumber()
    const endIndex = userLimit.multipliedBy(index).toNumber()
    return rows.slice(startIndex, endIndex)
  }

  const getTotalOfRowsByIndex = (index: number, userLimit: BigNumber) => {
    const rowsRange: IRow[] = getRowsByIndex(index, userLimit)
    return rowsRange.reduce((acc, row) => acc.plus(row.amount), new BigNumber(0))
  }

  const getMainDisplay = () => {
    if(nextTxIndex > numOfTxs) return (
      <div className="w-full h-56 flex-col justify-start items-center gap-6 inline-flex">
        <div className="w-36 h-36">
          <div className="w-36 h-36 flex justify-center items-center bg-slate-800 rounded-full">
            <img src={Tick} alt="" />
          </div>
        </div>
        <div className="flex-col justify-start items-center gap-3 flex">
          <div className="w-72 text-center text-white text-2xl">Congratulation!</div>
          <div className="text-center text-neutral-400 text-base ">You have successfully finished your multisend.  {nextTxIndex - 1} of  {numOfTxs}</div>
        </div>
      </div>
    )
    if(isMining) return (
      <div className="w-full flex justify-center items-center">
        <Spinner isBig={true} />
      </div>
    )
    return (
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
          } catch (error) {
            console.log(error)
          } finally {
            setIsMining(false)
          }
        }}
      >
        Send {toHumanNumber(getTotalOfRowsByIndex(nextTxIndex, userLimit), token?.decimals, 4)} {token?.symbol} to {getRowsByIndex(nextTxIndex, userLimit).length} addresses {nextTxIndex}/{numOfTxs}
      </button>
    )
  }

  return (
    <div className={`${show ? "block" : "hidden"}`}>
      {getMainDisplay()}
      {!!txHashs.length && <div className="mt-4 text-white text-lg">Multisend transactions</div>}
      <div className="flex flex-col justify-center gap-y-2">
        {
          txHashs.map((txHash, index) => (
            <div key={txHash} className="text-neutral-400 text-lg ">
              <div className="flex items-center justify-between">
                <div className="flex gap-x-2">
                  <div>{index + 1}.</div>
                  <a href={explorerUrl + `/tx/${txHash}`} target="_blank" className="underline italic">{txHash}</a>
                </div>
                <div className="flex flex-row items-center justify-center gap-x-3">
                  <CSVDownloader
                    data={getRowsByIndex(index + 1, userLimit).map(row => [row.address, toHumanNumber(row.amount, token?.decimals)])}
                    fileName={`multisend-tx-${index + 1}.csv`}
                    headers={["Address", "Amount"]}
                    className="cursor-pointer inline active:scale-90 hover:scale-110"
                  >
                    <svg fill="currentColor" className="w-7 h-7" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <path clipRule="evenodd" fillRule="evenodd" d="M5.625 1.5H9a3.75 3.75 0 0 1 3.75 3.75v1.875c0 1.036.84 1.875 1.875 1.875H16.5a3.75 3.75 0 0 1 3.75 3.75v7.875c0 1.035-.84 1.875-1.875 1.875H5.625a1.875 1.875 0 0 1-1.875-1.875V3.375c0-1.036.84-1.875 1.875-1.875Zm5.845 17.03a.75.75 0 0 0 1.06 0l3-3a.75.75 0 1 0-1.06-1.06l-1.72 1.72V12a.75.75 0 0 0-1.5 0v4.19l-1.72-1.72a.75.75 0 0 0-1.06 1.06l3 3Z" />
                      <path d="M14.25 5.25a5.23 5.23 0 0 0-1.279-3.434 9.768 9.768 0 0 1 6.963 6.963A5.23 5.23 0 0 0 16.5 7.5h-1.875a.375.375 0 0 1-.375-.375V5.25Z" />
                    </svg>
                  </CSVDownloader>
                  <button
                    title="Copy TxHash"
                    onClick={() => {
                      navigator.clipboard.writeText(txHash)
                    }}
                    className="mb-1"
                  >
                    <img src={CopyIcon} className="inline active:scale-90 hover:scale-110" alt="copyIcon" />
                  </button>
                </div>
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