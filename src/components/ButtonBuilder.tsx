import BigNumber from "bignumber.js";
import { IWhitelistInfo } from "../pages/Home";
import {
  MultiSend,
  fetchMsUserLimit,
  fetchTokenAllowance,
  sendMaxApproval,
  toHumanNumber,
  zeroAdddress,
} from "../utils/utils";
import { useEffect, useState } from "react";
import Spinner from "../utils/Spinner";
import TxButton from "./TxButton";
import { IRow } from "@poolzfinance/csvhandler";
import { IERC20Info, useThePoolz } from "@poolzfinance/reacthelper";

export interface IButtonBuilderProps {
  rows: IRow[];
  token: IERC20Info | null;
  totalAmount: BigNumber;
  tokenBalance: BigNumber | null;
  feeToken?: IERC20Info;
  fee: BigNumber;
  feeBalance: BigNumber;
  credits: BigNumber;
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
  whitelist
}: IButtonBuilderProps) => {
  const [tokenAllowance, setTokenAllowance] = useState<BigNumber>(new BigNumber(0));
  const [feeTokenAllowance, setFeeTokenAllowance] = useState<BigNumber>(new BigNumber(0));
  const [userLimit, setUserLimit] = useState<BigNumber>(new BigNumber(0));
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [txReceipts, setTxReceipts] = useState(new Map<number, string>());
  const thePoolz = useThePoolz();
  const { account: address } = thePoolz;

  useEffect(() => {
    // console.log("####")
    getUserLimit()
    getTokenAllowance(token).then((allowance) => {
      setTokenAllowance(new BigNumber(allowance ? allowance : 0))
    })
    getTokenAllowance(feeToken).then((allowance) => {
      setFeeTokenAllowance(new BigNumber(allowance ? allowance : 0))
    })
  }, [feeToken, token, thePoolz]);

  const getUserLimit = async () => {
    if (!thePoolz) return;
    const limit = await fetchMsUserLimit(thePoolz)
    // console.log(limit)
    setUserLimit(limit)
  }

  const getTokenAllowance = async (tokenData?: IERC20Info | null) => {
    if (!tokenData) return;
    if (!address) return;
    if (!thePoolz.multiSenderContract?.address) return;
    if (tokenData.address === zeroAdddress) return
    const allowance = await fetchTokenAllowance(
      thePoolz,
      tokenData.address,
      address,
      thePoolz.multiSenderContract.address
    );
    // console.log(allowance.toString())
    return allowance
  }

  const handleTokenApproval = async (tokenData?: IERC20Info | null) => {
    if (!tokenData) return;
    if (!address) return;
    if (!thePoolz.multiSenderContract?.address) return;
    try {
      setIsLoading(true);
      await sendMaxApproval(
        thePoolz,
        tokenData.address,
        address,
        thePoolz.multiSenderContract.address
      );
      setIsLoading(false);
    } catch (error) {
      console.log(error);
      setIsLoading(false);
    }
  };

  const multiSendIndex = async (index: number) => {
    console.log("multisending")
    if (!token) return;
    if (!address) return;
    setIsLoading(true);
    const rowsOfIndex: IRow[] = getRowsByIndex(rows, index, userLimit.toNumber())
    const feeToPay = fee.minus(credits).isNegative() ? new BigNumber(0) : fee.minus(credits);
    await MultiSend(
      thePoolz,
      token.address,
      rowsOfIndex.map((row) => row.address),
      rowsOfIndex.map((row) => row.amount),
      address,
      {value: feeToken?.address === zeroAdddress ? feeToPay.toFixed(0) : "0"}
    );
    // setTxReceipts((old) => {
    //   if(!tx) return old;
    //   const newMap = new Map(old);
    //   newMap.set(index, tx.transactionHash);
    //   return newMap;
    // })
    setIsLoading(false);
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
      <div className="flex flex-col space-y-5 w-full" data-testid="buttons-container">
        {
         buttonsArray.map((buttonNumber) => {
          const rowsOfIndex: IRow[] = getRowsByIndex(rows, buttonNumber, userLimit.toNumber())
          const totalAmount = rowsOfIndex.reduce((acc, row) => acc.plus(row.amount), new BigNumber(0))
          return (
            <div key={buttonNumber}>
              <TxButton
                asyncTask={async () => {
                  try {
                    console.log("&&&&&&&&")
                    await multiSendIndex(buttonNumber)
                    return true
                  } catch (error) {
                    console.log(error)
                  }
                }}
                overrideStyles="main-button relative"
              >
                {`Send ${toHumanNumber(totalAmount)} ${token?.symbol} to ${rowsOfIndex.length} Addresses`} {`${buttonNumber}/${numberOfButtons}`}
              </TxButton>
              {
                txReceipts.has(buttonNumber) && 
                <div className="text-gray-600 flex flex-row justify-start space-x-8">
                  <span>{txReceipts.get(buttonNumber)}</span>
                  <button 
                    className="text-gray-700"
                    onClick={() => {
                      navigator.clipboard.writeText(txReceipts.get(buttonNumber) ?? "");
                    }}
                  >
                    📋
                  </button>
                </div>
              }
            </div>
          )
        })
        }
      </div>
    )
  };

  return <div className="flex justify-center mt-10 mb-32">{getButton()}</div>;
};

export default ButtonBuilder;
