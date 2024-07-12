import { useEffect, useState } from "react";
import { Icons } from "../utils/utils";
import { useThePoolz } from "@poolzfinance/reacthelper";
import { useStatus } from "@poolzfinance/api4";

export type ChainInfo = NonNullable<Awaited<ReturnType<ReturnType<typeof useThePoolz>["getChaincoinInfo"]>>>

const Intro = () => {
  const [chainInfoMap, setChainInfoMap] = useState<Map<string, ChainInfo>>(new Map());
  const { data: status } = useStatus();
  const thePoolz = useThePoolz();

  useEffect(() => {
    const getChainInfo = async () => {
      const newMap = new Map<string, ChainInfo>()
      await Promise.all(Object.keys(Icons).map(async (chainId) => {
        const chainInfo = await thePoolz.getChaincoinInfo(parseInt(chainId))
        if(!chainInfo) return
        newMap.set(chainId, chainInfo)
      }))
      setChainInfoMap(newMap);
    }
    getChainInfo();
  }, [thePoolz])

  const getRpcUrl = (chainId: string) => {
    const cid = parseInt(chainId)
    const chainStatus = status?.status.filter((chain) => chain.ChainId === cid)[0]
    if(chainStatus?.RpcUrl) return chainStatus.RpcUrl
  }

  return (
    <div className="w-full mt-20 mb-20 h-auto flex-col justify-start items-center gap-7 inline-flex mx-auto">
      <div className="absolute top-0 mx-auto -mt-40 bg-blue-600 opacity-[0.25] rounded-full w-[33rem] h-[33rem] blur-[300px]" />
      <div className="w-full text-center text-blue-500 text-sm tracking-[0.6rem] -mb-3">DAO SENDER</div>
      <div className="flex flex-col justify-start items-center gap-4">
        <div className="w-full text-center text-3xl font-semibold">
          Single transaction, Multiple wallets,
        </div>
        <div className="w-full -mt-4 text-center text-3xl font-semibold  bg-gradient-to-r from-cyan-500  to-purple-600 text-transparent bg-clip-text">
          Reduced gas fees.
        </div>
        <div className="text-center text-zinc-400 text-lg ">
          Requires zero tech skills
        </div>
      </div>
      <div className="self-stretch w-6/12 xl:w-5/12 2xl:w-4/12 mx-auto px-7 py-5 bg-stageBackground rounded-3xl border border-slate-800 flex-col justify-start items-start gap-2.5 flex">
        <div className="justify-between items-center inline-flex h-full w-full">
          {Object.entries(Icons).map(([chainId, image]) => {
            if(chainId === "97") return null
            return  (
              <button
                key={chainId}
                className="hover:scale-150 active:scale-125 transition-transform duration-75 px-2"
                onClick={async () => {
                  try {
                    await thePoolz.web3.givenProvider.request({
                      method: 'wallet_switchEthereumChain',
                      params: [{
                        chainId: `0x${parseInt(chainId).toString(16)}`,
                      }],
                    })
                  } catch (error) {
                    console.log(error)
                    //@ts-expect-error error code for chain not already present
                    if(error.code === 4902){
                      try {
                        await thePoolz.web3.givenProvider.request({
                          method: 'wallet_addEthereumChain',
                          params: [{
                            chainId: `0x${parseInt(chainId).toString(16)}`,
                            chainName: chainInfoMap.get(chainId)?.name,
                            nativeCurrency: {
                              name: chainInfoMap.get(chainId)?.nativeCurrency.name,
                              symbol: chainInfoMap.get(chainId)?.nativeCurrency.symbol,
                              decimals: chainInfoMap.get(chainId)?.nativeCurrency.decimals,
                            },
                            rpcUrls: getRpcUrl(chainId) ? [getRpcUrl(chainId)] : [],
                            blockExplorerUrls: chainInfoMap.get(chainId)?.explorers?.map(explorer => explorer.url),
                          }],
                        })
                      } catch (error) {
                        console.error(error)
                      }
                    }
                  }
                }}
              >
                <img src={image} alt="" className="h-6" title={chainInfoMap.get(chainId)?.name} />
              </button>
            )
          }
          )}
        </div>
      </div>
    </div>
  );
};

export default Intro;
