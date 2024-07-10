import React, { useEffect, useState } from "react";
import { useThePoolz, useConnectWallet } from "@poolzfinance/reacthelper";
import { truncateAddress } from "../utils/utils";
import { Link, useLocation } from "react-router-dom";
import DaoSenderLogo from "../assets/DaoSenderLogo.svg";
import VIPDialog from "./VIPDialog";
import PoolzLogo from "../assets/PoolzLogoWhite.png";
import CopyIcon from "../assets/CopyIcon.svg";

const Navbar: React.FC = () => {
  const thePoolz = useThePoolz();
  const { account, chainId, balance } = thePoolz;
  const { connectMetamask } = useConnectWallet();
  const [chainMainCoin, setChainMainCoin] = useState("");
  const { pathname } = useLocation();
  const userMainCoinBalance = parseFloat(
    thePoolz.web3.utils.fromWei(balance)
  ).toFixed(2);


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
    <div className="w-12/12 mx-16 5xl:mx-72 flex justify-between items-center h-auto mt-4 top-0 z-10">
      <div className="flex-col justify-start items-end gap-1 inline-flex">
        <div className="flex flex-row items-center space-x-4  text-2xl font-semibold " >
          <Link to="/"><img className="h-12" src={DaoSenderLogo} alt="" /></Link>
          <div>
            <Link to="/" className="tracking-wide">DaoSender</Link>
            <div className="text-right text-neutral-400 text-xs font-normal">
                Powered by
                <a href="https://www.poolz.finance/" className="px-1" target="_blank">Poolz Finance</a>
            </div>
          </div>
        </div>
      </div>
      <div className="flex justify-between gap-x-12 items-center">
        <div className="hidden lg:flex justify-start items-start gap-x-14 text-xl ">
          <Link className={`${pathname === '/' ? "" : "text-neutral-400" } hover:text-neutral-200 `} to='/' >
            Send
          </Link>
          <Link className={`${pathname === '/tutorial' ? "" : "text-neutral-400" } hover:text-neutral-200 `} to="/tutorial">
            Tutorial
          </Link>
          {/* TODO: FAQ */}
          {/* <div className="text-neutral-400 ">
            FAQ
          </div> */}
        </div>
        <div className="flex justify-start items-start gap-x-2">
          <VIPDialog className="px-5 py-2 rounded-lg border border-slate-800 justify-center items-center gap-2.5 flex text-base hover:bg-slate-900"/>
          {
            account ? (
              <div className="flex justify-between items-center text-base ml-5 border border-slate-800 rounded-lg">
                <div className="px-4">
                  {userMainCoinBalance} {chainMainCoin}
                </div>
                <div className="text-base group relative text-neutral-400 cursor-pointer m-1 bg-blue-950 bg-opacity-50 rounded px-4 py-1 hover:bg-opacity-100">
                  <button
                    className="w-full h-full absolute inset-0"
                    onClick={() => {
                      navigator.clipboard.writeText(account);
                    }}
                  >
                    <img src={CopyIcon} alt="CoyyIcon" className="hidden group-hover:block absolute inset-0 w-6 h-6 m-auto opacity-70 group-active:scale-75" />
                  </button>
                  {truncateAddress(account)}
                </div>
              </div>
            ) : (
              <button className="text-base px-5 py-2 bg-blue-600 rounded-lg " onClick={connectMetamask}>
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
