import BigNumber from 'bignumber.js';
import { toHumanNumber } from '../utils/utils';
import { IERC20Info } from '@poolzfinance/reacthelper';
import { useState } from 'react';

interface FeeDisplayProps {
  balance: BigNumber;
  credits: BigNumber;
  msFee: BigNumber;
  token?: IERC20Info;
  numberOfTxs: number;
}

const FeeDisplay: React.FC<FeeDisplayProps> = ({ balance, credits, msFee, token, numberOfTxs }) => {
  const [showTooltip, setShowTooltip] = useState(false);

  const handleMouseEnter = () => {
    setShowTooltip(true);
  };

  const handleMouseLeave = () => {
    setShowTooltip(false);
  };

  const totalFee = msFee.multipliedBy(numberOfTxs);
  const feeToPay = totalFee.minus(credits).isNegative() ? new BigNumber(0) : totalFee.minus(credits);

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
          <div className='relative'>
            <h2 className="text-lg flex flex-row justify-start items-center space-x-4">
              Total Fee for {numberOfTxs} Transaction{numberOfTxs > 1 ? 's' : ''}
              <svg
                className="w-8 h-8 p-1"
                fill="none"
                strokeWidth={1.5}
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
              </svg>
              {showTooltip && (
                <div className="absolute z-10 p-2 w-auto text-base text-left bg-white border-solid border-2 rounded-lg shadow-2xl left-10 top-10">
                  <div className="border-b pb-2 mb-2">
                    <strong>Fee Breakdown</strong>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>Fee per Tx:</div>
                    <div className="text-right">{toHumanNumber(msFee, token?.decimals)} {token?.symbol}</div>

                    <div>Fee for {numberOfTxs} Txs:</div>
                    <div className="text-right">{toHumanNumber(totalFee, token?.decimals)} {token?.symbol}</div>

                    <div>Credits Used:</div>
                    <div className="text-right">-{toHumanNumber(totalFee, token?.decimals)} {token?.symbol}</div>

                    <div className='font-bold'>Total Fee:</div>
                    <div className="text-right font-bold">{toHumanNumber(feeToPay, token?.decimals)} {token?.symbol}</div>

                    <div>Credits Remaining:</div>
                    <div className="text-right">{toHumanNumber(credits.minus(totalFee), token?.decimals)} {token?.symbol}</div>
                  </div>
                </div>
              )}
            </h2>
          </div>
        </div>
      </div>
    </div>
  );

};

export default FeeDisplay;
