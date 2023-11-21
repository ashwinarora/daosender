import BscMainConfig from "./BscMainConfig";
import BscTestConfig from "./BscTestConfig";
import IChainConfig from "./IChainConfig";
import NeonMainConfig from "./NeonMainConfig";

interface IChainConfigMap {
    [chainId: number]: IChainConfig;
}

const allChains: IChainConfigMap = {
    [BscMainConfig.chainId]: BscMainConfig,
    [BscTestConfig.chainId]: BscTestConfig,
    [NeonMainConfig.chainId]: NeonMainConfig,
}

export default allChains;