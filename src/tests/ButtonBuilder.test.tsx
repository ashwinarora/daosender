import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitForElementToBeRemoved, act } from "@testing-library/react";
import { getRandomAddress, getRandomNumberInRange, getTotalOfRows } from "./utils";
import BigNumber from "bignumber.js";
import ButtonBuilder, { IButtonBuilderProps } from "../components/ButtonBuilder";
import userEvent from '@testing-library/user-event'
import mockData from "./mockData.json"
import { IRow } from "@poolzfinance/csvhandler";

const targetRows = 500;
const allRows: IRow[] = mockData.map(r => ({...r,  amount: new BigNumber(r.amount)})).splice(0, targetRows);
const userAddress = getRandomAddress();
const multiSenderV2Address = getRandomAddress();
const userLimit = getRandomNumberInRange(Math.floor(targetRows * 0.1), Math.floor(targetRows * 0.6))
const tokenAddress = getRandomAddress()
const feeAddress = getRandomAddress()

const builderProps: IButtonBuilderProps = {
  rows: allRows,
  token: {
    address: tokenAddress,
    decimals: 18,
    name: "TestToken",
    symbol: "TT"
  },
  totalAmount: getTotalOfRows(allRows),
  tokenBalance: getTotalOfRows(allRows).multipliedBy(2),
  feeToken: {
    address: feeAddress,
    decimals: 18,
    name: "FeeToken",
    symbol: "FT"
  },
  fee: new BigNumber(1**18),
  feeBalance: new BigNumber(1**18).multipliedBy(allRows.length),
  credits: new BigNumber(1**18),
  setNumberOfTxs: vi.fn()
}

vi.mock("@poolzfinance/reacthelper", () => ({
  useThePoolz: vi.fn(() => ({
    account: userAddress,
    multiSenderV2Contract: {
      address: multiSenderV2Address,
    }
  }))
}))


vi.mock("../utils/utils", async (importOriginal) => {
  const originalModule = await importOriginal<typeof import('../utils/utils.ts')>()
  return {
    ...originalModule,
    fetchTokenAllowance: vi.fn(async (...params) => {
      const tokenAddress = params[1]
      if(tokenAddress === builderProps.token?.address){
        return getTotalOfRows(allRows)
      } else {
        const buttonNeeded = Math.ceil(allRows.length / userLimit)
        return builderProps.fee.multipliedBy(buttonNeeded)
      }
    }),
  }
})

vi.mock("../utils/MSv2Utils.ts", async (importOriginal) => {
  const originalModule = await importOriginal<typeof import('../utils/MSv2Utils.ts')>()
  return {
    ...originalModule,
    runEstimation: vi.fn(async () => {
      return {
        selectedMethod: "MultiSendERC20Indirect",
        userlimit: userLimit,
      }
    }),
  }
})

describe("ButtonBuilder", () => {
  beforeEach(async () => {
    cleanup()
    render(<ButtonBuilder {...builderProps} />)
  })
  
  it("should render ButtonBuilder", async () => {
    await waitForElementToBeRemoved(() => screen.queryByTestId('allowance-button'));
    const estimateButton = screen.getByTestId('estimate-button');
    expect(estimateButton).toBeInTheDocument()
    act( () => {
      userEvent.click(estimateButton)
    })
    const loader = screen.getByTestId('loading-spinner');
    expect(loader).toBeInTheDocument()
  });
  
});
