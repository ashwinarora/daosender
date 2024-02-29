import { IRow } from "@poolzfinance/csvhandler";
import BigNumber from "bignumber.js";
import Web3 from "web3";

export const getRandomAddress = () => {
  const web3 = new Web3();
  return web3.eth.accounts.create().address;
};

const ten = new BigNumber(10);

export const getRandomNumberInRange = (min: number, max: number) => {
  return Math.floor(Math.random() * (max - min + 1) ) + min;
}

const getRandomTokenAmount = () => {
  return new BigNumber(getRandomNumberInRange(1, 100000)).multipliedBy(ten.pow(18));
}

export const getRandomRows = (count: number): IRow[] => {
  const rows: IRow[] = [];
  for (let i = 0; i < count; i++) {
    rows.push({
      address: getRandomAddress(),
      amount: getRandomTokenAmount(),
    })
  }
  return rows;
}

export const getTotalOfRows = (rows: IRow[]): BigNumber => {
  return rows.reduce((acc, row) => acc.plus(row.amount), new BigNumber(0));
}

// export const getTotalOfRowRange = (rows: IRow[], start: number, end: number): BigNumber => {
//   return rows.slice(start, end).reduce((acc, row) => acc.plus(row.amount), new BigNumber(0));
// }

export const getRangeOfRows = (rows: IRow[], start: number, end: number): IRow[] => {
  return rows.slice(start, end);
}