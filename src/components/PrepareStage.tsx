import TokenInput, { ITokenInputProps } from "./TokenInput";

interface IPrepareStageProps extends ITokenInputProps {}

const PrepareStage = ({
  tokenAddress,
  setTokenAddress,
  tokenData,
  setTokenData,
  balance,
  setBalance,
}: IPrepareStageProps) => {
  return (
    <TokenInput
      tokenAddress={tokenAddress}
      setTokenAddress={setTokenAddress}
      tokenData={tokenData}
      setTokenData={setTokenData}
      balance={balance}
      setBalance={setBalance}
    />
  );
};

export default PrepareStage;
