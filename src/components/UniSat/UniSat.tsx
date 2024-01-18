import { useEffect, useState } from "react";
import Navbar from "./NavBar";
import { IRow } from "../../pages/Home";
import BigNumber from "bignumber.js";
import DataHandler from "./DataHandler";
import { BRC20Info, UserBRC20Data } from "./utils";
import TokenSelection from "./TokenSelection";

export interface IUniSat {
  unisatInstalled: boolean;
  connected: boolean;
  accounts: string[];
  publicKey: string;
  address: string;
  balance: {
    confirmed: number;
    unconfirmed: number;
    total: number;
  };
  network: "livenet" | "testnet";
}

const UniSat = () => {
  const [unisat, setUnisat] = useState<IUniSat>({
    unisatInstalled: false,
    connected: false,
    accounts: [],
    publicKey: "",
    address: "",
    balance: {
      confirmed: 0,
      unconfirmed: 0,
      total: 0,
    },
    network: "livenet",
  });

  const [inscriptions, setIncriptions] = useState<any>();
  const [inscriptionData, setIncryptionData] = useState<any[]>([]);
  const [allUserBrc20, setAllUserBrc20] = useState<UserBRC20Data[]>([]);
  const [tokenInfo, setTokenInfo] = useState(new Map<string, BRC20Info>());

  const [selectedToken, setSelectedToken] = useState<UserBRC20Data>();


  const [rows, setRows] = useState<IRow[]>([]);
  const [totalAmount, setTotalAmount] = useState<BigNumber>(new BigNumber(0));
  const [transferInscriptions, setTransferInscriptions] = useState(new Map<string, any>());

  useEffect(() => {
    const getInscriptions = async () => {
      const unisat = (window as any).unisat;
      const inscriptions = await unisat.getInscriptions();
      const data = await Promise.all(inscriptions.list.map(async (item: any) => {
        const data = await fetch(item.preview)
        const text = await data.text()
        const jsonStart = text.indexOf("{")
        const jsonEnd = text.lastIndexOf("}")
        const info = JSON.parse(text.substring(jsonStart, jsonEnd + 1))
        return info;
      }))
      // console.log(inscriptions)
      // console.log(data)
      setIncriptions(inscriptions);
      setIncryptionData(data);
    }
    getInscriptions().then();
  }, [unisat.network])

  useEffect(() => {
    if(inscriptionData.length === 0) return
    const getBrc20 = async () => {
      const ticks = inscriptionData.map(item => item.tick)
      const uniqueTicks = [...new Set(ticks)]
      const allTokens = await Promise.all(uniqueTicks.map(async (tick: string) => {
        const data = await fetch(`https://open-api-testnet.unisat.io/v1/indexer/address/${unisat.address}/brc20/${tick}/info`, {
          method: 'GET',
          headers: {
            'accept': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_APP_UNISAT_API_KEY}`
          }
        })
        const info = await data.json()
        return info.data
      })) as UserBRC20Data[]
      console.log(allTokens)
      const brc20Info = await Promise.all(allTokens.map(async (item: any) => {
        const data = await fetch(`https://open-api-testnet.unisat.io/v1/indexer/brc20/${item.ticker}/info`, {
          method: 'GET',
          headers: {
            'accept': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_APP_UNISAT_API_KEY}`
          }
        })
        const info = await data.json()
        return info.data
      })) as BRC20Info[]
      console.log(brc20Info)
      const tokenMap = new Map<string, any>()
      brc20Info.forEach((item: BRC20Info) => {
        tokenMap.set(item.ticker, item)
      })
      console.log(tokenMap)
      setTokenInfo(tokenMap)
      setAllUserBrc20(allTokens)
    }
    getBrc20().then();
  }, [inscriptionData])

  return (
    <div>
      <Navbar unisat={unisat} setUnisat={setUnisat} />
      <div className="container mx-auto mt-20 p-4">
      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <TokenSelection
          allUserBrc20={allUserBrc20}
          selectedToken={selectedToken}
          setSelectedToken={setSelectedToken}
        />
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
                      if(!selectedToken) return
                      const unisat = (window as any).unisat;
                      console.log(tokenInfo.get(selectedToken.ticker)?.decimal)
                      const transfer = await unisat.inscribeTransfer(
                        selectedToken.ticker,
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
