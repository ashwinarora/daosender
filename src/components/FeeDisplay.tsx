import BigNumber from 'bignumber.js';
import { ITokenData, toHumanNumber } from '../utils/utils';

interface FeeDisplayProps {
  balance: BigNumber;
  credits: BigNumber;
  msFee: BigNumber;
  token?: ITokenData
}

const FeeDisplay: React.FC<FeeDisplayProps> = ({ balance, credits, msFee, token }) => {
  const feeToPay = msFee.minus(credits);

  return (
    <div className="max-w-lg mx-auto p-8">
      <div className="flex justify-between items-center border-b-2 pb-4 mb-4">
        <span className="text-xl font-semibold">Your Balance:</span>
        <span className="text-xl font-semibold">{toHumanNumber(balance, token?.decimals)} {token?.symbol}</span>
      </div>
      <div className="flex justify-between items-center border-b-2 pb-4 mb-4">
        <span className="text-xl font-semibold">Your Credits:</span>
        <span className="text-xl font-semibold">{toHumanNumber(credits, token?.decimals)} {token?.symbol}</span>
      </div>
      <div className="flex justify-between items-center border-b-2 pb-4 mb-4">
        <span className="text-xl font-semibold">Dao Sender Fee:</span>
        <span className="text-xl font-semibold">{toHumanNumber(msFee, token?.decimals)} {token?.symbol}</span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-xl font-semibold">Fee to Pay:</span>
        <span className="text-xl font-semibold">{toHumanNumber(feeToPay, token?.decimals)} {token?.symbol}</span>
      </div>
    </div>
  );
};

export default FeeDisplay;
