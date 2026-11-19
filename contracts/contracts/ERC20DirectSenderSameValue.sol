// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import "./DisposableSender.sol";
import "solady/src/utils/SafeTransferLib.sol";

/// @title ERC20DirectSenderSameValue: sends the same amount of an ERC20 straight from the deployer to many users
/// @notice The deployer must first approve this contract's predicted address for `_amount * _users.length`
/// @dev One `transferFrom` per user; works with fee-on-transfer tokens
contract ERC20DirectSenderSameValue is DisposableSender {
    constructor(address _token, address[] memory _users, uint256 _amount) {
        uint256 length = _validLength(_users.length);
        for (uint256 i; i < length; ++i) {
            SafeTransferLib.safeTransferFrom(_token, msg.sender, _users[i], _amount);
        }
        emit MultiTransferredERC20(_token, length, _amount * length);
        _dispose();
    }
}
