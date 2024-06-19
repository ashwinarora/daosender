import React, { useEffect, useState } from "react";
import { useThePoolz, useConnectWallet } from "@poolzfinance/reacthelper";
import { truncateAddress } from "../utils/utils";
import { Link, useLocation } from "react-router-dom";
import DaoSenderLogo from "../assets/DaoSenderLogo.svg";

const Navbar: React.FC = () => {
  const thePoolz = useThePoolz();
  const { account, chainId, balance } = thePoolz;
  const { connectMetamask } = useConnectWallet();
  const [chainMainCoin, setChainMainCoin] = useState("");
  const { pathname } = useLocation();
  const userMainCoinBalance = parseFloat(
    thePoolz.web3.utils.fromWei(balance)
  ).toFixed(4);


  useEffect(() => {
    if (!account) return;
    const initChainInfo = async () => {
      const chainInfo = await thePoolz.getChaincoinInfo();
      if (chainInfo)
        setChainMainCoin(chainInfo.nativeCurrency?.symbol ?? chainInfo.chain);
    };
    initChainInfo();
  }, [account, chainId]);

  return (
    <div className="w-full h-16 mt-4 fixed top-0 bg-opacity-100 z-10">
      <div className="mx-auto flex justify-center space-x-56 items-center">
        <div className="w-64 h-16 left-0 top-0  justify-center items-center gap-3 inline-flex">
          <div className="self-stretch flex-col justify-start items-end gap-1 inline-flex">
            <div className="flex flex-row items-center space-x-4 text-white text-4xl font-semibold " >
              <Link to="/"><img src={DaoSenderLogo} alt="" /></Link>
              <div>
                <Link to="/">DaoSender</Link>
                <div className="text-right text-neutral-400 text-sm font-normal">
                  Powered by
                  <a href="https://www.poolz.finance/" target="_blank"> Poolz Finance </a>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="w-72 h-6 left-[514px] top-[21px]  justify-start items-start gap-14 inline-flex">
          <Link className={`text-xl font-normal leading-relaxed ${pathname === '/' ? "text-white" : "text-neutral-400" } `} to='/' >
            Send
          </Link>
          <Link className={`text-xl font-normal leading-relaxed ${pathname === '/tutorial' ? "text-white" : "text-neutral-400" } `} to="/tutorial">
            Tutorial
          </Link>
          <div className="text-neutral-400 text-xl font-normal  leading-relaxed">
            FAQ
          </div>
        </div>
        <div className="w-64 h-14 left-[1022px] top-[6px]  justify-start items-start gap-2 inline-flex">
          <div className="px-5 py-3.5 rounded-lg border border-slate-800 justify-center items-center gap-2.5 flex">
            <div className="text-right text-white text-xl font-normal  leading-relaxed">
              VIP
            </div>
          </div>
          {
            account ? (
              <div className="text-xl font-normal leading-relaxed px-5 py-3.5">{truncateAddress(account)}</div>
            ) : (
              <button className="text-right text-white text-xl font-normal  leading-relaxed px-5 py-3.5 bg-blue-600 rounded-lg " onClick={connectMetamask}>
                Connect wallet
              </button>
            )
          }
        </div>
      </div>
    </div>
  );
};

export default Navbar;
