import { useDaoSenderHistory } from "@poolzfinance/api4";
import { useEffect, useState } from "react";
import { toHumanNumber, truncateAddress } from "../utils/utils";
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
          <div className="grid grid-cols-5 bg-slate-950 py-2 border-t border-l border-r border-sky-900 rounded-t-2xl">
            <div className="text-center">TxHash</div>
            <div className="text-center">Network</div>
            <div className="text-center">Token</div>
            <div className="text-center">Total Tokens</div>
            <div className="text-center">Receivers</div>
          </div>
          <div className="bg-slate-800 rounded-b-2xl flex flex-col justify-center gap-y-2 border border-sky-900">
            {history?.daoSenderHistory.items.map((item: any) => {
              const { TxHash, Token, TotalAmount, UserCount, ChainId } = item;
              return (
                <div className="grid grid-cols-5 p-1" key={item.TxHash}>
                  <div className="text-center">
                    <a
                      href={chainToExplorer.get(ChainId) + `/tx/${TxHash}`}
                      target="_blank"
                      className="underline"
                    >
                      {truncateAddress(TxHash, 6)}
                    </a>
                  </div>
                  <div className="text-center">{ChainId}</div>
                  <div className="text-center">
                    <a href={chainToExplorer.get(ChainId) + `/token/${Token}`}
                      target="_blank"
                      className="underline"
                    >
                      {truncateAddress(Token)}
                    </a>
                  </div>
                  <div className="text-center pr-6">{toHumanNumber(new BigNumber(TotalAmount), 0, 0)}</div>
                  <div className="text-center">{UserCount}</div>
                </div>
              );
            })}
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
