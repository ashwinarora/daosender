import { useState, useRef, useEffect } from "react";
import TelegramWhite from "../assets/TelegramWhite.svg";

interface IExampleProps {
  classes?: string;
}

const VIPDialog = ({ classes }: IExampleProps) => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const modalRef = useRef<HTMLDivElement>(null);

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
        className="px-5 py-3.5 rounded-lg border border-slate-800 justify-center items-center gap-2.5 flex text-xl hover:bg-slate-900"
      >
        VIP
      </button>
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-20"
          id="my-modal"
        >
          <div
            ref={modalRef}
            className="flex flex-col items-center relative text-left top-40 bg-slate-900 mx-auto w-5/12 shadow-lg rounded-2xl p-10"
          >
            <div className="w-full text-3xl flex justify-between items-center mb-8">
              <div>VIP Access</div>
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
            <div className="w-80 h-48 flex-col justify-start items-center gap-10 inline-flex">
                <div className="flex-col justify-start items-center gap-2.5 flex">
                    <div className="w-80 text-center text-white text-xl">VIP Level gives you discounted access to DaoSender. For more info, </div>
                    <div className="w-80 text-center text-neutral-400 text-base">DM the project Dev on TG: @GuyOren.</div>
                </div>
                <a className="px-4 py-3 bg-blue-600 rounded-md flex justify-evenly items-center gap-x-5" href="https://t.me/GuyOren" target="_blank" >
                    <img src={TelegramWhite} alt="" />
                    <div>Telegram</div>
                </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VIPDialog;
