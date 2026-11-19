import { Stage } from "../pages/Home";

interface IStageBarProps {
  stage: Stage;
  goToPrepare: () => void,
  goToApprove: () => void,
  goToMultisend: () => void,
}

const StageBar = ({ stage, goToPrepare, goToApprove, goToMultisend }: IStageBarProps) => {
  return (
    <div className="w-full pr-1 justify-between items-center inline-flex">
      <button className="justify-start items-center gap-3 flex" onClick={goToPrepare}>
        <div className="w-10 h-10 flex items-center">
          <div className={`w-10 h-10  rounded-full flex items-center justify-center  text-lg font-normal ${stage === 'prepare' ? 'bg-blue-600' : 'bg-gray-800'} `}>
            1
          </div>
        </div>
        <div className={`text-center text-lg font-normal ${stage !== 'prepare' && 'text-neutral-400' } `}>
          Prepare
        </div>
      </button>
      <div className="w-2/12 h-px border border-white"></div>
      <button className="justify-start items-center gap-3 flex" onClick={goToApprove}>
        <div className="w-10 h-10 flex items-center">
          <div className={`w-10 h-10  rounded-full flex items-center justify-center  text-lg font-normal ${stage === 'approve' ? 'bg-blue-600' : 'bg-gray-800'} `}>
            2
          </div>
        </div>
        <div className={`text-center text-lg font-normal ${stage !== 'approve' && 'text-neutral-400' } `}>
          Approve
        </div>
      </button>
      <div className="w-2/12 h-px border border-white"></div>
      <button className="justify-start items-center gap-3 flex" onClick={goToMultisend} >
        <div className="w-10 h-10 flex items-center">
          <div className={`w-10 h-10  rounded-full flex items-center justify-center  text-lg font-normal ${stage === 'multisend' ? 'bg-blue-600' : 'bg-gray-800'} `}>
            3
          </div>
        </div>
        <div className={`text-center text-lg font-normal ${stage !== 'multisend' && 'text-neutral-400' } `}>
          Multisend
        </div>
      </button>
    </div>
  );
};

export default StageBar;
