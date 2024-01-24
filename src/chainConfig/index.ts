import BscMainConfig from "./BscMainConfig";
import BscTestConfig from "./BscTestConfig";
import IChainConfig from "./IChainConfig";
import NeonMainConfig from "./NeonMainConfig";
import TelosMainConfig from "./TelosMainConfig";
import ArbitrumMainConfig from "./ArbitrumMainConfig";
import EthMainConfig from "./EthMainConfig";
import PolygonMainConfig from "./PolygonMainConfig";

interface IChainConfigMap {
    [chainId: number]: IChainConfig;
}

const allChains: IChainConfigMap = {
    [BscMainConfig.chainId]: BscMainConfig,
    [BscTestConfig.chainId]: BscTestConfig,
    [NeonMainConfig.chainId]: NeonMainConfig,
    [TelosMainConfig.chainId]: TelosMainConfig,
    [ArbitrumMainConfig.chainId]: ArbitrumMainConfig,
    [EthMainConfig.chainId]: EthMainConfig,
    [PolygonMainConfig.chainId]: PolygonMainConfig,
}

export default allChains;