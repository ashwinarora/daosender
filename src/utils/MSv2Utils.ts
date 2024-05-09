import { IRow } from "@poolzfinance/csvhandler";
import { IERC20Info, IThePoolzInterface } from "@poolzfinance/reacthelper";
import BigNumber from "bignumber.js";
import { fetchTokenData, zeroAdddress } from "./utils";

export const ethMethods = [
  "MultiSendETH",
  "MultiSendETHSameValue",
] as const
export const ercMethods = [
  "MultiSendERC20Indirect",
  "MultiSendERC20IndirectSameValue",
  "MultiSendERC20Direct",
  "MultiSendERC20DirectSameValue",
] as const

export const isGasError = (error: unknown): boolean => {
  // @ts-expect-error error is not a string
  const errMsg = error.message as string
  const jsonStart = errMsg.indexOf('{')
  const jsonEnd = errMsg.lastIndexOf('}')
  const e = JSON.parse(errMsg.substring(jsonStart, jsonEnd + 1)) // extracting the error object from the error message
  return e.code === -32000 // error code for gas error
}

export const runEstimation = async (thePoolz: IThePoolzInterface, senderInfo: Parameters<typeof getValueToSend>[0]) => {
  const {rowsRange: rows, token, feeToken, feeAmount, credits} = senderInfo
  let totalButtons = 1
  const isSameValue = rows.every(row => row.amount.isEqualTo(rows[0].amount))
  const methods = token.address === zeroAdddress ? ethMethods : ercMethods
  const blockGasLimit = await getBlockGasLimit(thePoolz)
  console.log(blockGasLimit)
  while(true) {
    const userLimit = Math.ceil(rows.length / totalButtons)
    const rowsRange = rows.slice(0, userLimit)
    const estimations: Map<typeof methods[number], number> = new Map()
    const estimatePromises = []
    const value = getValueToSend({rowsRange, token, feeToken, feeAmount, credits}).toFixed(0)
    for(const method of methods) {
      if(method.includes("SameValue") && !isSameValue) continue
      const formattedData = getFormattedData(method, rowsRange, token)
      estimatePromises.push(
        thePoolz.multiSenderV2Contract?.contract.methods[method](...formattedData).estimateGas({from: thePoolz.account, value})
          .then((res: number) => {
            estimations.set(method, res)
          })
          .catch((err: any) => {
            if(!isGasError(err)) {
              throw new Error("Failed to estimate gas due to Non Gas Error")
            }
            console.log(err)
          })
      )
    }
    await Promise.allSettled(estimatePromises)
    console.log(estimations)
    estimations.forEach((value, key) => {
      console.log(key, (value / blockGasLimit) * 100) 
    })
    if(estimations.size === 0) {
      totalButtons++
    } else {
      const lowestEstimation = Math.min(...Array.from(estimations.values()))
      const lowestEstimationMethod = Array.from(estimations.keys()).find(key => estimations.get(key) === lowestEstimation)
      if((lowestEstimation / blockGasLimit) * 100 > 50) {  // gas should be less than 50% of block gas limit
        totalButtons++
        continue
      }
      return {
        selectedMethod: lowestEstimationMethod,
        userLimit,
      }
    }
  }
}

export const getValueToSend = (info: {rowsRange: IRow[], token: IERC20Info, feeToken: IERC20Info, feeAmount: BigNumber, credits: BigNumber}) => {
  const {rowsRange, token, feeToken, feeAmount, credits} = info
  if(!token) return new BigNumber(0)
  const feeToPay = feeAmount.minus(credits).isNegative() ? new BigNumber(0) : feeAmount.minus(credits);
  const sumOfAmounts = rowsRange.reduce((acc, row) => acc.plus(row.amount), new BigNumber(0))
  const ethFee = feeToken?.address === zeroAdddress ? feeToPay : new BigNumber(0)
  const value = token.address === zeroAdddress ? sumOfAmounts.plus(ethFee) : ethFee
  return value
}

