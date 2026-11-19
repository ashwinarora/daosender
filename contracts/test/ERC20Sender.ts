import { ethers } from 'hardhat';
import { expect } from 'chai';
import { loadFixture } from '@nomicfoundation/hardhat-toolbox/network-helpers';
import {
  SenderName,
  approveAndDeploy,
  deploySender,
  makeAmounts,
  makeUsers,
  parseEvent,
  predictAddress,
  sum,
} from './helpers';

/// Builds constructor args for each ERC20 sender from a token, users and per-user amounts
type Variant = {
  name: SenderName;
  sameValue: boolean;
  args: (token: string, users: string[], amounts: bigint[]) => unknown[];
};

const VARIANTS: Variant[] = [
  { name: 'ERC20DirectSender', sameValue: false, args: (t, u, a) => [t, u, a] },
  { name: 'ERC20DirectSenderSameValue', sameValue: true, args: (t, u, a) => [t, u, a[0]] },
  { name: 'ERC20IndirectSender', sameValue: false, args: (t, u, a) => [t, sum(a), u, a] },
  { name: 'ERC20IndirectSenderSameValue', sameValue: true, args: (t, u, a) => [t, u, a[0]] },
];

describe('ERC20 senders', () => {
  const fixture = async () => {
    const [deployer, other] = await ethers.getSigners();
    const token = await ethers.deployContract('MockERC20');
    const noReturnToken = await ethers.deployContract('NoReturnToken');
    const falseReturnToken = await ethers.deployContract('FalseReturnToken');
    const feeToken = await ethers.deployContract('FeeOnTransferToken');
    const nativeSender = await ethers.getContractFactory('NativeSender');
    return { deployer, other, token, noReturnToken, falseReturnToken, feeToken, nativeSender };
  };

  for (const variant of VARIANTS) {
    describe(variant.name, () => {
      const amountsFor = (count: number) => (variant.sameValue ? Array(count).fill(5n * 10n ** 18n) : makeAmounts(count));

      it('sends tokens after approving the predicted address', async () => {
        const { deployer, token } = await loadFixture(fixture);
        const users = makeUsers(100, 2);
        const amounts = amountsFor(100);
        const total = sum(amounts);
        const before = await token.balanceOf(deployer.address);

        const { address, predicted } = await approveAndDeploy(
          deployer,
          token,
          variant.name,
          variant.args(await token.getAddress(), users, amounts),
          total,
        );

        expect(address).to.equal(predicted);
        for (let i = 0; i < users.length; i++) {
          expect(await token.balanceOf(users[i])).to.equal(amounts[i]);
        }
        expect(await token.balanceOf(deployer.address)).to.equal(before - total);
        expect(await token.balanceOf(address)).to.equal(0n);
        expect(await token.allowance(deployer.address, address)).to.equal(0n);
        expect(await ethers.provider.getCode(address)).to.equal('0x');
      });

      it('emits MultiTransferredERC20', async () => {
        const { deployer, token } = await loadFixture(fixture);
        const amounts = amountsFor(9);
        const { receipt } = await approveAndDeploy(
          deployer,
          token,
          variant.name,
          variant.args(await token.getAddress(), makeUsers(9), amounts),
          sum(amounts),
        );
        const event = await parseEvent(receipt, 'MultiTransferredERC20');
        expect(event?.args.token).to.equal(await token.getAddress());
        expect(event?.args.userCount).to.equal(9n);
        expect(event?.args.totalAmount).to.equal(sum(amounts));
      });

      it('works with tokens that return nothing (USDT style)', async () => {
        const { deployer, noReturnToken } = await loadFixture(fixture);
        const users = makeUsers(10, 3);
        const amounts = amountsFor(10);
        await approveAndDeploy(
          deployer,
          noReturnToken,
          variant.name,
          variant.args(await noReturnToken.getAddress(), users, amounts),
          sum(amounts),
        );
        for (let i = 0; i < users.length; i++) {
          expect(await noReturnToken.balanceOf(users[i])).to.equal(amounts[i]);
        }
      });

      it('reverts when a token returns false', async () => {
        const { deployer, falseReturnToken } = await loadFixture(fixture);
        const amounts = amountsFor(3);
        await expect(
          approveAndDeploy(
            deployer,
            falseReturnToken,
            variant.name,
            variant.args(await falseReturnToken.getAddress(), makeUsers(3), amounts),
            sum(amounts) - 1n,
          ),
        ).to.be.reverted;
      });

      it('reverts without approval', async () => {
        const { deployer, token } = await loadFixture(fixture);
        const amounts = amountsFor(3);
        await expect(
          deploySender(deployer, variant.name, variant.args(await token.getAddress(), makeUsers(3), amounts)),
        ).to.be.reverted;
      });

      it('reverts safely when another transaction takes the predicted nonce', async () => {
        const { deployer, other, token } = await loadFixture(fixture);
        const amounts = amountsFor(3);
        const predicted = await predictAddress(deployer, 1);
        await (await token.approve(predicted, sum(amounts))).wait();
        await (await deployer.sendTransaction({ to: other.address, value: 1n })).wait();

        await expect(
          deploySender(deployer, variant.name, variant.args(await token.getAddress(), makeUsers(3), amounts)),
        ).to.be.reverted;
        expect(await token.allowance(deployer.address, predicted)).to.equal(sum(amounts));
      });

      it('reverts when the token has no code', async () => {
        const { deployer, other } = await loadFixture(fixture);
        const amounts = amountsFor(3);
        await expect(deploySender(deployer, variant.name, variant.args(other.address, makeUsers(3), amounts))).to.be
          .reverted;
      });

      it('reverts on an empty list', async () => {
        const { deployer, token, nativeSender } = await loadFixture(fixture);
        const args = variant.sameValue
          ? [await token.getAddress(), [], 1n]
          : variant.name === 'ERC20IndirectSender'
            ? [await token.getAddress(), 0n, [], []]
            : [await token.getAddress(), [], []];
        await expect(deploySender(deployer, variant.name, args)).to.be.revertedWithCustomError(
          nativeSender,
          'ArrayZeroLength',
        );
      });

      if (!variant.sameValue) {
        it('reverts when users and amounts differ in length', async () => {
          const { deployer, token, nativeSender } = await loadFixture(fixture);
          const args = variant.args(await token.getAddress(), makeUsers(3), makeAmounts(2));
          await expect(deploySender(deployer, variant.name, args))
            .to.be.revertedWithCustomError(nativeSender, 'LengthMismatch')
            .withArgs(3, 2);
        });
      }
    });
  }

  describe('fee-on-transfer tokens', () => {
    it('work with the direct sender', async () => {
      const { deployer, feeToken } = await loadFixture(fixture);
      const users = makeUsers(5, 4);
      const amounts = makeAmounts(5);
      await approveAndDeploy(
        deployer,
        feeToken,
        'ERC20DirectSender',
        [await feeToken.getAddress(), users, amounts],
        sum(amounts),
      );
      for (let i = 0; i < users.length; i++) {
        expect(await feeToken.balanceOf(users[i])).to.equal(amounts[i] - amounts[i] / 100n);
      }
    });

    it('revert with the indirect sender', async () => {
      const { deployer, feeToken } = await loadFixture(fixture);
      const amounts = makeAmounts(5);
      await expect(
        approveAndDeploy(
          deployer,
          feeToken,
          'ERC20IndirectSender',
          [await feeToken.getAddress(), sum(amounts), makeUsers(5), amounts],
          sum(amounts),
        ),
      ).to.be.reverted;
    });
  });

  describe('ERC20IndirectSender total', () => {
    it('reverts when the total does not match the amounts', async () => {
      const { deployer, token, nativeSender } = await loadFixture(fixture);
      const amounts = makeAmounts(3);
      const total = sum(amounts) + 1n;
      await expect(
        approveAndDeploy(
          deployer,
          token,
          'ERC20IndirectSender',
          [await token.getAddress(), total, makeUsers(3), amounts],
          total,
        ),
      )
        .to.be.revertedWithCustomError(nativeSender, 'TotalMismatch')
        .withArgs(total, sum(amounts));
    });
  });
});
