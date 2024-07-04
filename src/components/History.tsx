import { useDaoSenderHistory } from "@poolzfinance/api4";
import React, { useEffect, useState } from "react";
import { toHumanNumber, truncateAddress } from "../utils/utils";
import { useThePoolz } from "@poolzfinance/reacthelper";
import BigNumber from "bignumber.js";
import Spinner from "../utils/Spinner";
import EthIcon from "../assets/chainIcons/ethereum.svg"
import BscIcon from "../assets/chainIcons/BscLogo.svg"
import PolygonIcon from "../assets/chainIcons/polygon-matic-logo-1.png"

const Icons: {[key: number]: string} = {
  1: EthIcon,
  56: BscIcon,
  137: PolygonIcon,
  97: BscIcon
}

export const History = () => {
  const [page, setPage] = useState(1);
  const [chainToExplorer, setChainToExplorer] = useState<Map<number, string>>(
    new Map()
  );
  const { data: history, loading } = useDaoSenderHistory(page);
  const thePoolz = useThePoolz();
  console.log(chainToExplorer);

  useEffect(() => {
    if (!history) return;
    if (loading) return;
    const getExplorers = async () => {
      history.daoSenderHistory.items.forEach(async (item: any) => {
        if (chainToExplorer.has(item.ChainId)) return;
        const chainInfo = await thePoolz.getChaincoinInfo(item.ChainId);
        const explorers = chainInfo?.explorers;
        if (!explorers) return;
        const url = explorers[0]?.url;
        const newMap = new Map(chainToExplorer);
        newMap.set(item.ChainId, url);
        setChainToExplorer(newMap);
      });
    };
    getExplorers();
  }, [history]);

  const getTokenAmount = (amount: string) => {
    const amt = toHumanNumber(new BigNumber(amount), 0, 0)
    if(amt === '0') return '<0.1'
    return amt
  }

  return (
    <div className="mx-auto w-10/12 lg:w-8/12 2xl:w-6/12 bg-slate-900 rounded-2xl px-4 py-6 mt-8 ">
      <div className="text-xl mb-4 ml-2">Recent Transactions</div>
      {
        loading ? 
        <div className="w-full flex justify-center items-center">
          <Spinner isLoading={loading} isBig />
        </div>
        :
        <div className="w-full">
          <div className="grid grid-cols-4 bg-slate-950 py-2 px-8 text-lg border-t border-l border-r border-sky-900 rounded-t-2xl">
            <div className="text-center">No. of Transactions</div>
            <div className="text-center">TxHash</div>
            <div className="text-center">Token</div>
            <div className="text-center">Total Tokens</div>
          </div>
          <div className="grid grid-cols-4 justify-evenly gap-x-4 gap-y-4 text-lg px-8 py-2 items-center bg-slate-800 rounded-b-2xl border border-sky-900">
            {
              history?.daoSenderHistory.items.map((item: any, index: number) => {
                const { TxHash, Token, TotalAmount, UserCount, ChainId } = item
                return (
                  <React.Fragment key={TxHash}>
                    <div className="text-center ml-4">{UserCount}</div>
                    <div className="grid grid-cols-[1fr_6fr] gap-x-2 mx-auto justify-center items-center   rounded px-8">
                      <div className="h-6 w-6 flex justify-center items-center" >
                        <img src={Icons[ChainId] || ""} alt="" className="h-6" />
                      </div>
                      <a href={chainToExplorer.get(ChainId) + `/tx/${TxHash}`} target="_blank" className="underline  text-left">{truncateAddress(TxHash, 5)}</a>
                    </div>
                    <div className="text-center">
                      <a href={chainToExplorer.get(ChainId) + `/token/${Token}`} target="_blank" className="underline">{truncateAddress(Token)}</a>
                    </div>
                    <div className="text-center  pr-6">{getTokenAmount(TotalAmount)}</div>
                  </React.Fragment>
                )
              })
            }
          </div>
        </div>
      }
      <div className="w-full flex justify-center items-center h-8 gap-x-4 mt-6">
        <button
          disabled={page === 1}
          className="bg-slate-950 text-white px-2 py-1 rounded-md disabled:cursor-not-allowed disabled:text-neutral-500"
          onClick={() => setPage((prev) => prev - 1)}
        >
          <svg  fill="none" strokeWidth={1.5} className="w-6 h-6" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="m18.75 4.5-7.5 7.5 7.5 7.5m-6-15L5.25 12l7.5 7.5" />
          </svg>
        </button>
        <button
          disabled={history?.daoSenderHistory.totalPages === page}
          className={`bg-slate-950 text-white px-2 py-1 rounded-md disabled:cursor-not-allowed disabled:text-neutral-500`}
          onClick={() => setPage((prev) => prev + 1)}
        >
          <svg fill="none" strokeWidth={1.5} className="w-6 h-6" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="m5.25 4.5 7.5 7.5-7.5 7.5m6-15 7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>
    </div>
  );
};
