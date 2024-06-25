import { useState } from "react";

const steps = {
  "Getting Ready": [
    "Connect Wallet.",
    "Select the desired Network and Account.",
    "Paste the Token Address and wait for Token data to Load."
  ],
  "Prepare Data": [
    "Prepare the Data in the correct format.",
    "Click to upload, Drag n Drop or simply copy the data and click the Paste button.",
    "Please note, this is Fee to use DaoSender and not Gas Fee.",
    "If needed, the option to edit and delete individual rows is available."
  ],
  "Review": [
    "Double Check the Total Address and Total Amount of Tokens.",
    "Review the Fee applicable and Credits available.",
    "Please note, this is Fee to use DaoSender and not Gas Fee."
  ],
  "Send Transactions": [
    "Send the approval transactions for your token and fee token.",
    "Depending on the size of your data, it may be split into multiple transactions.",
    "Click the Send button to Send All Transactions.",
    "Done"
  ]
};
const Tutorial = () => {
  const [currentStep, setCurrentStep] = useState<keyof typeof steps>('Getting Ready');

  return (
    <div className="mx-auto mt-24 mb-36 w-8/12 lg:w-8/12 2xl:w-6/12">
      <div className="w-full max-h-36 h-auto p-10 flex flex-col justify-center items-center gap-2.5 bg-gray-800 rounded-2xl">
        <div className="w-5/12 text-center text-white text-3xl font-bold">Tutorial to use DaoSender</div>
        <div className="w-7/12 text-center text-neutral-400 text-base">With a few simple steps you can send any token to hundreds of accounts at once. To get started you can watch the video tutorial.</div>
      </div>
      <div className="w-full h-auto p-10 mt-10 flex flex-col justify-center items-center gap-2.5 bg-gray-800 rounded-2xl">
        <div className="w-full text-center text-white font-bold text-4xl">How to send ERC20 tokens to multiple addresses</div>
        <div className="w-full mt-8 flex flex-row justify-between items-start">
          <div className="flex flex-col gap-y-1 ">
            {
              Object.keys(steps).map((step) => (
                <button
                  key={step}
                  className={`text-xl text-left cursor-pointer px-4 py-2
                    ${currentStep === step ? 'text-white bg-sky-950 border-t border-blue-600' : 'text-neutral-400'}
                  `}
                  onClick={() => setCurrentStep(step as keyof typeof steps)}
                >
                  {step}
                </button>
              ))
            }
          </div>
          <div className="w-9/12 h-auto  flex flex-col bg-gray-700 px-8 py-2  items-start justify-start gap-y-4">
            <div className="text-2xl">{currentStep}</div>
            {
              steps[currentStep].map((step, index) => (
                <div key={step} className="flex flex-row gap-x-4 items-center">
                  <div className="text-white text-xl">{index + 1}.</div>
                  <div className="text-neutral-300 text-xl">{step}</div>
                </div>
              ))
            }
          </div>
        </div>
      </div>
    </div>
  );
};

export default Tutorial;