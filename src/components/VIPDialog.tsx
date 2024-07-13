import { useState, useRef, useEffect } from "react";
import TelegramWhite from "../assets/TelegramWhite.svg";

interface IExampleProps {
  className?: string;
}

const VIPDialog = ({ className }: IExampleProps) => {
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
    <div>
      <button
        onClick={() => setIsModalOpen(true)}
        className={className}
      >
        VIP
      </button>
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto w-full h-screen z-20  flex justify-center items-center"
          id="my-modal"
        >
          <div
            ref={modalRef}
            className="flex flex-col items-center relative text-left bg-tokenBg mx-auto w-4/5 xl:w-5/12 shadow-lg rounded-2xl p-8"
          >
            <div className="w-full text-3xl flex justify-between items-center mb-16">
              <div className="text-modal-title font-normal">VIP access</div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="cursor-pointer bg-modaCloseBtnBg w-[40px] h-[40px] rounded-full hover:bg-closeBtnBg flex justify-center items-center border border-1 border-modalCloseBtnBorder"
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
            <div className="w-80 h-48 flex-col justify-start items-center gap-10 inline-flex mb-10">
                <div className="flex-col justify-start items-center gap-2.5 flex">
                    <div className="w-80 text-center text-white text-vip-desc leading-7">VIP Level gives you discounted access to DaoSender. For more info, </div>
                    <div className="w-80 text-center text-neutral-400 text-modal-description">DM the project Dev on TG: @GuyOren.</div>
                </div>
                <a className="px-8 py-3 bg-csvBtnBg rounded-md flex justify-evenly items-center gap-x-4 text-modal-description text-white hover:bg-blue-700" href="https://t.me/MR_oreng" target="_blank" >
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
