import { useContext, useEffect, useState } from "react"
import IChainConfig from "../chainConfig/IChainConfig"
import Navbar from "../components/Navbar"
import TokenInput from "../components/TokenInput"
import { Web3Context } from "../context/Web3Provider"
import allChains from "../chainConfig"
import { ITokenData, fetchFeeTokenData, fetchMsFee, fetchUserBalance, fetchWhitelistAllowance, fetchWhitelistInfo, zeroAdddress } from "../utils/utils"
import BigNumber from "bignumber.js"
import DataHandler from "../components/DataHandler"
import FeeDisplay from "../components/FeeDisplay"
import ButtonBuilder from "../components/ButtonBuilder"

export interface IWhitelistInfo {
  address: string,
  id: string,
}

export interface IRow {
  address: string;
  amount: BigNumber;
}

const Home = () => {
  const [tokenAddress, setTokenAddress] = useState<string>("");
  const [tokenData, setTokenData] = useState<ITokenData | null>(null);
  const [tokenBalance, setTokenBalance] = useState<BigNumber | null>(null);
  const [activeChain, setActiveChain] = useState<IChainConfig>()
  const [whitelistInfo, setWhitelistInfo] = useState<IWhitelistInfo>()
  const [credits, setCredits] = useState<BigNumber>(new BigNumber(0))
  const [fee, setFee] = useState<BigNumber>(new BigNumber(0))
  const [feeBalance, setFeeBalance] = useState<BigNumber>(new BigNumber(0))
  const [feeToken, setFeeToken] = useState<ITokenData>()
  const [rows, setRows] = useState<IRow[]>([]);
  const [totalAmount, setTotalAmount] = useState<BigNumber>(new BigNumber(0));
  const { address, chainId, web3 } = useContext(Web3Context)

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
      const balance = await fetchUserBalance(web3, token.address, address)
      const fees = await fetchMsFee(web3, activeChain.multiSenderAddress)
      setFeeBalance(balance)
      setFeeToken(token)
      setFee(fees)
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
      <div className="mx-auto w-10/12 lg:w-8/12 2xl:w-6/12">
        <TokenInput
          tokenAddress={tokenAddress}
          setTokenAddress={setTokenAddress}
          tokenData={tokenData}
          setTokenData={setTokenData}
          balance={tokenBalance}
          setBalance={setTokenBalance}
          />
        <DataHandler 
          rows={rows}
          setRows={setRows}
          totalAmount={totalAmount}
          setTotalAmount={setTotalAmount}
          tokenDecimal={tokenData?.decimals}
          />
        <FeeDisplay
          balance={feeBalance}
          credits={credits}
          msFee={fee}
          token={feeToken}
          />
        <ButtonBuilder
          rows={rows}
          token={tokenData}
          totalAmount={totalAmount}
          tokenBalance={tokenBalance}
          feeToken={feeToken}
          fee={fee}
          activeChain={activeChain}
          feeBalance={feeBalance}
          credits={credits}
          whitelist={whitelistInfo}
          />
      </div>
    </>
  )
}

export default Home