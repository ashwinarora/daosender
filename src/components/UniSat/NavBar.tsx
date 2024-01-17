import React, { useEffect, useRef } from "react";
import { IUniSat } from "./UniSat";
import { truncateAddress } from "../../utils/utils";
import { toBTC } from "./utils";

interface IUnisatNavbar {
  unisat: IUniSat;
  setUnisat: React.Dispatch<React.SetStateAction<IUniSat>>;
}

const Navbar = ({ unisat, setUnisat }: IUnisatNavbar) => {
  const getBasicInfo = async () => {
    const unisat = (window as any).unisat;
    const [address] = await unisat.getAccounts();
    const publicKey = await unisat.getPublicKey();
    const balance = await unisat.getBalance();
    const network = await unisat.getNetwork();
    setUnisat((old) => ({
      ...old,
      address,
      publicKey,
      balance,
      network,
    }));
  };

  const selfRef = useRef<{ accounts: string[] }>({
    accounts: [],
  });

  const self = selfRef.current;

  const handleAccountsChanged = (_accounts: string[]) => {
    if (self.accounts[0] === _accounts[0]) {
      // prevent from triggering twice
      return;
    }
    self.accounts = _accounts;
    if (_accounts.length > 0) {
      setUnisat((old) => ({
        ...old,
        accounts: _accounts,
        connected: true,
        address: _accounts[0],
      }));

      getBasicInfo();
    } else {
      setUnisat((old) => ({
        ...old,
        connected: false,
      }));
    }
  };

  const handleNetworkChanged = (network: "livenet" | "testnet") => {
    setUnisat((old) => ({
      ...old,
      network,
    }));
    getBasicInfo();
  };

  useEffect(() => {
    async function checkUnisat() {
      let unisat = (window as any).unisat;

      for (let i = 1; i < 10 && !unisat; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 100 * i));
        unisat = (window as any).unisat;
      }

      if (unisat) {
        setUnisat((old) => ({
          ...old,
          unisatInstalled: true,
        }));
      } else if (!unisat) return;

      unisat.getAccounts().then((accounts: string[]) => {
        handleAccountsChanged(accounts);
      });

      unisat.on("accountsChanged", handleAccountsChanged);
      unisat.on("networkChanged", handleNetworkChanged);

      return () => {
        unisat.removeListener("accountsChanged", handleAccountsChanged);
        unisat.removeListener("networkChanged", handleNetworkChanged);
      };
    }
    checkUnisat().then();
  }, []);

  console.log(unisat);

  return (
    <div className="fixed top-0 left-0 right-0 bg-blue-500 text-white p-4">
      <div className="container mx-auto flex justify-between items-center">
        <div className="text-2xl font-bold">Dao Sender UniSat</div>
        <div>
          {unisat.address.length ? (
            <div className="flex flex-row justify-between items-center align-middle bg-gray-100 px-1">
              <div className="px-2 py-2 w-32 border rounded text-gray-700 mr-2 ">
                {truncateAddress(unisat.address)}
              </div>
              <button
                className="text-gray-700 my-auto"
                onClick={() => {
                  navigator.clipboard.writeText(unisat.address);
                }}
              >
                📋
              </button>
            </div>
          ) : (
            <button
              className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
              onClick={async () => {
                let unisat = (window as any).unisat;
                const result = await unisat.requestAccounts();
                handleAccountsChanged(result);
              }}
            >
              Connect Unisat
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Navbar;
