import { useContext, useEffect, useState } from "react"
import IChainConfig from "../chainConfig/IChainConfig"
import Navbar from "../components/Navbar"
import TokenInput from "../components/TokenInput"
import { Web3Context } from "../context/Web3Provider"
import allChains from "../chainConfig"
import { ITokenData, fetchFeeTokenData, fetchWhitelistAllowance, fetchWhitelistInfo, zeroAdddress } from "../utils/utils"
import BigNumber from "bignumber.js"
import DataHandler from "../components/DataHandler"

export interface IWhitelistInfo {
  address: string,
  id: string,
}

export interface IRow {
  address: string;
  amount: BigNumber;
}

const Home = () => {
  const [activeChain, setActiveChain] = useState<IChainConfig>()
  const [whitelistInfo, setWhitelistInfo] = useState<IWhitelistInfo>()
  const [credits, setCredits] = useState<BigNumber>(new BigNumber(0))
  const [feeToken, setFeeToken] = useState<ITokenData>()
  const [rows, setRows] = useState<IRow[]>([]);
  const [totalAmount, setTotalAmount] = useState<BigNumber>(new BigNumber(0));
  const { address, chainId, web3 } = useContext(Web3Context)

  useEffect(() => {
    console.log(whitelistInfo)
  }, [whitelistInfo])

  useEffect(() => {
    if (!chainId) return
    setActiveChain(allChains[chainId])
  }, [chainId])

  useEffect(() => {
    if (!activeChain) return
    if (!web3) return
    const fetchWhitelist = async () => {
      const info = await fetchWhitelistInfo(web3, activeChain.multiSenderAddress)
      setWhitelistInfo(info)
    }
    const fetchFeeToken = async () => {
      const token = await fetchFeeTokenData(web3, activeChain.multiSenderAddress)
      setFeeToken(token)
    }
    fetchWhitelist()
    fetchFeeToken()
  }, [activeChain])

  useEffect(() => {
    if(!web3) return
    if(!whitelistInfo) return
    if(whitelistInfo.address === zeroAdddress) return
    if(whitelistInfo.id === "0") return
    const fetchCredits = async () => {
      const amount = await fetchWhitelistAllowance(web3, whitelistInfo.address, address, whitelistInfo.id)
      setCredits(amount)
    }
    fetchCredits()
  }, [whitelistInfo])

  
  return (
    <>
      <Navbar />
      <TokenInput credits={credits} creditSymbol={feeToken?.symbol}/>
      <DataHandler 
        rows={rows}
        setRows={setRows}
        totalAmount={totalAmount}
        setTotalAmount={setTotalAmount}
      />
    </>
  )
}

export default Home