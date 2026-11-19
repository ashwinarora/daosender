// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title DisposableSender: shared errors, events and helpers for the disposable senders
/// @notice Every sender does its whole airdrop inside the constructor and deploys no runtime code.
/// A user deploys a fresh sender per batch, so there is nothing to maintain on any chain.
/// @dev For ERC20 senders the deployer approves the predicted CREATE address
/// (deployer address + next nonce) before sending the deployment transaction.
abstract contract DisposableSender {
    event MultiTransferredETH(uint256 userCount, uint256 totalAmount);
    event MultiTransferredERC20(address indexed token, uint256 userCount, uint256 totalAmount);

    error ArrayZeroLength();
    error LengthMismatch(uint256 users, uint256 amounts);
    error TotalMismatch(uint256 amountProvided, uint256 amountRequired);
    error ETHTransferFail(address user, uint256 amount);

    /// @notice Checks that the user list is not empty, returns its length
    function _validLength(uint256 _users) internal pure returns (uint256) {
        if (_users == 0) revert ArrayZeroLength();
        return _users;
    }

    /// @notice Checks that users and amounts pair up one to one, returns their length
    function _validLength(uint256 _users, uint256 _amounts) internal pure returns (uint256) {
        if (_users != _amounts) revert LengthMismatch(_users, _amounts);
        return _validLength(_users);
    }

    /// @notice Reverts unless the provided amount matches the required amount
    function _validateEqual(uint256 _provided, uint256 _required) internal pure {
        if (_provided != _required) revert TotalMismatch(_provided, _required);
    }

    /// @notice Sends ETH to a user, reverts on failure
    /// @dev Ignores return data so a recipient cannot make the sender pay to copy it
    function _sendETH(address _user, uint256 _amount) internal {
        bool success;
        assembly {
            success := call(gas(), _user, _amount, 0, 0, 0, 0)
        }
        if (!success) revert ETHTransferFail(_user, _amount);
    }

    /// @notice Ends the constructor without storing any runtime code
    /// @dev Skips the 200 gas per byte code deposit; the address keeps no code and holds no funds
    function _dispose() internal pure {
        assembly {
            return(0, 0)
        }
    }
}
