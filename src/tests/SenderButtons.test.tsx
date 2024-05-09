import { IRow } from "@poolzfinance/csvhandler";
import SenderButtons, {
  ISenderButtonsProps,
} from "../components/SenderButtons";
import {
  cleanup,
  render,
  screen,
  act,
} from "@testing-library/react";
import mockData from "./mockData.json";
import {
  getRandomAddress,
  getRandomNumberInRange,
  getRangeOfRows,
  getTotalOfRows,
} from "./utils";
import BigNumber from "bignumber.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { toHumanNumber } from "../utils/utils";
import * as UtilsModule from "../utils/MSv2Utils.ts";
import userEvent from "@testing-library/user-event";

const targetRows = 10;
const allRows: IRow[] = mockData
  .map((r) => ({ ...r, amount: new BigNumber(r.amount) }))
  .splice(0, targetRows);
const userAddress = getRandomAddress();
const multiSenderV2Address = getRandomAddress();
const userLimit = getRandomNumberInRange(
  Math.floor(targetRows * 0.1),
  Math.floor(targetRows * 0.6)
);
const tokenAddress = getRandomAddress();
const feeAddress = getRandomAddress();

const senderProps = {
  rows: allRows,
  token: {
    address: tokenAddress,
    decimals: 18,
    name: "TestToken",
    symbol: "TT",
  },
  feeToken: {
    address: feeAddress,
    decimals: 18,
    name: "FeeToken",
    symbol: "FT",
  },
  fee: new BigNumber(1 ** 18),
  credits: new BigNumber(1 ** 18),
  selectedMethod:
    "MultiSendERC20Indirect" as ISenderButtonsProps["selectedMethod"],
};

vi.mock("@poolzfinance/reacthelper", () => ({
  useThePoolz: vi.fn(() => ({
    account: userAddress,
    multiSenderV2Contract: {
      address: multiSenderV2Address,
    },
  })),
}));

const SenderWrapper = () => {
  const [uLimit, setULimit] = useState(new BigNumber(userLimit));
  const [txReceipts, setTxReceipts] = useState(new Map<number, string>());
  const [miningStatus, setMiningStatus] = useState(new Map<number, boolean>());

  return (
    <SenderButtons
      rows={allRows}
      userLimit={uLimit}
      token={senderProps.token}
      feeToken={senderProps.feeToken}
      fee={senderProps.fee}
      credits={senderProps.credits}
      selectedMethod={senderProps.selectedMethod}
      setUserLimit={setULimit}
      txReceipts={txReceipts}
      setTxReceipts={setTxReceipts}
      miningStatus={miningStatus}
      setMiningStatus={setMiningStatus}
    />
  );
};

describe("SenderButtons", () => {
  const buttonNeeded = Math.ceil(allRows.length / userLimit);

  beforeEach(() => {
    cleanup();
    render(<SenderWrapper />);
  });

  it("should render", async () => {
    const container = screen.getByTestId("buttons-container");
    expect(screen.getByTestId("advance-settings")).toBeInTheDocument();
    screen.debug();
    for (let i = 0; i < buttonNeeded; i++) {
      const button = container.children[i];
      const rowRange = getRangeOfRows(
        allRows,
        i * userLimit,
        (i + 1) * userLimit
      );
      const total = getTotalOfRows(rowRange);
      expect(button).toHaveTextContent(
        `${toHumanNumber(total)} ${senderProps.token?.symbol}`
      );
      expect(button).toHaveTextContent(`${rowRange.length} Addresses`);
      expect(button).toHaveTextContent(`${i + 1}/${buttonNeeded}`);
    }
  });

  it("should MultiSend correct data", async () => {
    const container = screen.getByTestId("buttons-container");
    const spy = vi.spyOn(UtilsModule, "MultiSend");
    spy.mockImplementation(async () => {
      return "0x1234567890";
    });
    for (let i = 0; i < buttonNeeded; i++) {
      const button = container.children[i];
      const rowRange = getRangeOfRows(
        allRows,
        i * userLimit,
        (i + 1) * userLimit
      );
      act(async () => {
        await userEvent.click(button.children[0]);
      });
      expect(spy).toHaveBeenCalled();
      expect(spy).toHaveBeenCalledWith(
        {
          account: userAddress,
          multiSenderV2Contract: {
            address: multiSenderV2Address,
          },
        },
        userAddress,
        senderProps.token,
        senderProps.selectedMethod,
        rowRange,
        new BigNumber(0),
      );
    }
    expect(spy).toHaveBeenCalledTimes(buttonNeeded);
  });
});
