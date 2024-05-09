import BigNumber from "bignumber.js";
import React, { useState } from "react";

interface AdvancedSettingsProps {
  rowsLength: number;
  numberOfButtons: number;
  isDisabled: boolean;
  setUserLimit: React.Dispatch<React.SetStateAction<BigNumber>>;
}

const AdvancedSettings: React.FC<AdvancedSettingsProps> = ({rowsLength, numberOfButtons, isDisabled, setUserLimit}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const toggleAdvancedSettings = () => setShowAdvanced(!showAdvanced);

  return (
    <div className="w-full bg-gray-300 p-2 rounded-lg" data-testid="advance-settings">
      <button
        onClick={toggleAdvancedSettings}
        className="flex justify-between items-center w-full cursor-pointer select-none"
      >
        <span className="text-lg font-semibold">
          {showAdvanced ? "Hide Advanced Settings" : "Show Advanced Settings"}
          <svg
            className="w-5 h-5 inline"
            fill="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              clipRule="evenodd"
              fillRule="evenodd"
              d="M12 6.75a5.25 5.25 0 0 1 6.775-5.025.75.75 0 0 1 .313 1.248l-3.32 3.319c.063.475.276.934.641 1.299.365.365.824.578 1.3.64l3.318-3.319a.75.75 0 0 1 1.248.313 5.25 5.25 0 0 1-5.472 6.756c-1.018-.086-1.87.1-2.309.634L7.344 21.3A3.298 3.298 0 1 1 2.7 16.657l8.684-7.151c.533-.44.72-1.291.634-2.309A5.342 5.342 0 0 1 12 6.75ZM4.117 19.125a.75.75 0 0 1 .75-.75h.008a.75.75 0 0 1 .75.75v.008a.75.75 0 0 1-.75.75h-.008a.75.75 0 0 1-.75-.75v-.008Z"
            />
            <path d="m10.076 8.64-2.201-2.2V4.874a.75.75 0 0 0-.364-.643l-3.75-2.25a.75.75 0 0 0-.916.113l-.75.75a.75.75 0 0 0-.113.916l2.25 3.75a.75.75 0 0 0 .643.364h1.564l2.062 2.062 1.575-1.297Z" />
            <path
              clipRule="evenodd"
              fillRule="evenodd"
              d="m12.556 17.329 4.183 4.182a3.375 3.375 0 0 0 4.773-4.773l-3.306-3.305a6.803 6.803 0 0 1-1.53.043c-.394-.034-.682-.006-.867.042a.589.589 0 0 0-.167.063l-3.086 3.748Zm3.414-1.36a.75.75 0 0 1 1.06 0l1.875 1.876a.75.75 0 1 1-1.06 1.06L15.97 17.03a.75.75 0 0 1 0-1.06Z"
            />
          </svg>
        </span>
        <svg
          className={`h-5 w-5 transition-transform duration-100 ${
            showAdvanced ? "transform rotate-180" : ""
          }`}
          fill="none"
          strokeWidth={1.5}
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m19.5 8.25-7.5 7.5-7.5-7.5"
          />
        </svg>
      </button>

      <div
        className={`mt-4 transition-max-height duration-700 ease-in-out overflow-hidden ${
          showAdvanced ? "max-h-96" : "max-h-0"
        }`}
      >
        <div className="flex justify-between gap-4 opacity-80">
          <button
            disabled={isDisabled}
            onClick={() => {
              const newNumberOfButtons = numberOfButtons - 1;
              const newUserLimit = Math.ceil(rowsLength / newNumberOfButtons);
              setUserLimit(new BigNumber(newUserLimit));
            }}
            className={`px-4 py-2 w-full bg-red-600 text-white rounded hover:bg-red-700
              ${isDisabled ? "cursor-not-allowed bg-red-400" : ""}
            `}
          >
            --Decrease Transaction Buttons
            <div className="text-sm">Increase Addresses Per Tx</div>
          </button>
          <button
            disabled={isDisabled}
            onClick={() => {
              const newNumberOfButtons = numberOfButtons + 1;
              const newUserLimit = Math.ceil(rowsLength / newNumberOfButtons);
              setUserLimit(new BigNumber(newUserLimit));
            }}
            className={`px-4 py-2 w-full bg-green-600 text-white rounded hover:bg-green-700
              ${isDisabled ? "cursor-not-allowed bg-green-400" : ""}
            `}
          >
            ++Increase Transaction Buttons
            <div className="text-sm">Decrease Addresses Per Tx</div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdvancedSettings;
