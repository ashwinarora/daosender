import { useEffect, useState } from "react";

export const loadImages = async (): Promise<string[]> => {
  const imageModules = import.meta.glob("../assets/chainIcons/*.{png,jpg,jpeg,svg}", {
    eager: true,
  });
  const images = Object.values(imageModules).map(
    (module) => (module as { default: string }).default
  );
  return images;
};

const Intro = () => {
  const [images, setImages] = useState<string[]>([]);
  useEffect(() => {
    loadImages().then(setImages);
  }, []);

  return (
    <div className="w-full mt-20 mb-20 h-auto flex-col justify-start items-center gap-7 inline-flex mx-auto">
      <div className="flex-col justify-start items-center gap-4 flex">
        <div className="w-8/12 text-center text-3xl font-normal leading-10">
          Single transaction, Multiple wallets, Reduced gas fees.
        </div>
        <div className="text-center text-zinc-400 text-lg font-normal leading-normal">
          Requires zero tech skills
        </div>
      </div>
      <div className="self-stretch w-3/12 mx-auto px-7 py-5 bg-gray-900 rounded-3xl border border-slate-800 flex-col justify-start items-start gap-2.5 flex">
        <div className="justify-between items-center inline-flex h-full w-full">
          {images.map((image) => (
            <img key={image} src={image} alt="" className="h-6" />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Intro;
