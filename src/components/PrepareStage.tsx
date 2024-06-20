import { IRow } from "@poolzfinance/csvhandler";
import TokenInput, { ITokenInputProps } from "./TokenInput";
import CSVHandler from "./CSVHandler";
import { Stage } from "../pages/Home";

interface IPrepareStageProps extends ITokenInputProps {
  rows: IRow[];
  setRows: React.Dispatch<React.SetStateAction<IRow[]>>;
  setStage: React.Dispatch<React.SetStateAction<Stage>>;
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
  setStage
}: IPrepareStageProps) => {
  return (
    <>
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
      <button
        disabled={rows.length === 0 || !tokenData || !balance}
        className="w-full mt-5 px-5 py-3.5 bg-blue-600 rounded-md text-center text-white text-2xl cursor-pointer hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400 disabled:hover:bg-gray-400"
        onClick={() => {
          setStage("approve")
        }}
      >
          Next
      </button>
    </>
  );
};

export default PrepareStage;
