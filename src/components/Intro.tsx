import { useEffect, useState } from "react";
import { Icons } from "../utils/utils";
import { useThePoolz } from "@poolzfinance/reacthelper";

const Intro = () => {
  const [chainNameMap, setChainNameMap] = useState<Map<string, string>>(new Map());
  const thePoolz = useThePoolz();

  console.log(chainNameMap)

  useEffect(() => {
    const getChainNames = async () => {
      const newMap = new Map()
      await Promise.all(Object.keys(Icons).map(async (chainId) => {
        const chainInfo = await thePoolz.getChaincoinInfo(parseInt(chainId))
        newMap.set(chainId, chainInfo?.name || '')
      }))
      setChainNameMap(newMap);
    }
    getChainNames();
  }, [thePoolz])

  return (
    <div className="w-full mt-20 mb-20 h-auto flex-col justify-start items-center gap-7 inline-flex mx-auto">
      <div className="w-full text-center text-blue-500 text-sm tracking-[0.6rem] -mb-3">DAO SENDER</div>
      <div className="flex flex-col justify-start items-center gap-4">
        <div className="w-full text-center text-3xl font-semibold">
          Single transaction, Multiple wallets,
        </div>
        <div className="w-full text-center text-3xl font-semibold  bg-gradient-to-r from-cyan-500  to-purple-600 text-transparent bg-clip-text">
          Reduced gas fees.
        </div>
        <div className="text-center text-zinc-400 text-lg ">
          Requires zero tech skills
        </div>
      </div>
      <div className="self-stretch w-6/12 xl:w-5/12 2xl:w-4/12 mx-auto px-7 py-5 bg-gray-900 rounded-3xl border border-slate-800 flex-col justify-start items-start gap-2.5 flex">
        <div className="justify-between items-center inline-flex h-full w-full">
          {Object.entries(Icons).map(([chainId, image]) => {
            if(chainId === "97") return null
            return  <img key={chainId} src={image} alt="" className="h-6" title={chainNameMap.get(chainId)} />
          }
          )}
        </div>
      </div>
    </div>
  );
};

export default Intro;
