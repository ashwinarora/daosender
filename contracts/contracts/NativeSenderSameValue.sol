// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import "./DisposableSender.sol";

/// @title NativeSenderSameValue: sends the same amount of the chain's native coin to many users
/// @notice `msg.value` must equal `_amount * _users.length`
contract NativeSenderSameValue is DisposableSender {
    constructor(address[] memory _users, uint256 _amount) payable {
        uint256 length = _validLength(_users.length);
        uint256 sum = _amount * length;
        _validateEqual(msg.value, sum);
        for (uint256 i; i < length; ++i) {
            _sendETH(_users[i], _amount);
        }
        emit MultiTransferredETH(length, sum);
        _dispose();
    }
}
