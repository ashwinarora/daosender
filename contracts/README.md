# DaoSender contracts

Disposable multisender contracts. Each contract performs its whole airdrop **inside its constructor** and deploys no runtime code. A user deploys a fresh sender for every batch, so there is no canonical deployment to maintain on any chain — if a chain runs the EVM, DaoSender already works there.

## Senders

| Contract | Sends | Constructor |
| --- | --- | --- |
| `NativeSender` | native coin, different amounts | `(address[] users, uint256[] amounts)` payable, `msg.value == sum(amounts)` |
| `NativeSenderSameValue` | native coin, same amount | `(address[] users, uint256 amount)` payable, `msg.value == amount * users.length` |
| `ERC20DirectSender` | ERC20 via `transferFrom` per user | `(address token, address[] users, uint256[] amounts)` |
| `ERC20DirectSenderSameValue` | ERC20 via `transferFrom` per user | `(address token, address[] users, uint256 amount)` |
| `ERC20IndirectSender` | ERC20, pulled once then `transfer` per user | `(address token, uint256 totalAmount, address[] users, uint256[] amounts)` |
| `ERC20IndirectSenderSameValue` | ERC20, pulled once then `transfer` per user | `(address token, address[] users, uint256 amount)` |

The frontend estimates gas for every sender that fits the user's data and deploys the cheapest. Indirect senders revert for fee-on-transfer tokens, so estimation naturally falls back to the direct ones.

## ERC20 flow

A constructor can only `transferFrom` if the deployer already approved the contract's address, so the frontend predicts it:

1. `predicted = getCreateAddress({ from: deployer, nonce: currentNonce + 1 })`
2. `token.approve(predicted, total)` — uses `currentNonce`
3. Send the creation transaction — uses `currentNonce + 1`, lands on `predicted`

If any other transaction takes that nonce, the deployment simply reverts (no allowance at the new address) and nothing is lost; the user approves again. This flow requires an EOA: Safe and other smart-contract wallets cannot send raw creation transactions.

Deploy with a raw transaction (`signer.sendTransaction(factory.getDeployTransaction(...))`) and read `receipt.contractAddress`. Helpers like ethers' `waitForDeployment` wait for runtime code, which these contracts never leave.

## Batch limits

Two limits cap the users per deployment; the frontend must split lists to fit both:

- **Initcode size** (EIP-3860, 49152 bytes): constructor arguments are part of the initcode.
- **Per-transaction gas cap** (EIP-7825, 2^24 = 16,777,216 gas, Ethereum mainnet since Osaka).

`npm run gas-report` (fresh recipients, OpenZeppelin ERC20):

| Sender | gas / user @400 | max users (initcode) | max users (gas cap) |
| --- | --- | --- | --- |
| NativeSender | 35,648 | 749 | 470 |
| NativeSenderSameValue | 35,178 | 1,508 | 477 |
| ERC20DirectSender | 27,652 | 748 | 608 |
| ERC20DirectSenderSameValue | 27,147 | 1,507 | 619 |
| ERC20IndirectSender | 26,764 | 745 | 628 |
| ERC20IndirectSenderSameValue | 26,255 | 1,503 | 640 |

Recipients that already hold the token/coin cost much less gas, so the initcode limit can bind first.

## Compatibility

- Compiled with `evmVersion: paris` (no `PUSH0`) so the same bytecode runs on chains that haven't adopted Shanghai.
- Token transfers use Solady's `SafeTransferLib`: tokens that return nothing (USDT) work, tokens that return `false` revert, and addresses without code revert.

## Development

```bash
npm install
npm test
npm run gas-report
```
