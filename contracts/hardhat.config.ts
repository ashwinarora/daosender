import '@nomicfoundation/hardhat-toolbox';
import { HardhatUserConfig } from 'hardhat/config';

const config: HardhatUserConfig = {
  defaultNetwork: 'hardhat',
  solidity: {
    version: '0.8.28',
    settings: {
      // Paris has no PUSH0, so the same bytecode runs on chains that haven't adopted Shanghai.
      evmVersion: 'paris',
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    hardhat: {
      // Keep EIP-3860's 49152-byte initcode limit enforced so tests catch oversized batches.
      allowUnlimitedContractSize: false,
    },
  },
  gasReporter: {
    enabled: false,
  },
};

export default config;
