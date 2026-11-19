// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import "./DisposableSender.sol";
import "solady/src/utils/SafeTransferLib.sol";

/// @title ERC20IndirectSenderSameValue: collects an ERC20 total from the deployer, then sends the same amount to many users
/// @notice The deployer must first approve this contract's predicted address for `_amount * _users.length`
/// @dev One `transferFrom` plus one `transfer` per user; reverts for fee-on-transfer tokens
contract ERC20IndirectSenderSameValue is DisposableSender {
    constructor(address _token, address[] memory _users, uint256 _amount) {
        uint256 length = _validLength(_users.length);
        uint256 sum = _amount * length;
        SafeTransferLib.safeTransferFrom(_token, msg.sender, address(this), sum);
        for (uint256 i; i < length; ++i) {
            SafeTransferLib.safeTransfer(_token, _users[i], _amount);
        }
        emit MultiTransferredERC20(_token, length, sum);
        _dispose();
    }
}
