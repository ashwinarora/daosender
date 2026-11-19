// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import "./DisposableSender.sol";
import "solady/src/utils/SafeTransferLib.sol";

/// @title ERC20IndirectSender: collects an ERC20 total from the deployer, then sends different amounts to many users
/// @notice The deployer must first approve this contract's predicted address for `_totalAmount`,
/// which must equal the sum of `_amounts`
/// @dev One `transferFrom` plus one `transfer` per user; reverts for fee-on-transfer tokens
contract ERC20IndirectSender is DisposableSender {
    constructor(
        address _token,
        uint256 _totalAmount,
        address[] memory _users,
        uint256[] memory _amounts
    ) {
        uint256 length = _validLength(_users.length, _amounts.length);
        SafeTransferLib.safeTransferFrom(_token, msg.sender, address(this), _totalAmount);
        uint256 sum;
        for (uint256 i; i < length; ++i) {
            SafeTransferLib.safeTransfer(_token, _users[i], _amounts[i]);
            sum += _amounts[i];
        }
        _validateEqual(_totalAmount, sum);
        emit MultiTransferredERC20(_token, length, sum);
        _dispose();
    }
}
