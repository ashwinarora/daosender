import BigNumber from 'bignumber.js';
import { toHumanNumber } from '../utils/utils';
import { IERC20Info } from '@poolzfinance/reacthelper';

interface FeeDisplayProps {
  balance: BigNumber;
  credits: BigNumber;
  msFee: BigNumber;
  token?: IERC20Info
}

const FeeDisplay: React.FC<FeeDisplayProps> = ({ balance, credits, msFee, token }) => {
  const feeToPay = msFee.minus(credits).isNegative() ? new BigNumber(0) : msFee.minus(credits);

  return (
    <div className="mt-12" data-testid="fee-display">
      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 border rounded-lg shadow-md border-b-4 border-b-sky-300">
          <p className="text-2xl text-right">{toHumanNumber(balance, token?.decimals)} {token?.symbol}</p>
          <h2 className="text-lg">Your Balance</h2>
        </div>

        <div className="p-4 border rounded-lg shadow-md border-b-4 border-b-sky-300">
          <p className="text-2xl text-right">{toHumanNumber(credits, token?.decimals)} {token?.symbol}</p>
          <h2 className="text-lg">Your Credits</h2>
        </div>

        <div className="p-4 border rounded-lg shadow-md border-b-4 border-b-sky-300">
          <p className="text-2xl text-right">{toHumanNumber(msFee, token?.decimals)} {token?.symbol} / Tx</p>
          <h2 className="text-lg">Dao Sender Fee</h2>
        </div>

        <div className="p-4 border rounded-lg shadow-md border-b-4 border-b-sky-300">
          <p className="text-2xl text-right">{toHumanNumber(feeToPay, token?.decimals)} {token?.symbol}</p>
          <h2 className="text-lg">Fee to Pay</h2>
        </div>
      </div>
    </div>
  );

};

export default FeeDisplay;
