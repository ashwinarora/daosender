export const HowItWorks = () => (
  <section aria-labelledby="how-heading" className="mt-14 max-w-3xl">
    <h2 id="how-heading" className="text-xl font-semibold">
      How it works
    </h2>
    <p className="mt-3 text-ink-soft">
      For each batch, your wallet creates a small one-time contract that pays everyone in it, then disappears. It keeps no
      money, no permissions and no code. For tokens, you first allow exactly that batch's total and nothing more. If any single
      payment in a batch fails, the whole batch is cancelled, so nobody ends up half paid.
    </p>
    <details className="mt-4 group">
      <summary className="cursor-pointer font-medium text-blue">Technical details</summary>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-soft">
        <li>
          Each batch is one contract-creation transaction. The constructor performs every transfer and returns no runtime code,
          so nothing stays deployed and there is no owner, admin key or fee.
        </li>
        <li>
          Token approvals go to the address your account's next nonce will create, for the exact batch total. Only that one
          deployment can use the allowance.
        </li>
        <li>
          Batches fit Ethereum's per-transaction gas cap (EIP-7825) and the 49,152-byte initcode limit (EIP-3860). The cheapest
          contract variant is picked by simulation for every batch.
        </li>
        <li>
          Needs a regular wallet (an EOA). Safe and other smart-contract wallets can't send contract-creation transactions
          directly.
        </li>
        <li>
          No server: the app reads the chain through public RPC endpoints, or your own, and keeps history in this browser. The
          contracts are open source under the MIT license.
        </li>
      </ul>
    </details>
  </section>
);
