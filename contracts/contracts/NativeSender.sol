// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import "./DisposableSender.sol";

/// @title NativeSender: sends different amounts of the chain's native coin to many users
/// @notice `msg.value` must equal the sum of `_amounts`
contract NativeSender is DisposableSender {
    constructor(address[] memory _users, uint256[] memory _amounts) payable {
        uint256 length = _validLength(_users.length, _amounts.length);
        uint256 sum;
        for (uint256 i; i < length; ++i) {
            _sendETH(_users[i], _amounts[i]);
            sum += _amounts[i];
        }
        _validateEqual(msg.value, sum);
        emit MultiTransferredETH(length, sum);
        _dispose();
    }
}
