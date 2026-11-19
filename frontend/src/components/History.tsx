import { useDaoSenderHistory } from "@poolzfinance/api4";
import { useEffect, useState } from "react";
import { chainSymbol, Icons, toHumanNumber, truncateAddress } from "../utils/utils";
import { useThePoolz } from "@poolzfinance/reacthelper";
import BigNumber from "bignumber.js";
import Spinner from "../utils/Spinner";

export const History = () => {
  const [page, setPage] = useState(1);
  const [chainToExplorer, setChainToExplorer] = useState<Map<number, string>>(
    new Map()
  );
  const { data: history, loading } = useDaoSenderHistory(page);
  const thePoolz = useThePoolz();

  useEffect(() => {
    if (!history) return;
    if (loading) return;
    const getExplorers = async () => {
      const newMap = new Map(chainToExplorer);
      await Promise.all(history.daoSenderHistory.items.map(async (item: any) => {
        if (newMap.has(item.ChainId)) return;
        const chainInfo = await thePoolz.getChaincoinInfo(item.ChainId);
        const explorers = chainInfo?.explorers;
        if (!explorers) return;
        const url = explorers[0]?.url;
        newMap.set(item.ChainId, url);
      }));
      setChainToExplorer(newMap);
    };
    getExplorers();
  }, [history]);

  const getTokenAmount = (amount: string) => {
    const amt = toHumanNumber(new BigNumber(amount), 0, 0)
    if(amt === '0') return '<0.1'
    return amt
  }

  return (
    <div className="mx-auto w-10/12 lg:w-8/12 2xl:w-5/12 5xl:w-4/12 bg-stageBackground rounded-2xl px-4 py-6 mt-8 ">
      <div className="text-xl mb-4 ml-2">Recent Transactions</div>
      {
        loading ? 
        <div className="w-full flex justify-center items-center">
          <Spinner isBig />
        </div>
        :
        <div className="w-full">
          <div className="grid grid-cols-5 w-full items-center text-base bg-tableHeaderBg py-2 px-4 border-t border-l border-r border-tableBorder rounded-t-2xl">
            <div className="text-left">No. of Transactions</div>
            <div className="text-center">Network</div>
            <div className="text-center">Token</div>
            <div className="text-center">Total Tokens</div>
            <div className="text-right">TxHash</div>
          </div>
          {
            history?.daoSenderHistory.items.map((item: any, index: number) => {
              const { TxHash, Token, TotalAmount, UserCount, ChainId } = item
              const isLast = index === history.daoSenderHistory.items.length - 1
              return (
                <div key={TxHash} className={`grid grid-cols-5 justify-evenly gap-x-4 gap-y-4 text-base px-4 py-2 items-center bg-csvIndexBg  border border-tableBorder
                  ${isLast ? 'rounded-b-2xl' : ''}
                `}>
                  <div className="text-lect">{UserCount}</div>
                  <div className="w-9/12 mx-auto grid grid-cols-[1fr_2fr] bg-chainBg rounded py-2" >
                    <div className="bg-chainIconBg">
                      <img src={Icons[ChainId]} alt="" className="h-6 mx-auto " />
                    </div>
                    <div className="text-center">{chainSymbol[ChainId]}</div>
                  </div>
                  <div className="text-center">
                    <a href={chainToExplorer.get(ChainId) + `/token/${Token}`} target="_blank" className="hover:underline">{truncateAddress(Token)}</a>
                  </div>
                  <div className="text-center">{getTokenAmount(TotalAmount)}</div>
                  <a href={chainToExplorer.get(ChainId) + `/tx/${TxHash}`} target="_blank" className="hover:underline  text-right">{truncateAddress(TxHash, 3)}</a>
                </div>
              )
            })
          }
        </div>
      }
      <div className="w-full flex justify-center items-center h-8 gap-x-4 mt-6">
        <button
          disabled={page === 1}
          className="border-tableBorder border text-white px-2 py-1 rounded-md disabled:cursor-not-allowed disabled:text-neutral-500"
          onClick={() => setPage((prev) => prev - 1)}
        >
          <svg  fill="none" strokeWidth={1.5} className="w-6 h-6" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="m18.75 4.5-7.5 7.5 7.5 7.5m-6-15L5.25 12l7.5 7.5" />
          </svg>
        </button>
        <button
          disabled={history?.daoSenderHistory.totalPages === page}
          className={`border-tableBorder border text-white px-2 py-1 rounded-md disabled:cursor-not-allowed disabled:text-neutral-500`}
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
