import { useEffect, useState } from "react";
import { fetchUserBalance } from "../utils/utils";
import BigNumber from "bignumber.js";
import FeeDisplay from "../components/FeeDisplay";
import { IRow, useRowsTotal } from "@poolzfinance/csvhandler";
import { IERC20Info, useThePoolz } from "@poolzfinance/reacthelper";
import ButtonBuilderV2 from "../components/ButtonBuilder";
import { ercMethods, ethMethods, fetchFeeInfoMSv2 } from "../utils/MSv2Utils";
import StageBar from "../components/StageBar";
import PrepareStage from "../components/PrepareStage";
import ApproveStage from "../components/ApproveStage";
import MultisendStage from "../components/MultisendStage";

export interface IWhitelistInfo {
  address: string;
  id: string;
}

export type Stage = "prepare" | "approve" | "multisend";

const Home = () => {
  const [tokenAddress, setTokenAddress] = useState<string>("");
  const [tokenData, setTokenData] = useState<IERC20Info | null>(null);
  const [tokenBalance, setTokenBalance] = useState<BigNumber | null>(null);
  const [credits, setCredits] = useState<BigNumber>(new BigNumber(0));
  const [fee, setFee] = useState<BigNumber>(new BigNumber(0));
  const [feeBalance, setFeeBalance] = useState<BigNumber>(new BigNumber(0));
  const [feeToken, setFeeToken] = useState<IERC20Info>();
  const [rows, setRows] = useState<IRow[]>([]);
  const [numberOfTxs, setNumberOfTxs] = useState<number>(0);
  const [selectedMethod, setSelectedMethod] = useState<(typeof ethMethods)[number] | (typeof ercMethods)[number]>();
  const [userLimit, setUserLimit] = useState<BigNumber>(new BigNumber(10));
  const thePoolz = useThePoolz();
  const [stage, setStage] = useState<Stage>("prepare");
  const { account: address } = thePoolz;

  useEffect(() => {
    const getFeeMSv2 = async () => {
      if (!thePoolz) return;
      if (!address) return;
      const { feeAmount, feeTokenData, credits } = await fetchFeeInfoMSv2(
        thePoolz,
        address
      );
      const feeBalance = await fetchUserBalance(
        thePoolz,
        feeTokenData.address,
        address
      );
      setFee(feeAmount);
      setFeeToken(feeTokenData);
      setFeeBalance(feeBalance);
      setCredits(credits);
    };
    getFeeMSv2();
  }, [thePoolz]);

  const goToPrepare = () => {
    setStage("prepare");
  }

  const goToApprove = () => {
    if(!tokenData) return
    if(!rows.length) return
    setStage("approve");
  }

  const goToMultisend = () => {
    if(!tokenData) return
    if(!rows.length) return
    if(!selectedMethod) return
    setStage("multisend")
  }

  return (
    <div className="mx-auto w-10/12 lg:w-8/12 2xl:w-6/12 mb-20">
      <StageBar
        stage={stage}
        goToPrepare={goToPrepare}
        goToApprove={goToApprove}
        goToMultisend={goToMultisend}
      />
      <div className="w-full h-auto bg-slate-900 rounded-2xl px-4 py-6 mt-8" >
        {
          stage === "prepare" && 
          <PrepareStage
            tokenAddress={tokenAddress}
            setTokenAddress={setTokenAddress}
            tokenData={tokenData}
            setTokenData={setTokenData}
            balance={tokenBalance}
            setBalance={setTokenBalance}
            rows={rows}
            setRows={setRows}
            goToApprove={goToApprove}
          />
        }
        {
          stage === "approve" &&
          <ApproveStage
            token={tokenData}
            feeToken={feeToken}
            credits={credits}
            fee={fee}
            tokenBalance={tokenBalance}
            feeBalance={feeBalance}
            rows={rows}
            goToMultisend={goToMultisend}
            userLimit={userLimit}
            setUserLimit={setUserLimit}
            selectedMethod={selectedMethod}
            setSelectedMethod={setSelectedMethod}
          />
        }
        {
          stage === "multisend" &&
          <MultisendStage
            token={tokenData}
            feeToken={feeToken}
            credits={credits}
            fee={fee}
            rows={rows}
            userLimit={userLimit}
            selectedMethod={selectedMethod}
          />
        }
      </div>
      {/* <FeeDisplay
        balance={feeBalance}
        credits={credits}
        msFee={fee}
        token={feeToken}
        numberOfTxs={numberOfTxs}
      />
      <ButtonBuilderV2
        rows={rows}
        token={tokenData}
        totalAmount={totalAmount}
        tokenBalance={tokenBalance}
        feeToken={feeToken}
        fee={fee}
        feeBalance={feeBalance}
        credits={credits}
        setNumberOfTxs={setNumberOfTxs}
      /> */}
    </div>
  );
};

export default Home;
