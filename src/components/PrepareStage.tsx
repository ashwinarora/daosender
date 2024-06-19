import {  IRow } from "@poolzfinance/csvhandler";
import TokenInput, { ITokenInputProps } from "./TokenInput";
import CSVHandler from "./CSVHandler";

interface IPrepareStageProps extends ITokenInputProps {
  rows: IRow[];
  setRows: React.Dispatch<React.SetStateAction<IRow[]>>;
}

const PrepareStage = ({
  tokenAddress,
  setTokenAddress,
  tokenData,
  setTokenData,
  balance,
  setBalance,
  rows,
  setRows,
}: IPrepareStageProps) => {
  return (<>
    <TokenInput
      tokenAddress={tokenAddress}
      setTokenAddress={setTokenAddress}
      tokenData={tokenData}
      setTokenData={setTokenData}
      balance={balance}
      setBalance={setBalance}
    />
    <CSVHandler
      rows={rows}
      setRows={setRows}
      tokenDecimal={tokenData?.decimals}
      isDeletable={true}
      isEditable={true}
    />

  </>);
};

export default PrepareStage;
