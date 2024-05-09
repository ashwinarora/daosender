// FeeDisplay.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import BigNumber from "bignumber.js";
import FeeDisplay from "../components/FeeDisplay";
import { IERC20Info } from "@poolzfinance/reacthelper";
import { getRandomAddress } from "./utils";

// Mock token data
const mockToken: IERC20Info = {
  symbol: "TT",
  decimals: 18,
  address: getRandomAddress(),
  name: "TestToken",
};

const bn = (value: number | string) =>
  new BigNumber(value).multipliedBy(new BigNumber(10).pow(mockToken.decimals));

describe("FeeDisplay", () => {
  describe("Renders Successfully", () => {
    it("renders correctly with all elements", () => {
      render(
        <FeeDisplay
          balance={bn(10)}
          credits={bn(2)}
          msFee={bn(1)}
          token={mockToken}
          numberOfTxs={1}
        />
      );

      expect(screen.getByText(/Your Balance/)).toBeInTheDocument();
      expect(screen.getByText(/Your Credits/)).toBeInTheDocument();
      expect(screen.getByText(/Dao Sender Fee/)).toBeInTheDocument();
      expect(screen.getByText(/Total Fee for 1 Transaction/)).toBeInTheDocument();
    });

    it("displays 0 ETH when credits are equal to the msFee", () => {
      render(
        <FeeDisplay
          balance={bn(10)}
          credits={bn(3)}
          msFee={bn(3)}
          token={mockToken}
          numberOfTxs={1}
        />
      );
      expect(screen.getByText(`0 ${mockToken.symbol}`)).toBeInTheDocument();
    });

    it("displays 0 ETH when credits exceed msFee", () => {
      render(
        <FeeDisplay
          balance={bn(10)}
          credits={bn(5)}
          msFee={bn(3)}
          token={mockToken}
          numberOfTxs={1}
        />
      );
      expect(screen.getByText(`0 ${mockToken.symbol}`)).toBeInTheDocument();
    });

    it("correctly calculates fee to pay when msFee exceeds credits", () => {
      render(
        <FeeDisplay
          balance={bn(10)}
          credits={bn(1)}
          msFee={bn(3)}
          token={mockToken}
          numberOfTxs={1}
        />
      );
      expect(screen.getByText(`2 ${mockToken.symbol}`)).toBeInTheDocument();
    });
  });
});
