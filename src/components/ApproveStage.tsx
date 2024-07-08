import {
  IERC20Info,
  UINT_MINUS_ONE,
  useThePoolz,
} from "@poolzfinance/reacthelper";
import React, { useEffect, useMemo, useState } from "react";
import { IRow, useRowsTotal } from "@poolzfinance/csvhandler";
import { ercMethods, ethMethods, runEstimation } from "../utils/MSv2Utils";
import BigNumber from "bignumber.js";
import {
  fetchTokenAllowance,
  toHumanNumber,
  zeroAdddress,
} from "../utils/utils";
import Spinner from "../utils/Spinner";
import TxButton from "./TxButton";
import InfoIcon from "../assets/InfoIcon";

interface IApproveStageProps {
  token: IERC20Info | null;
  feeToken?: IERC20Info;
  credits: BigNumber;
  tokenBalance: BigNumber | null;
  fee: BigNumber;
  feeBalance: BigNumber;
  rows: IRow[];
  userLimit: BigNumber;
  setUserLimit: React.Dispatch<React.SetStateAction<BigNumber>>
  selectedMethod?: (typeof ethMethods)[number] | (typeof ercMethods)[number];
  setSelectedMethod: React.Dispatch<React.SetStateAction<(typeof ethMethods)[number] | (typeof ercMethods)[number] | undefined>>;
  goToMultisend: () => void;
  show: boolean;
}

