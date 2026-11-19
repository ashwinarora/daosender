import { UserBRC20Data } from "./utils";

interface ITokenSelectionProps {
  allUserBrc20: UserBRC20Data[];
  selectedToken?: UserBRC20Data;
  setSelectedToken: React.Dispatch<
    React.SetStateAction<UserBRC20Data | undefined>
  >;
}

export const TokenSelection = ({
  allUserBrc20,
  selectedToken,
  setSelectedToken,
}: ITokenSelectionProps) => {
  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = allUserBrc20.find(
      (token) => token.ticker === event.target.value
    );
    setSelectedToken(selected);
  };

  const formatKey = (key: string) => {
    return key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase());
  };


  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="flex flex-col">
        <label htmlFor="token-select" className="mb-2 text-sm font-semibold text-gray-700">Choose a token:</label>
        <div className="relative">
          <select
            id="token-select"
            value={selectedToken?.ticker}
            onChange={handleChange}
            className="block w-full p-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">Select a token</option>
            {allUserBrc20.map((token, index) => (
              <option key={index} value={token.ticker} className="text-xl m-2 p-2">
                {token.ticker} (Balance: {token.availableBalance})
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path clipRule="evenodd" fillRule="evenodd" d="M12.53 16.28a.75.75 0 0 1-1.06 0l-7.5-7.5a.75.75 0 0 1 1.06-1.06L12 14.69l6.97-6.97a.75.75 0 1 1 1.06 1.06l-7.5 7.5Z" />
          </svg>
          </div>
        </div>
      </div>
      {selectedToken && (
        <div className="text-lg text-gray-600">
          {Object.entries(selectedToken).map(([key, value]) => {
            // Skip rendering if value is an array or object
            if (typeof value === 'object') {
              return null;
            }
            return (
              <p key={key}>
                <span className="font-semibold">{formatKey(key)}:</span> {value}
              </p>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TokenSelection;
