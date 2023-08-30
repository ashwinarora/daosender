import { useState, useEffect, createContext } from "react";
import Web3 from "web3";

interface IWeb3Context {
  address: string;
  chainId: number;
  web3: Web3 | null ;
  connectWallet: () => void;
}

export const Web3Context = createContext<IWeb3Context>({
  address: "",
  chainId: 0,
  connectWallet: () => {},
  web3: null,
});

const Web3Provider = ({ children }: { children: React.ReactNode }) => {
  const [address, setAddress] = useState<string>("");
  const [chainId, setChainId] = useState<number>(0);
  const [web3, setWeb3] = useState<Web3 | null>(null);
  const [currentProvider, setCurrentProvider] = useState<any>();
  console.log(address, chainId);

  useEffect(() => {
    setCurrentProvider(Web3.givenProvider);
    setWeb3(new Web3(Web3.givenProvider));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if(!currentProvider) return;
    currentProvider.on("accountsChanged", (accounts: string[]) => {
      setAddress(accounts[0]);
    });
    currentProvider.on("chainChanged", (chainId: string) => {
      setChainId(parseInt(chainId, 16));
    });
    return () => {
      currentProvider.removeListener("accountsChanged");
      currentProvider.removeListener("chainChanged");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProvider]);

  const connectWallet = async () => {
    if (currentProvider) {
      const accounts = await currentProvider.request({
        method: "eth_requestAccounts",
      });
      const chainId = await currentProvider.request({
        method: "eth_chainId",
      });
      setAddress(accounts[0]);
      setChainId(parseInt(chainId, 16));
    }
  };

  return (
    <Web3Context.Provider value={{ address, chainId, connectWallet, web3 }}>
      {children}
    </Web3Context.Provider>
  );
};

export default Web3Provider;
