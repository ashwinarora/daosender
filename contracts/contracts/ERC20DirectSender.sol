// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import "./DisposableSender.sol";
import "solady/src/utils/SafeTransferLib.sol";

/// @title ERC20DirectSender: sends different amounts of an ERC20 straight from the deployer to many users
/// @notice The deployer must first approve this contract's predicted address for the sum of `_amounts`
/// @dev One `transferFrom` per user; works with fee-on-transfer tokens
contract ERC20DirectSender is DisposableSender {
    constructor(address _token, address[] memory _users, uint256[] memory _amounts) {
        uint256 length = _validLength(_users.length, _amounts.length);
        uint256 sum;
        for (uint256 i; i < length; ++i) {
            SafeTransferLib.safeTransferFrom(_token, msg.sender, _users[i], _amounts[i]);
            sum += _amounts[i];
        }
        emit MultiTransferredERC20(_token, length, sum);
        _dispose();
    }
}
