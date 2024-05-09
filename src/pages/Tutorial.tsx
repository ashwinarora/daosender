import { AVAILABLE_CHAINS, useThePoolz } from "@poolzfinance/reacthelper";
import Example from "../components/Example";
import { useEffect, useState } from "react";

const Tutorial = () => {

  const [supportedChains, setSupportedChains] = useState<any[]>([]);
  const thePoolz = useThePoolz();

  useEffect(() => {
    getSupportedChains()
  }, [AVAILABLE_CHAINS])

  const getSupportedChains = async () => {
    const chains: string[] = []

    for(const [key, value] of AVAILABLE_CHAINS){
      let isMultiSender
      for(const contract of Object.keys(value)) {
        if(contract.toLowerCase().includes("multisenderv2")) {
          isMultiSender = true
          break
        }
      }
      if(isMultiSender) {
        const chainName = await thePoolz.getChaincoinInfo(key)
        chains.push(chainName?.name + " (Chain ID = " + key + ")")
      }
    }
    setSupportedChains(chains)
    console.log(chains)
  }

  return (
    <div className="mx-auto mt-24 mb-36  w-10/12 lg:w-8/12 2xl:w-6/12">
      <h1 className="text-4xl font-medium mb-6 text-blue-900">DaoSend Tokens</h1>
      <div className="mb-12 p-4 bg-blue-50 border border-blue-200 rounded-lg shadow">
        <h2 className="text-2xl font-semibold mb-4 text-blue-800">We are Live on</h2>
        <ul className="list-disc pl-5 space-y-2">
          {
            supportedChains.map((chain) => (
              <li key={chain} className="text-lg font-medium text-gray-700">{chain}</li>
            ))
          }
        </ul>
      </div>
      <div className="mb-8 p-4 border-l-4 border-blue-500 shadow">
        <h2 className="text-3xl font-semibold mb-3 text-blue-800">Getting Ready</h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li className="text-lg text-gray-700">Connect Wallet.</li>
          <li className="text-lg text-gray-700">Select the desired Network and Account.</li>
          <li className="text-lg text-gray-700">Paste the Token Address and wait for Token data to Load.</li>
        </ol>
      </div>
      <div className="mb-8 p-4 border-l-4 border-blue-500 shadow">
        <h2 className="text-3xl font-semibold mb-3 text-blue-800">Prepare Data</h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li className="text-lg text-gray-700">Prepare the Data in the correct format. <Example displayText="Click here to see the Format" classes="inline" /></li>
          <li className="text-lg text-gray-700">Click to upload, Drag n Drop or simply copy the data and click the Paste button.</li>
          <li className="text-lg text-gray-700">Verify the uploaded data.</li>
          <li className="text-lg text-gray-700">If needed, the option to edit and delete individual rows is available.</li>
        </ol>
      </div>
      <div className="mb-8 p-4 border-l-4 border-blue-500 shadow">
        <h2 className="text-3xl font-semibold mb-3 text-blue-800">Review</h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li className="text-lg text-gray-700">Double Check the Total Address and Total Amount of Tokens.</li>
          <li className="text-lg text-gray-700">Review the Fee applicable and Credits available.</li>
          <li className="text-lg text-gray-700">Please note, this is Fee to use DaoSender and not Gas Fee.</li>
        </ol>
      </div>
      <div className="mb-8 p-4 border-l-4 border-blue-500 shadow">
        <h2 className="text-3xl font-semibold mb-3 text-blue-800">Send Transactions</h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li className="text-lg text-gray-700">Send the approval transactions for your token and fee token.</li>
          <li className="text-lg text-gray-700">Depending on the size of your data, it may be split into multiple transactions.</li>
          <li className="text-lg text-gray-700">Click the Send button to Send All Transactions.</li>
          <li className="text-lg text-gray-700">Done!</li>
        </ol>
      </div>
    </div>
  );
};

export default Tutorial;