const ApproveStage = ({
  token,
  feeToken,
  credits,
  tokenBalance,
  fee,
  feeBalance,
  rows,
  userLimit,
  setUserLimit,
  selectedMethod,
  setSelectedMethod,
  goToMultisend,
  show
}: IApproveStageProps) => {
  const [tokenAllowance, setTokenAllowance] = useState<BigNumber>(
    new BigNumber(0)
  );
  const [feeTokenAllowance, setFeeTokenAllowance] = useState<BigNumber>(
    new BigNumber(0)
  );

  const [status, setStatus] = useState<'tokenApprovalNeeded' | 'feeApprovalNeeded' | 'estimating' | 'allDone'>("allDone")

  const thePoolz = useThePoolz();
  const { account: address } = thePoolz;
  const totalAmount = useRowsTotal({ rows });

  const numOfTxs = useMemo(() => Math.ceil(rows.length / userLimit.toNumber()), [rows.length, userLimit]);

  useEffect(() => {
    getTokenAllowance(token).then((allowance) => {
      setTokenAllowance(new BigNumber(allowance ?? 0));
    });
  }, [token, thePoolz]);

  useEffect(() => {
    getTokenAllowance(feeToken).then((allowance) => {
      setFeeTokenAllowance(new BigNumber(allowance ?? 0));
    });
  }, [feeToken, thePoolz]);

  useEffect(() => {
    const estimate = async () => {
      if(!isReadyForEstimation()) return
      try {
        setStatus('estimating')
        const info = await runEstimation(thePoolz, {
          rowsRange: rows,
          token: token as IERC20Info,
          feeToken: feeToken as IERC20Info,
          feeAmount: fee,
          credits,
        });
        console.log(info);
        setUserLimit(new BigNumber(info.userLimit));
        setSelectedMethod(info.selectedMethod);
      } catch (error) {
        console.log(error);
      } finally {
        setStatus('allDone');
      }
    };
    estimate();
  }, [feeTokenAllowance, tokenAllowance, show]);

  const isReadyForEstimation = () => {
    if (!show) return false;
    if (selectedMethod) return false;
    if (!thePoolz) return false;
    if (!rows.length) return false;
    if (!token) return false;
    if (!feeToken) return false;
    if (isTokenInsufficient()) return false;
    if (isFeeInsufficient()) return false;
    if (isFeeApprovalNeeded()) return false;
    if (isTokenApprovalNeeded()) return false;
    return true;
  }

  const getTokenAllowance = async (tokenData?: IERC20Info | null): Promise<BigNumber | undefined> => {
    if (!tokenData) return;
    if (!address) return;
    if (!thePoolz.multiSenderV2Contract?.address) return;
    if (tokenData.address === zeroAdddress)
      return new BigNumber(UINT_MINUS_ONE);
    const allowance = await fetchTokenAllowance(
      thePoolz,
      tokenData.address,
      address,
      thePoolz.multiSenderV2Contract.address
    );
    return allowance;
  };

  const isTokenInsufficient = () => {
    return tokenBalance?.isLessThan(totalAmount);
  };

  const isFeeInsufficient = () => {
    return fee.isGreaterThan(feeBalance);
  };

  const isFeeApprovalNeeded = () => {
    if (feeToken?.address === zeroAdddress) return false;
    return fee.isGreaterThan(credits.plus(feeTokenAllowance));
  };

  const isTokenApprovalNeeded = () => {
    if (token?.address === zeroAdddress) return false;
    return totalAmount.isGreaterThan(tokenAllowance);
  };

  const getButton = () => {
    if(isTokenInsufficient()) {
      return (
        <button
            disabled={true}
            className="w-full mt-5 px-5 py-3.5 bg-blue-600 rounded-md text-center text-white text-2xl cursor-pointer hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400 disabled:hover:bg-gray-400"
            onClick={goToMultisend}
          >
          Insufficient {token?.symbol} balance
        </button>
      )
    }
    if(isFeeInsufficient()) {
      return (
        <button
            disabled={true}
            className="w-full mt-5 px-5 py-3.5 bg-blue-600 rounded-md text-center text-white text-2xl cursor-pointer hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400 disabled:hover:bg-gray-400"
            onClick={goToMultisend}
          >
          Insufficient {feeToken?.symbol} balance
        </button>
      )
    }
    if(isTokenApprovalNeeded()) {
      return (
        <TxButton
          key="token-approval"
          asyncTask={async () => {
            if (!token) return;
            if (!address) return;
            if (!thePoolz.multiSenderV2Contract?.address) return;
            if (token.address === zeroAdddress) return;
            try {
              await thePoolz.ERC20Approve(token.address, address, thePoolz.multiSenderV2Contract.address, UINT_MINUS_ONE);
              const allowance = await getTokenAllowance(token)
              setTokenAllowance(new BigNumber(allowance ?? 0));
            } catch (error) {
              console.log(error);
            }
          }}
        >
          Approve {token?.symbol || ''}
        </TxButton>
      )
    }
    if(isFeeApprovalNeeded()) {
      return (
        <TxButton
          key="fee-approval"
          asyncTask={async () => {
            if (!feeToken) return;
            if (!address) return;
            if (!thePoolz.multiSenderV2Contract?.address) return;
            if (feeToken.address === zeroAdddress) return;
            try {
              await thePoolz.ERC20Approve(feeToken.address, address, thePoolz.multiSenderV2Contract.address, UINT_MINUS_ONE);
              const allowance = await getTokenAllowance(feeToken)
              setFeeTokenAllowance(new BigNumber(allowance ?? 0));
            } catch (error) {
              console.log(error);
            }
          }}
        >
          Approve {feeToken?.symbol || ''} to Pay Fees
        </TxButton>
      )
    }
    return (
      <button
        disabled={!userLimit || !selectedMethod || status !== 'allDone'}
        className="w-full mt-5 px-5 py-3.5 bg-blue-600 rounded-md text-center text-white text-2xl cursor-pointer hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400 disabled:hover:bg-gray-400"
        onClick={goToMultisend}
      >
          Next
      </button>
    )
  }

  return (
    <div className={`flex flex-col items-center justify-center gap-y-8 ${show ? "block" : "hidden"}`}>
      <div className="w-full h-auto flex flex-row flex-wrap  items-center justify-center gap-x-8 gap-y-4">
        <div className="w-80 h-28 flex flex-col justify-center items-center space-y-2 bg-gray-900 rounded-lg border border-slate-800">
          <div className="text-neutral-400 text-lg">
            Total <span className="font-semibold italic">{token?.symbol}</span>{" "} to send
          </div>
          <div className="text-white text-3xl">
            {toHumanNumber(totalAmount, token?.decimals, 4)} {token?.symbol}
          </div>
        </div>
        <div className="w-80 h-28 flex flex-col justify-center items-center space-y-2 bg-gray-900 rounded-lg border border-slate-800">
          <div className="text-neutral-400 text-lg">Total Recipients</div>
          <div className="text-white text-3xl">{rows.length}</div>
        </div>
        <div className="w-80 h-28 flex flex-col justify-center items-center space-y-2 bg-gray-900 rounded-lg border border-slate-800">
          <div className="text-neutral-400 text-lg">Fee per Transaction</div>
          <div className="text-white text-3xl">
            {toHumanNumber(fee, feeToken?.decimals, 4)} {feeToken?.symbol} / Tx
          </div>
        </div>
        <div className="w-80 h-28 flex flex-col justify-center items-center space-y-2 bg-gray-900 rounded-lg border border-slate-800">
          <div className="text-neutral-400 text-lg">Your Credits</div>
          <div className="text-white text-3xl">
            {toHumanNumber(credits, feeToken?.decimals)} {feeToken?.symbol}
          </div>
        </div>
      </div>
      <div className="w-full h-auto flex flex-row flex-wrap  items-center justify-center gap-x-8 gap-y-4">
        <div className="w-80 h-28 flex flex-col justify-center items-center space-y-2 bg-gray-900 rounded-lg border border-slate-800">
          <div className="text-neutral-400 text-lg">
            Transactions Needed
          </div>
          {
            isReadyForEstimation() || selectedMethod ?
            <div className="text-white text-3xl">
              {status === 'estimating' ? <Spinner /> : numOfTxs}
            </div> :
            <div className="p-2 text-white text-lg border border-neutral-700 rounded-xl">
              <div className="flex justify-between items-center text-gray-400 gap-x-2">
                <InfoIcon className="w-7 h-7" />
                <div>
                  Please Approve
                </div>
              </div>
            </div>
          }
        </div>
        <div className="w-80 h-28 flex flex-col justify-center items-center space-y-2 bg-gray-900 rounded-lg border border-slate-800">
          <div className="text-neutral-400 text-lg">
            Total Fee for {numOfTxs} Transactions
          </div>
          {
            isReadyForEstimation() || selectedMethod ?
            <div className="text-white text-3xl">
              {status === 'estimating' ?  <Spinner /> : toHumanNumber(fee.multipliedBy(numOfTxs), feeToken?.decimals, 4) + ' ' + feeToken?.symbol} 
            </div> :
            <div className="p-2 text-white text-lg border border-neutral-700 rounded-xl">
              <div className="flex justify-between items-center text-gray-400 gap-x-2">
                <InfoIcon className="w-7 h-7" />
                <div>
                  Please Approve
                </div>
              </div>
            </div>
          }
        </div>
      </div>
      {getButton()}
    </div>
  );
};

export default ApproveStage;
