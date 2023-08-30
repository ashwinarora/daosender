import React, { useState } from 'react';

const Navbar: React.FC = () => {
  const [walletAddress, setWalletAddress] = useState<string>('');

  const copyToClipboard = () => {
    navigator.clipboard.writeText(walletAddress);
  };

  const truncateAddress = (address: string) => `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;

  return (
    <div className="fixed top-0 left-0 right-0 bg-blue-500 text-white p-4">
      <div className="container mx-auto flex justify-between items-center">
        <div className="text-2xl font-bold">
          Dao Sender
        </div>
        <div className="flex items-center">
          {walletAddress ? (
            <div className="relative">
              <input 
                type="text" 
                className="px-4 py-2 w-36 border rounded text-gray-700"
                readOnly
                value={truncateAddress(walletAddress)}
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
              // onClick={connectWallet}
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
