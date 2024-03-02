import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react"
import { getRandomAddress } from "./utils";
import Home from "../pages/Home";
import { IERC20Info } from "@poolzfinance/reacthelper";
import BigNumber from "bignumber.js";
import { toHumanNumber } from "../utils/utils";

// vi.mock("@poolzfinance/reacthelper", () => ({
//   useThePoolz: vi.fn(() => ({
//     account: getRandomAddress(),
//   }))
// }))

// vi.mock("../utils/utils", () => ({
//   fetchFeeTokenData: vi.fn((): IERC20Info => ({
//     address: getRandomAddress(),
//     decimals: 18,
//     name: "FeeToken",
//     symbol: "FT"
//   })),
//   fetchMsFee: vi.fn(() => new BigNumber(10**18)),
//   fetchTokenData: vi.fn((): IERC20Info => ({
//     address: getRandomAddress(),
//     decimals: 18,
//     name: "TestToken",
//     symbol: "TT"
//   })),
//   fetchUserBalance: vi.fn(() => new BigNumber(10**18)),
//   fetchWhitelistAllowance: vi.fn(() => new BigNumber(0)),
//   fetchMultiSenderWhitelistInfo: vi.fn(() => ({
//     address: getRandomAddress(),
//     id: "0",
//   })),
//   toHumanNumber: vi.fn(toHumanNumber)
// }))

// describe("daosender", () => {
//   it("should render DaoSender", () => {
//     render(<Home />)
//     const header = screen.getByText(/Dao Sender/)
//     expect(header).toBeInTheDocument()
//   })
// });
