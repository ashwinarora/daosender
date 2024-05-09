import React, {  useEffect, useState } from 'react';
import { useThePoolz, useConnectWallet } from "@poolzfinance/reacthelper";
import { truncateAddress } from '../utils/utils';
import { Link } from 'react-router-dom';

const Navbar: React.FC = () => {
  const thePoolz = useThePoolz();
  const { account, chainId, balance } = thePoolz;
  const { connectMetamask } = useConnectWallet();
  const [chainMainCoin, setChainMainCoin] = useState("")
  const userMainCoinBalance = parseFloat(thePoolz.web3.utils.fromWei(balance)).toFixed(4)

  useEffect(() => {
    if (!account) return
    const initChainInfo = async () => {
      const chainInfo = await thePoolz.getChaincoinInfo()
      if (chainInfo) setChainMainCoin(chainInfo.nativeCurrency?.symbol ?? chainInfo.chain)
    }
    initChainInfo()
  }, [account, chainId])

  const copyToClipboard = () => {
    navigator.clipboard.writeText(account ?? "");
  };

  return (
    <div className="fixed top-0 left-0 right-0 bg-blue-500 text-white p-4 z-20">
      <div className="container mx-auto flex justify-between items-center">
        <div className="flex flex-row items-center space-x-20 text-3xl">
          <Link to="/" className='font-bold'>
            Dao Sender
          </Link>
          <Link to="/tutorial" className='font-normal text-2xl'>
            Tutorial
          </Link>
        </div>
        <div className="flex items-center">
          {account ? (
            <div className="relative ">
              <input 
                type="text" 
                className="px-2 py-2 mr-1 w-28 border rounded text-gray-700"
                readOnly
                value={userMainCoinBalance + " " + chainMainCoin}
              />
              <input 
                type="text" 
                className="px-4 py-2 w-36 border rounded text-gray-700"
                readOnly
                value={truncateAddress(account)}
              />
              <button 
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-700"
                onClick={copyToClipboard}
              >
                📋
              </button>
            </div>
          ) : (
            <button 
              className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
              onClick={connectMetamask}
            >
              Connect Wallet
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Navbar;
