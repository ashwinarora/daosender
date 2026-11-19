import { ethers } from 'hardhat';
import { expect } from 'chai';
import { loadFixture } from '@nomicfoundation/hardhat-toolbox/network-helpers';
import { deploySender, makeAmounts, makeUsers, parseEvent, sum } from './helpers';

describe('Native senders', () => {
  const fixture = async () => {
    const [deployer] = await ethers.getSigners();
    const nativeSender = await ethers.getContractFactory('NativeSender');
    const rejectETH = await ethers.deployContract('RejectETH');
    return { deployer, nativeSender, rejectETH };
  };

  describe('NativeSender', () => {
    it('sends different amounts to every user', async () => {
      const { deployer } = await loadFixture(fixture);
      const users = makeUsers(100);
      const amounts = makeAmounts(100);
      const total = sum(amounts);
      const before = await ethers.provider.getBalance(deployer.address);

      const { receipt } = await deploySender(deployer, 'NativeSender', [users, amounts], total);

      for (let i = 0; i < users.length; i++) {
        expect(await ethers.provider.getBalance(users[i])).to.equal(amounts[i]);
      }
      const gasCost = receipt.gasUsed * receipt.gasPrice;
      expect(await ethers.provider.getBalance(deployer.address)).to.equal(before - total - gasCost);
    });

    it('leaves no code and no funds behind', async () => {
      const { deployer } = await loadFixture(fixture);
      const amounts = makeAmounts(5);
      const { address } = await deploySender(deployer, 'NativeSender', [makeUsers(5), amounts], sum(amounts));
      expect(await ethers.provider.getCode(address)).to.equal('0x');
      expect(await ethers.provider.getBalance(address)).to.equal(0n);
    });

    it('emits MultiTransferredETH', async () => {
      const { deployer } = await loadFixture(fixture);
      const amounts = makeAmounts(7);
      const { receipt } = await deploySender(deployer, 'NativeSender', [makeUsers(7), amounts], sum(amounts));
      const event = await parseEvent(receipt, 'MultiTransferredETH');
      expect(event?.args.userCount).to.equal(7n);
      expect(event?.args.totalAmount).to.equal(sum(amounts));
    });

    it('reverts when users and amounts differ in length', async () => {
      const { deployer, nativeSender } = await loadFixture(fixture);
      await expect(deploySender(deployer, 'NativeSender', [makeUsers(3), makeAmounts(2)], 0n))
        .to.be.revertedWithCustomError(nativeSender, 'LengthMismatch')
        .withArgs(3, 2);
    });

    it('reverts on an empty list', async () => {
      const { deployer, nativeSender } = await loadFixture(fixture);
      await expect(deploySender(deployer, 'NativeSender', [[], []], 0n)).to.be.revertedWithCustomError(
        nativeSender,
        'ArrayZeroLength',
      );
    });

    it('reverts when too much value is sent', async () => {
      const { deployer, nativeSender } = await loadFixture(fixture);
      const amounts = makeAmounts(3);
      await expect(deploySender(deployer, 'NativeSender', [makeUsers(3), amounts], sum(amounts) + 1n))
        .to.be.revertedWithCustomError(nativeSender, 'TotalMismatch')
        .withArgs(sum(amounts) + 1n, sum(amounts));
    });

    it('reverts when too little value is sent', async () => {
      const { deployer, nativeSender } = await loadFixture(fixture);
      const amounts = makeAmounts(3);
      await expect(
        deploySender(deployer, 'NativeSender', [makeUsers(3), amounts], sum(amounts) - 1n),
      ).to.be.revertedWithCustomError(nativeSender, 'ETHTransferFail');
    });

    it('reverts when a user rejects ETH', async () => {
      const { deployer, nativeSender, rejectETH } = await loadFixture(fixture);
      const users = [...makeUsers(2), await rejectETH.getAddress()];
      const amounts = makeAmounts(3);
      await expect(deploySender(deployer, 'NativeSender', [users, amounts], sum(amounts)))
        .to.be.revertedWithCustomError(nativeSender, 'ETHTransferFail')
        .withArgs(users[2], amounts[2]);
    });
  });

  describe('NativeSenderSameValue', () => {
    it('sends the same amount to every user', async () => {
      const { deployer } = await loadFixture(fixture);
      const users = makeUsers(100, 1);
      const amount = 12345n;
      const { address } = await deploySender(deployer, 'NativeSenderSameValue', [users, amount], amount * 100n);
      for (const user of users) {
        expect(await ethers.provider.getBalance(user)).to.equal(amount);
      }
      expect(await ethers.provider.getCode(address)).to.equal('0x');
    });

    it('reverts when the value does not match', async () => {
      const { deployer, nativeSender } = await loadFixture(fixture);
      await expect(deploySender(deployer, 'NativeSenderSameValue', [makeUsers(4), 10n], 39n))
        .to.be.revertedWithCustomError(nativeSender, 'TotalMismatch')
        .withArgs(39n, 40n);
    });

    it('reverts on an empty list', async () => {
      const { deployer, nativeSender } = await loadFixture(fixture);
      await expect(deploySender(deployer, 'NativeSenderSameValue', [[], 10n], 0n)).to.be.revertedWithCustomError(
        nativeSender,
        'ArrayZeroLength',
      );
    });
  });
});
