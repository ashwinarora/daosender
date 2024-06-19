import { Stage } from "../pages/Home";

interface IStageBarProps {
  stage: Stage;
  setStage: React.Dispatch<React.SetStateAction<Stage>>;
}

const StageBar = ({ stage, setStage }: IStageBarProps) => {
  return (
    <div className="w-full justify-between items-center inline-flex">
      <div className="justify-start items-center gap-3 flex">
        <div className="w-10 h-10 flex items-center">
          <div className={`w-10 h-10  rounded-full flex items-center justify-center text-white text-lg font-normal ${stage === 'prepare' ? 'bg-blue-600' : 'bg-gray-800'} `}>
            1
          </div>
        </div>
        <div className="text-center text-white text-lg font-normal">
          Prepare
        </div>
      </div>
      <div className="w-2/12 h-px border border-white"></div>
      <div className="justify-start items-center gap-3 flex">
        <div className="w-10 h-10 flex items-center">
          <div className={`w-10 h-10  rounded-full flex items-center justify-center text-white text-lg font-normal ${stage === 'approve' ? 'bg-blue-600' : 'bg-gray-800'} `}>
            2
          </div>
        </div>
        <div className="text-center text-zinc-400 text-lg font-normal">
          Approve
        </div>
      </div>
      <div className="w-2/12 h-px border border-white"></div>
      <div className="justify-start items-center gap-3 flex">
        <div className="w-10 h-10 flex items-center">
          <div className={`w-10 h-10  rounded-full flex items-center justify-center text-white text-lg font-normal ${stage === 'multisend' ? 'bg-blue-600' : 'bg-gray-800'} `}>
            3
          </div>
        </div>
        <div className="text-center text-zinc-400 text-lg font-normal">
          Multisend
        </div>
      </div>
    </div>
  );
};

export default StageBar;
