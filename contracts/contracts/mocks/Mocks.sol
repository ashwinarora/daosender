// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @dev Plain ERC20 for testing
contract MockERC20 is ERC20 {
    constructor() ERC20("TestToken", "TEST") {
        _mint(msg.sender, type(uint128).max);
    }
}

/// @dev A believable community token for documentation screenshots
contract ExampleToken is ERC20 {
    constructor() ERC20("Brushstroke", "BRUSH") {
        _mint(msg.sender, 250_000 ether);
    }
}

/// @dev Takes a 1% fee on every transfer, like many meme tokens
contract FeeOnTransferToken is ERC20 {
    constructor() ERC20("FeeToken", "FEE") {
        _mint(msg.sender, type(uint128).max);
    }

    function _update(address from, address to, uint256 value) internal override {
        if (from == address(0) || to == address(0)) return super._update(from, to, value);
        uint256 fee = value / 100;
        super._update(from, address(0), fee);
        super._update(from, to, value - fee);
    }
}

/// @dev Mimics USDT on Ethereum: 6 decimals, and `transfer` and `transferFrom` return nothing
contract NoReturnToken {
    string public constant name = "Tether USD Mock";
    string public constant symbol = "USDTM";
    uint8 public constant decimals = 6;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    constructor() {
        balanceOf[msg.sender] = type(uint128).max;
    }

    function approve(address spender, uint256 amount) external {
        allowance[msg.sender][spender] = amount;
    }

    function transfer(address to, uint256 amount) external {
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
    }

    function transferFrom(address from, address to, uint256 amount) external {
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
    }
}

/// @dev Returns false instead of reverting when a transfer cannot happen
contract FalseReturnToken {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    constructor() {
        balanceOf[msg.sender] = type(uint128).max;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        if (balanceOf[msg.sender] < amount) return false;
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        if (allowance[from][msg.sender] < amount || balanceOf[from] < amount) return false;
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

/// @dev Rejects every ETH transfer
contract RejectETH {
    receive() external payable {
        revert("no ETH");
    }
}
