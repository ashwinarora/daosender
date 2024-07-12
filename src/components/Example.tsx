import { useState, useRef, useEffect } from "react";
import CSVDownloader from "./CSVDownloader";

interface IExampleProps {
  displayText: string;
  classes?: string;
}

const Example = ({displayText, classes}: IExampleProps) => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const modalRef = useRef<HTMLDivElement>(null);

  const sampleData = [
    {
      address: "0x650eb132b844cecb756819f163e084d76ef23379",
      amount: 32.74861297,
    },
    {
      address: "0x73c539605bfb46700b9a20b022a06690fda17e8f",
      amount: 125.9799094,
    },
    {
      address: "0x91a20bc7a20703b301442f6d766c9a3e3bc7f698",
      amount: 8.392687722,
    },
    {
      address: "0x02efd6198ac0aa382558f7b92f472af62fc98759",
      amount: 198.0337902,
    },
    {
      address: "0xe8893d0a2901d2fd9aed2a1c16fb8d97c1a0a5b0",
      amount: 60.61372376,
    },
  ];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        setIsModalOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className={classes}>
      <button
        onClick={() => setIsModalOpen(true)}
        className="cursor-pointer underline italic"
      >
        {displayText}
      </button>

      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-20"
          id="my-modal"
        >
          <div
            ref={modalRef}
            className="flex flex-col items-center relative text-left top-40 bg-tokenBg mx-auto w-4/5 2xl:w-5/12 shadow-lg rounded-md p-10"
          >
            <div className="w-full text-3xl flex justify-between items-center mb-8">
              <div>Example</div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="cursor-pointer bg-slate-700 p-2 rounded-full hover:bg-slate-900"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="text-xl w-full flex justify-start">
              <p className="w-full lg:w-7/12 text-justify">To utilize the tool, simply enter the wallet address in "Column A" and the token airdrop amount in "Column B".</p>
            </div>
            <div className="bg-gray-900 w-full rounded-lg h-auto m-2 px-4 py-6">
              {
                sampleData.map((data) => (
                  <div key={JSON.stringify(data)} className="flex justify-between">
                    <div>{data.address} , {data.amount}</div>
                  </div>
                ))
              }
            </div>
            <div className="w-full flex justify-between items-center gap-x-2 text-lg">
              <CSVDownloader
                data={sampleData.map(data => [data.address, data.amount])}
                fileName="example"
                headers={["Address", "Amount"]}
                className="p-2 mt-2 w-6/12 border border-neutral-500 text-center text-white rounded-md cursor-pointer hover:bg-gray-900"
              >
                Download Example CSV
              </CSVDownloader>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(
                    sampleData.map(data => [data.address, data.amount]).join("\n")
                  );
                }}
                className="p-2 mt-2 w-6/12 bg-blue-500 text-white rounded-md cursor-pointer hover:bg-blue-700"
              >
                Copy CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Example;