export const getFormattedData = (
  methodName: typeof ercMethods[number] | typeof ethMethods[number],
  rows: IRow[],
  token: IERC20Info
) => {
  if(token.address === zeroAdddress) {
    switch (methodName) {
      case "MultiSendETH": {
        const data =  rows.map(row => {
          return {
            user: row.address,
            amount: row.amount.toFixed(0),
          }
        })
        return [data]
      }
  
      case "MultiSendETHSameValue": {
        const isSameValue = rows.every(row => row.amount.isEqualTo(rows[0].amount))
        if (!isSameValue) {
          throw new Error("All rows should have the same amount")
        }
        const allAddresses = rows.map(row => row.address)
        return [allAddresses, rows[0].amount.toFixed(0)]
      }

      default: {
        throw new Error("Invalid method name");
      }
    }
  } else {
    switch(methodName) {
      case "MultiSendERC20Indirect": {
        const tokenData = rows.map(rows => {
          return {
            user: rows.address,
            amount: rows.amount.toFixed(0),
          }
        })
        return [token.address, getSumOfRows(rows).toFixed(0), tokenData]
      }
    
      case "MultiSendERC20IndirectSameValue": {
        const isSameValueToken = rows.every(row => row.amount.isEqualTo(rows[0].amount))
        if (!isSameValueToken) {
          throw new Error("All rows should have the same amount")
        }
        const allAddressesToken = rows.map(row => row.address)
        return [token.address, allAddressesToken, rows[0].amount.toFixed(0)]
      }
    
      case "MultiSendERC20Direct": {
        const tokenData = rows.map(row => {
          return {
            user: row.address,
            amount: row.amount.toFixed(0),
          }
        })
        return [token.address, tokenData]
      }
    
      case "MultiSendERC20DirectSameValue": {
        const isSameValue = rows.every(row => row.amount.isEqualTo(rows[0].amount))
        if (!isSameValue) {
          throw new Error("All rows should have the same amount")
        }
        const allAddresses = rows.map(row => row.address)
        return [token.address, allAddresses, rows[0].amount.toFixed(0)]
      }
    
      default: {
        throw new Error("Invalid method name");
      }
    }
  }
}

export const getBlockGasLimit = async (thePoolz: IThePoolzInterface) => {
  try {
    const blockGasLimit = await thePoolz.web3.eth.getBlock("latest")
    return blockGasLimit.gasLimit
  } catch (error) {
    console.log(error)
    throw new Error("Failed to fetch block gas limit")
  }
}

export const getSumOfRows = (rows: IRow[]): BigNumber => {
  return rows.reduce((acc, row) => acc.plus(row.amount), new BigNumber(0))
}

export const MultiSend = async (
  thePoolz: IThePoolzInterface,
  fromAddress: string,
  token: IERC20Info,
  selectedMethod: typeof ercMethods[number] | typeof ethMethods[number],
  rows: IRow[],
  value: BigNumber
) => {
  const formattedData = getFormattedData(selectedMethod, rows, token)
  const functionCall = thePoolz.multiSenderV2Contract?.contract.methods[selectedMethod](...formattedData)
  const [gas, gasPrice] = await Promise.all([
    functionCall.estimateGas({ from: fromAddress, value: value.toFixed(0) }),
    thePoolz.web3.eth.getGasPrice()
  ])
  const tx = await functionCall.send({ from: fromAddress, value: value.toFixed(0), gasLimit: gas, gasPrice });
  return tx;
}

export const fetchFeeInfoMSv2 = async (thePoolz: IThePoolzInterface, user: string) => {
  const feeTokenPromise = thePoolz.multiSenderV2Contract?.contract.methods.FeeToken().call();
  const feeAmountPromise = thePoolz.multiSenderV2Contract?.contract.methods.FeeAmount().call();
  const creditsPromise = thePoolz.multiSenderV2Contract?.contract.methods.getCredits(user).call();
  const [feeToken, feeAmount, credits] = await Promise.all([feeTokenPromise, feeAmountPromise, creditsPromise])
  const feeTokenData = await fetchTokenData(thePoolz, feeToken)
  return {feeTokenData, feeAmount: new BigNumber(feeAmount), credits: new BigNumber(credits)}
}