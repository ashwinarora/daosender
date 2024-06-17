import React, { useEffect, useState } from "react";
import { useThePoolz, useConnectWallet } from "@poolzfinance/reacthelper";
import { truncateAddress } from "../utils/utils";
import { Link } from "react-router-dom";

const Navbar: React.FC = () => {
  const thePoolz = useThePoolz();
  const { account, chainId, balance } = thePoolz;
  const { connectMetamask } = useConnectWallet();
  const [chainMainCoin, setChainMainCoin] = useState("");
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

  const copyToClipboard = () => {
    navigator.clipboard.writeText(account ?? "");
  };

  return (
    <div className="w-full h-16 mt-4">
      <div className="mx-auto flex justify-center space-x-56 items-center">
        <div className="w-64 h-16 left-0 top-0  justify-center items-center gap-3 inline-flex">
          <div className="self-stretch flex-col justify-start items-end gap-1 inline-flex">
            <Link className="text-white text-4xl font-normal font-['ABCNormal'] leading-10" to="/">
              Dao Sender
            </Link>
            <div className="text-right text-neutral-400 text-xs font-normal font-['ABCNormal'] leading-none">
              Powered by Poolz Finance
            </div>
          </div>
        </div>
        <div className="w-72 h-6 left-[514px] top-[21px]  justify-start items-start gap-14 inline-flex">
          <div className="text-white text-xl font-normal font-['ABCNormal'] leading-relaxed">
            Send
          </div>
          <Link className="text-neutral-400 text-xl font-normal font-['ABCNormal'] leading-relaxed"
            to="/tutorial"
          >
            Tutorial
          </Link>
          <div className="text-neutral-400 text-xl font-normal font-['ABCNormal'] leading-relaxed">
            {" "}
            FAQ
          </div>
        </div>
        <div className="w-64 h-14 left-[1022px] top-[6px]  justify-start items-start gap-2 inline-flex">
          <div className="px-5 py-3.5 rounded-lg border border-slate-800 justify-center items-center gap-2.5 flex">
            <div className="text-right text-white text-xl font-normal font-['ABCNormal'] leading-relaxed">
              VIP
            </div>
          </div>
          <div className="px-5 py-3.5 bg-blue-600 rounded-lg justify-center items-center gap-2.5 flex">
            <div className="text-right text-white text-xl font-normal font-['ABCNormal'] leading-relaxed">
              Connect wallet
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Navbar;
