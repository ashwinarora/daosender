import React, { useEffect, useState } from "react";
import { useThePoolz, useConnectWallet } from "@poolzfinance/reacthelper";
import { truncateAddress } from "../utils/utils";
import { Link, useLocation } from "react-router-dom";
import DaoSenderLogo from "../assets/DaoSenderLogo.svg";
import VIPDialog from "./VIPDialog";
import PoolzLogo from "../assets/PoolzLogoWhite.png";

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
    <div className="w-12/12 mx-52 5xl:mx-72 flex justify-between items-center h-auto mt-4 top-0 z-10">
      <div className="flex-col justify-start items-end gap-1 inline-flex">
        <div className="flex flex-row items-center space-x-4  text-3xl font-semibold " >
          <Link to="/"><img src={DaoSenderLogo} alt="" /></Link>
          <div>
            <Link to="/">DaoSender</Link>
            <div className="flex flex-row justify-start items-center gap-x-3 text-right text-neutral-400 text-sm font-normal">
              <div>
                Powered by
              </div>
              <div>
                <a href="https://www.poolz.finance/" target="_blank"><img src={PoolzLogo} alt="" className="h-5" /></a>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="w-72 h-6 left-[514px] top-[21px]  justify-start items-start gap-14 inline-flex">
        <Link className={`text-xl ${pathname === '/' ? "" : "text-neutral-400" } `} to='/' >
          Send
        </Link>
        <Link className={`text-xl ${pathname === '/tutorial' ? "" : "text-neutral-400" } `} to="/tutorial">
          Tutorial
        </Link>
        <div className="text-neutral-400 text-xl ">
          FAQ
        </div>
      </div>
      <div className="w-64 h-14 left-[1022px] top-[6px]  justify-start items-start gap-2 inline-flex">
        <VIPDialog />
        {
          account ? (
            <div className="text-xl mx-5">
              <div>
                {userMainCoinBalance} {chainMainCoin}
              </div>
              <div className="text-lg text-neutral-400">
                {truncateAddress(account)}
              </div>
            </div>
          ) : (
            <button className="text-xl px-5 py-3.5 bg-blue-600 rounded-lg " onClick={connectMetamask}>
              Connect wallet
            </button>
          )
        }
      </div>
    </div>
  );
};

export default Navbar;
