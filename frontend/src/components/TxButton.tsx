import { useEffect, useState } from "react";

type TButtonStatus = "loading" | "ready" | "success" | "error";

interface ITxButtonProps {
  asyncTask: () => Promise<void | boolean>;
  children: string | string[];
  tryAgain?: boolean;
}

const TxButton = ({ asyncTask, children, tryAgain}: ITxButtonProps) => {
  const [status, setStatus] = useState<TButtonStatus>("ready");

  useEffect(() => {
    if(!tryAgain) return
    setStatus("ready")
  }, [tryAgain])

  return (
    <button
      disabled={status === 'loading'}
      className={`flex w-full mt-5 px-5 py-3.5 bg-blue-600 rounded-md text-center text-white text-2xl cursor-pointer hover:bg-blue-700 disabled:cursor-not-allowed`}
      onClick={async () => {
        setStatus("loading");
        try {
          await asyncTask()
        } catch (error) {
          setStatus("error");
        }
      }}
    >
      <div className="mx-auto">{children}</div>
      {status === 'loading' && <div className="mr-3 border-4 border-blue-300 rounded-full w-7 h-7 border-t-white animate-spin"></div>}
    </button>
  );
};

export default TxButton;
