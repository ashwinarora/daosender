import { IERC20Info } from "@poolzfinance/reacthelper";
import BigNumber from "bignumber.js";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TokenInput from "../components/TokenInput";
import { act, render, screen } from "@testing-library/react";
import { getRandomAddress, getRandomNumberInRange } from "./utils";
import Web3 from "web3";
import userEvent from "@testing-library/user-event";
import { toHumanNumber } from "../utils/utils.ts";

const userAddress = getRandomAddress();
const tokenAddress = getRandomAddress();
const tokenDecimal = getRandomNumberInRange(1, 18);
const userBalance = new BigNumber(getRandomNumberInRange(1, 1000)).multipliedBy(new BigNumber(10).pow(tokenDecimal))

vi.mock("@poolzfinance/reacthelper", () => ({
  useThePoolz: vi.fn(() => ({
    account: userAddress,
    web3: Web3,
    getChaincoinInfo: vi.fn(async () => ({
      nativeCurrency: {
        name: "Ethereum",
        symbol: "ETH",
        decimals: 18
      }
    })),
    balance: userBalance
  }))
}))

vi.mock("../utils/utils", async (importOriginal) => {
  const originalModule = await importOriginal<typeof import('../utils/utils.ts')>()
  return {
    ...originalModule,
    fetchTokenData: vi.fn(async (): Promise<IERC20Info> => {
      return {
        address: tokenAddress,
        decimals: tokenDecimal,
        name: "TestToken",
        symbol: "TT"
      }
    }),
    fetchUserBalance: vi.fn(async (): Promise<BigNumber> => {
      return userBalance
    })
  }
})

describe("TokenInput", () => {
  beforeEach(() => {
    const Wrapper = () => {
      const [tokenAddress, setTokenAddress] = useState<string>("");
      const [tokenData, setTokenData] = useState<IERC20Info | null>(null);
      const [balance, setBalance] = useState<BigNumber | null>(null);
  
      return <TokenInput 
        tokenAddress={tokenAddress}
        setTokenAddress={setTokenAddress}
        tokenData={tokenData}
        setTokenData={setTokenData}
        balance={balance}
        setBalance={setBalance}
      />;
    }
    render(<Wrapper />);
  })

  it("should render TokenInput", () => {
    expect(screen.getByTestId("token-input")).toBeInTheDocument();
  })

  it("should display correct heading", () => {
    expect(screen.getByText("Input Token Addrress")).toBeInTheDocument();
  })

  it("should display error in case of invalid token address", async () => {
    const input = screen.getByRole("textbox");
    await act(async () => {
      userEvent.type(input, "invalid-address");
    })
    expect(screen.getByText("Invalid Ethereum address format")).toBeInTheDocument();
    expect(input).toHaveValue("invalid-address");
  })

  it("should display correct info after entering valid token address", async () => {
    const input = screen.getByRole("textbox");
    await act(async () => {
      userEvent.type(input, tokenAddress);
    })
    expect(input).toHaveValue(tokenAddress);
    expect(screen.getByText("TestToken")).toBeInTheDocument();
    expect(screen.getByText(`${tokenDecimal} Decimals`)).toBeInTheDocument();
    expect(screen.getByText(`${toHumanNumber(userBalance, tokenDecimal)} TT`)).toBeInTheDocument();
  })

  it("should set maincoin info on clicking on maincoin button", async () => {
    const checkbox = screen.getByRole("checkbox");
    await act(async () => {
      userEvent.click(checkbox);
    })
    expect(screen.getByText("Ethereum")).toBeInTheDocument();
    expect(screen.getByText("18 Decimals")).toBeInTheDocument();
    expect(screen.getByText(`${toHumanNumber(userBalance, 18)} ETH`)).toBeInTheDocument();
  })
})