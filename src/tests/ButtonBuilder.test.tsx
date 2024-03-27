import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { getRandomAddress, getRandomNumberInRange, getRangeOfRows, getTotalOfRows } from "./utils";
import BigNumber from "bignumber.js";
import ButtonBuilder, { IButtonBuilderProps } from "../components/ButtonBuilder";
import { toHumanNumber } from "../utils/utils.ts";
import * as UtilsModule from "../utils/utils.ts";
import userEvent from '@testing-library/user-event'
import { act } from "react-dom/test-utils";
import mockData from "./mockData.json"
import { IRow } from "@poolzfinance/csvhandler";

const targetRows = 500;
const allRows: IRow[] = mockData.map(r => ({...r,  amount: new BigNumber(r.amount)})).splice(0, targetRows);
const userAddress = getRandomAddress();
const multiSenderAddress = getRandomAddress();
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
  credits: new BigNumber(0),
  whitelist: {
    address: getRandomAddress(),
    id: "0",
  }
}

vi.mock("@poolzfinance/reacthelper", () => ({
  useThePoolz: vi.fn(() => ({
    account: userAddress,
    multiSenderContract: {
      address: multiSenderAddress,
    }
  }))
}))


vi.mock("../utils/utils", async (importOriginal) => {
  const originalModule = await importOriginal<typeof import('../utils/utils.ts')>()
  return {
    ...originalModule,
    fetchMsUserLimit: vi.fn(async () => new BigNumber(userLimit)),
    fetchTokenAllowance: vi.fn(async (...params) => {
      const tokenAddress = params[1]
      if(tokenAddress === builderProps.token?.address){
        return getTotalOfRows(allRows)
      }
      const buttonNeeded = Math.ceil(allRows.length / userLimit)
      return builderProps.fee.multipliedBy(buttonNeeded)
    }),
  }
})

describe("ButtonBuilder", () => {
  const buttonNeeded = Math.ceil(allRows.length / userLimit)

  beforeEach(async () => {
    cleanup()
    render(<ButtonBuilder {...builderProps} />)
    await waitFor(() => {
      expect(screen.getByTestId("buttons-container")).toBeInTheDocument()
    })
  })

  it("should render ButtonBuilder", async () => {
    const container = screen.getByTestId("buttons-container")
    expect(container.children.length).toBe(buttonNeeded)
  });
  
  it("button should display correct information", () => {
    const container = screen.getByTestId("buttons-container")
    for (let i = 0; i < buttonNeeded; i++) {
      const button = container.children[i]
      const rowRange = getRangeOfRows(allRows, i * userLimit, (i + 1) * userLimit)
      const total = getTotalOfRows(rowRange)
      expect(button).toHaveTextContent(`${toHumanNumber(total)} ${builderProps.token?.symbol}`)
      expect(button).toHaveTextContent(`${rowRange.length} Addresses`)
      expect(button).toHaveTextContent(`${i + 1}/${buttonNeeded}`)
    }
  })

  it("should MultiSend correct data",async () => {
    const container = screen.getByTestId("buttons-container")
    const spy = vi.spyOn(UtilsModule, "MultiSend")
    spy.mockImplementation(async () => {
      return "0x1234567890"
    })
    for (let i = 0; i < buttonNeeded; i++) {
      const button = container.children[i]
      const rowRange = getRangeOfRows(allRows, i * userLimit, (i + 1) * userLimit)
      act(async () => {
        await userEvent.click(button.children[0])
      })
      expect(spy).toHaveBeenCalled()
      expect(spy).toHaveBeenCalledWith(
        {
          account: userAddress,
          multiSenderContract: {
            address: multiSenderAddress,
          }
        },
        tokenAddress,
        rowRange.map((row) => row.address),
        rowRange.map((row) => row.amount),
        userAddress,
        {value: "0"}
      )
    }
    expect(spy).toHaveBeenCalledTimes(buttonNeeded)
  })
});
