import BscMainConfig from "./BscMainConfig";
import BscTestConfig from "./BscTestConfig";
import IChainConfig from "./IChainConfig";

interface IChainConfigMap {
    [chainId: number]: IChainConfig;
}

const allChains: IChainConfigMap = {
    [BscMainConfig.chainId]: BscMainConfig,
    [BscTestConfig.chainId]: BscTestConfig,
}

export default allChains;