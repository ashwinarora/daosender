import BscMainConfig from "./BscMainConfig";
import BscTestConfig from "./BscTestConfig";
import IChainConfig from "./IChainConfig";
import NeonMainConfig from "./NeonMainConfig";
import TelosMainConfig from "./TelosMainConfig";

interface IChainConfigMap {
    [chainId: number]: IChainConfig;
}

const allChains: IChainConfigMap = {
    [BscMainConfig.chainId]: BscMainConfig,
    [BscTestConfig.chainId]: BscTestConfig,
    [NeonMainConfig.chainId]: NeonMainConfig,
    [TelosMainConfig.chainId]: TelosMainConfig,
}

export default allChains;