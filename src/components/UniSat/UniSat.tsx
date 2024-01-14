import { useEffect, useRef, useState } from "react";
import Navbar from "./NavBar";
import { IRow } from "../../pages/Home";
import BigNumber from "bignumber.js";
import DataHandler from "./DataHandler";

const UniSat = () => {
  const [unisatInstalled, setUnisatInstalled] = useState(false);
  const [connected, setConnected] = useState(false);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [publicKey, setPublicKey] = useState("");
  const [address, setAddress] = useState("");
  const [balance, setBalance] = useState({
    confirmed: 0,
    unconfirmed: 0,
    total: 0,
  });
  const [network, setNetwork] = useState("livenet");
  const [inscriptions, setIncriptions] = useState<any>();
  const [inscriptionData, setIncryptionData] = useState<any[]>([]);
  const [brc20, setBrc20] = useState<any>();
  const [tokenInfo, setTokenInfo] = useState(new Map<string, any>());

  const [rows, setRows] = useState<IRow[]>([]);
  const [totalAmount, setTotalAmount] = useState<BigNumber>(new BigNumber(0));
  const [transferInscriptions, setTransferInscriptions] = useState(new Map<string, any>());

  const getBasicInfo = async () => {
    const unisat = (window as any).unisat;
    const [address] = await unisat.getAccounts();
    setAddress(address);

    const publicKey = await unisat.getPublicKey();
    setPublicKey(publicKey);

    const balance = await unisat.getBalance();
    setBalance(balance);

    const network = await unisat.getNetwork();
    setNetwork(network);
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
      setAccounts(_accounts);
      setConnected(true);

      setAddress(_accounts[0]);

      getBasicInfo();
    } else {
      setConnected(false);
    }
  };

  const handleNetworkChanged = (network: string) => {
    setNetwork(network);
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
        setUnisatInstalled(true);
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

  useEffect(() => {
    const getInscriptions = async () => {
      const unisat = (window as any).unisat;
      const inscriptions = await unisat.getInscriptions();
      const data = await Promise.all(inscriptions.list.map(async (item: any) => {
        const data = await fetch(item.preview)
        // const data =  await fetch('https://cors-anywhere.herokuapp.com/' + item.content)
        const text = await data.text()
        const jsonStart = text.indexOf("{")
        const jsonEnd = text.lastIndexOf("}")
        const info = JSON.parse(text.substring(jsonStart, jsonEnd + 1))
        return info;
      }))
      console.log(data)
      setIncriptions(inscriptions);
      setIncryptionData(data);
    }
    getInscriptions().then();
  }, [network])

  useEffect(() => {
    if(inscriptionData.length === 0) return
    const getBrc20 = async () => {
      const ticks = inscriptionData.map(item => item.tick)
      const uniqueTicks = [...new Set(ticks)]
      const allBrc20 = await Promise.all(uniqueTicks.map(async (tick: string) => {
        const data = await fetch(`https://open-api-testnet.unisat.io/v1/indexer/address/${address}/brc20/${tick}/info`, {
          method: 'GET',
          headers: {
            'accept': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_APP_UNISAT_API_KEY}`
          }
        })
        const info = await data.json()
        return info.data
      }))
      const brc20Info = await Promise.all(allBrc20.map(async (item: any) => {
        const data = await fetch(`https://open-api-testnet.unisat.io/v1/indexer/brc20/${item.ticker}/info`, {
          method: 'GET',
          headers: {
            'accept': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_APP_UNISAT_API_KEY}`
          }
        })
        const info = await data.json()
        return info.data
      }))
      const tokenMap = new Map<string, any>()
      brc20Info.forEach((item: any) => {
        tokenMap.set(item.ticker, item)
      })
      console.log(tokenMap)
      setTokenInfo(tokenMap)
      setBrc20(allBrc20)
    }
    getBrc20().then();
  }, [inscriptionData])

  return (
    <div>
      <Navbar />
      <div className="container mx-auto mt-20 p-4">
      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <div className="p-5">
          <h1 className="text-2xl font-bold text-gray-700 mb-2">UniSat</h1>
          <div className="space-y-1">
            <p className="text-gray-600">Unisat installed: <span className="font-semibold">{unisatInstalled ? "Yes" : "No"}</span></p>
            <p className="text-gray-600">Connected: <span className="font-semibold">{connected ? "Yes" : "No"}</span></p>
            <p className="text-gray-600">Accounts: <span className="font-semibold">{accounts.join(", ")}</span></p>
            <p className="text-gray-600">Public key: <span className="font-mono text-sm bg-gray-100 p-1 rounded">{publicKey}</span></p>
            <p className="text-gray-600">Address: <span className="font-mono text-sm bg-gray-100 p-1 rounded">{address}</span></p>
            <p className="text-gray-600">Balance: <span className="font-semibold">{balance.total.toLocaleString()}</span></p>
            <p className="text-gray-600">Network: <span className="font-semibold">{network}</span></p>
          </div>
        </div>
        <DataHandler
          rows={rows}
          setRows={setRows}
          totalAmount={totalAmount}
          setTotalAmount={setTotalAmount}
        />
        <div className="flex flex-col item space-y-2">
          {
            rows.map((row, index) => {
              return (
                <div key={index} className="flex flex-col items-center p-1 bg-gray-200 rounded-lg space-y-1">
                  <button className="bg-blue-300 hover:bg-blue-500 text-lg rounded-lg w-2/3"
                    onClick={async () => {
                      const unisat = (window as any).unisat;
                      console.log(tokenInfo.get(brc20[0].ticker).decimal)
                      const transfer = await unisat.inscribeTransfer(
                        brc20[0].ticker,
                        row.amount.toFixed(0)
                      )
                      setTransferInscriptions((prevIns) => {
                        const newIns = new Map(prevIns)
                        newIns.set(row.address, transfer)
                        return newIns
                      })
                      console.log(transfer)
                    }}
                  >
                    Inscribe Transfer
                  </button>
                  <button className="bg-blue-300 hover:bg-blue-500 text-lg rounded-lg w-2/3"
                    onClick={async () => {
                      const unisat = (window as any).unisat;
                      const inscription = transferInscriptions.get(row.address)
                      const send = await unisat.sendInscription(row.address, inscription.inscriptionId)
                      console.log(send)
                    }}
                  >
                    Transfer
                  </button>
                </div>
              )
            })
          }
        </div>
      </div>
    </div>
    </div>
  );
};

export default UniSat;
