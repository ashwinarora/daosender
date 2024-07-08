import { IRow } from "@poolzfinance/csvhandler";
import TokenInput, { ITokenInputProps } from "./TokenInput";
import CSVHandler from "./CSVHandler";
import { useConnectWallet, useThePoolz } from "@poolzfinance/reacthelper";

interface IPrepareStageProps extends ITokenInputProps {
  rows: IRow[];
  setRows: React.Dispatch<React.SetStateAction<IRow[]>>;
  goToApprove: () => void;
  show: boolean;
}

const PrepareStage = ({
  tokenData,
  setTokenData,
  balance,
  setBalance,
  rows,
  setRows,
  goToApprove,
  show
}: IPrepareStageProps) => {
  const thePoolz = useThePoolz();
  const { account: address } = thePoolz;
  const { connectMetamask } = useConnectWallet();

  return (
    <div className={`${show ? "block" : "hidden"}`}>
      <TokenInput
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
      {
        address ? 
        <button
          disabled={rows.length === 0 || !tokenData || !balance}
          className="w-full mt-5 px-5 py-3.5 bg-blue-600 rounded-md text-center text-white text-2xl cursor-pointer hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400 disabled:hover:bg-gray-400"
          onClick={goToApprove}
        >
            Next
        </button> :
        <button
          className="w-full mt-5 px-5 py-3.5 bg-blue-600 rounded-md text-center text-white text-2xl cursor-pointer hover:bg-blue-700"
          onClick={connectMetamask}
        >
          Connect wallet
        </button>
      }
    </div>
  );
};

export default PrepareStage;
