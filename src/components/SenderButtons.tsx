import { IRow } from "@poolzfinance/csvhandler";
import { IERC20Info, useThePoolz } from "@poolzfinance/reacthelper";
import BigNumber from "bignumber.js";
import AdvancedSettings from "./AdvanceSettings";
import TxButton from "./TxButton";
import { MultiSend, ercMethods, ethMethods, getValueToSend } from "../utils/MSv2Utils";
import { toHumanNumber } from "../utils/utils";

export interface ISenderButtonsProps {
  rows: IRow[];
  userLimit: BigNumber
  token: IERC20Info | null;
  feeToken?: IERC20Info;
  fee: BigNumber;
  credits: BigNumber;
  selectedMethod?: typeof ethMethods[number] | typeof ercMethods[number],
  setUserLimit: React.Dispatch<React.SetStateAction<BigNumber>>;
  txReceipts: Map<number, string>;
  setTxReceipts: React.Dispatch<React.SetStateAction<Map<number, string>>>;
  miningStatus: Map<number, boolean>;
  setMiningStatus: React.Dispatch<React.SetStateAction<Map<number, boolean>>>;
}

const SenderButtons = ({
  rows,
  token,
  selectedMethod,
  feeToken,
  fee,
  credits,
  userLimit,
  setUserLimit,
  txReceipts,
  setTxReceipts,
  miningStatus,
  setMiningStatus
}: ISenderButtonsProps) => {
  const thePoolz = useThePoolz();
  const { account: address } = thePoolz;

  const getRowsByIndex = (rows: IRow[], index: number, userLimit: number) => {
    const startIndex = (index - 1) * userLimit
    const endIndex = index * userLimit
    return rows.slice(startIndex, endIndex)
  }

  const multiSendIndex = async (index: number) => {
    if (!token) return;
    if (!address) return;
    if (!selectedMethod) return;
    if (!feeToken) return;
    try {
      setMiningStatus((old) => {
        const newMap = new Map(old);
        newMap.set(index, true);
        return newMap;
      })
      const rowsRange: IRow[] = getRowsByIndex(rows, index, userLimit.toNumber())
      const value = getValueToSend({rowsRange, token, feeToken, feeAmount: fee, credits})
      const tx = await MultiSend(
        thePoolz,
        address,
        token,
        selectedMethod,
        rowsRange, 
        value
      );
      setTxReceipts((old) => {
        if(!tx) return old;
        const newMap = new Map(old);
        newMap.set(index, tx.transactionHash);
        return newMap;
      })
      return tx
    } catch (error) {
      console.log(error)
    } finally {
      setMiningStatus((old) => {
        const newMap = new Map(old);
        newMap.set(index, false);
        return newMap;
      })
    }
  }

  const numberOfButtons = Math.ceil(rows.length / userLimit.toNumber());
  const buttonsArray = Array.from(
    { length: numberOfButtons },
    (_, index) => index + 1
  );

  return (
    <div className="flex flex-col space-y-5 w-full">
      {buttonsArray.length ? (
        <AdvancedSettings
          rowsLength={rows.length}
          numberOfButtons={numberOfButtons}
          setUserLimit={setUserLimit}
          isDisabled={
            txReceipts.size > 0 ||
            [...miningStatus.values()].some((status) => status)
          }
        />
      ) : null}
      <div data-testid="buttons-container" className="flex flex-col space-y-5 w-full">
        {buttonsArray.map((buttonNumber) => {
          const rowsOfIndex: IRow[] = getRowsByIndex(
            rows,
            buttonNumber,
            userLimit.toNumber()
          );
          const totalAmount = rowsOfIndex.reduce(
            (acc, row) => acc.plus(row.amount),
            new BigNumber(0)
          );
          return (
            <div key={buttonNumber}>
              <TxButton
                asyncTask={async () => {
                  const tx = await multiSendIndex(buttonNumber);
                  return !!tx || tx.status;
                }}
                overrideStyles="main-button relative"
              >
                {`Send ${toHumanNumber(totalAmount, token?.decimals)} ${
                  token?.symbol
                } to ${rowsOfIndex.length} Addresses`}{" "}
                {`${buttonNumber}/${numberOfButtons}`}
              </TxButton>
              {txReceipts.has(buttonNumber) && (
                <div className="text-gray-600 flex flex-row justify-start space-x-8">
                  <span>{txReceipts.get(buttonNumber)}</span>
                  <button
                    className="text-gray-700"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        txReceipts.get(buttonNumber) ?? ""
                      );
                    }}
                  >
                    📋
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SenderButtons;
