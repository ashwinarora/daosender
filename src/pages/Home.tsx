import { useEffect, useState } from "react"
import TokenInput from "../components/TokenInput"
import { fetchFeeTokenData, fetchMsFee, fetchUserBalance, fetchWhitelistAllowance, fetchMultiSenderWhitelistInfo, zeroAdddress } from "../utils/utils"
import BigNumber from "bignumber.js"
import FeeDisplay from "../components/FeeDisplay"
import ButtonBuilder from "../components/ButtonBuilder"
import CSVHandler, {IRow, useRowsTotal } from "@poolzfinance/csvhandler"
import { IERC20Info, useThePoolz } from "@poolzfinance/reacthelper"
import Example from "../components/Example"

export interface IWhitelistInfo {
  address: string,
  id: string,
}


const Home = () => {
  const [tokenAddress, setTokenAddress] = useState<string>("");
  const [tokenData, setTokenData] = useState<IERC20Info | null>(null);
  const [tokenBalance, setTokenBalance] = useState<BigNumber | null>(null);
  const [whitelistInfo, setWhitelistInfo] = useState<IWhitelistInfo>()
  const [credits, setCredits] = useState<BigNumber>(new BigNumber(0))
  const [fee, setFee] = useState<BigNumber>(new BigNumber(0))
  const [feeBalance, setFeeBalance] = useState<BigNumber>(new BigNumber(0))
  const [feeToken, setFeeToken] = useState<IERC20Info>()
  const [rows, setRows] = useState<IRow[]>([]);
  const totalAmount = useRowsTotal({rows})
  const thePoolz = useThePoolz();
  const { account: address } = thePoolz;

  useEffect(() => {
    const fetchWhitelist = async () => {
      const info = await fetchMultiSenderWhitelistInfo(thePoolz)
      setWhitelistInfo(info)
    }
    const fetchFeeToken = async () => {
      if(!thePoolz) return
      if(!address) return
      try {
        const token = await fetchFeeTokenData(thePoolz)
        const balance = await fetchUserBalance(thePoolz, token.address, address)
        const fees = await fetchMsFee(thePoolz)
        setFeeBalance(balance)
        setFeeToken(token)
        setFee(fees)
      } catch (error) {
        console.error(error)
      }
    }
    fetchWhitelist()
    fetchFeeToken()
  }, [thePoolz])

  useEffect(() => {
    if(!whitelistInfo) return
    if(!address) return
    if(whitelistInfo.address === zeroAdddress) return
    if(whitelistInfo.id === "0") return
    const fetchCredits = async () => {
      const amount = await fetchWhitelistAllowance(thePoolz, whitelistInfo.address, address, whitelistInfo.id)
      setCredits(amount)
    }
    fetchCredits()
  }, [whitelistInfo])
  
  return (
    <div className="mx-auto w-10/12 lg:w-8/12 2xl:w-6/12">
      <TokenInput
        tokenAddress={tokenAddress}
        setTokenAddress={setTokenAddress}
        tokenData={tokenData}
        setTokenData={setTokenData}
        balance={tokenBalance}
        setBalance={setTokenBalance}
      />
      <CSVHandler 
        rows={rows}
        setRows={setRows}
        isDeletable={true}
        isEditable={true}
        tokenDecimal={tokenData?.decimals}
      />
      <Example
        displayText="Example Data"
        classes="mt-2 text-right"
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
        feeBalance={feeBalance}
        credits={credits}
        whitelist={whitelistInfo}
      />
    </div>
  )
}

export default Home