# DaoSender

Airdrop native coins or ERC20 tokens to many addresses on any EVM chain — no backend, no per-chain deployments.

Every airdrop batch deploys a fresh, disposable contract whose constructor performs the transfers and leaves no code behind.

| Directory | What |
| --- | --- |
| [`contracts/`](contracts) | Disposable sender contracts (Hardhat). Imported from `MyTestArchive/MultiSender`, history preserved. |
| [`frontend/`](frontend) | Web app. Rebuilt from scratch (Vite, React, wagmi/viem); the original `MyTestArchive/dao-sender` history is preserved. |
