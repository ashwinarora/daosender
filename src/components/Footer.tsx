import Twitter from "../assets/twitter.svg";
import Telegram from "../assets/telegram.svg";
import Medium from "../assets/medium.svg";

const Footer = () => {
  return (
    <div className="w-full flex justify-center items-center mt-36 mb-20">
      <div className="justify-start items-center gap-12 inline-flex">
        <div className="justify-start items-center gap-2.5 flex">
          <div className="w-11 h-11 relative bg-gray-800 rounded-md">
            <a href="https://x.com/Poolz__" target="_blank">
              <img src={Twitter} alt="" />
            </a>
          </div>
        </div>
        <div className="rounded justify-start items-center gap-2.5 flex">
          <div className="w-11 h-11 relative bg-gray-800 rounded-md">
            <a href="https://t.me/PoolzOfficialCommunity" target="_blank">
              <img src={Telegram} alt="" />
            </a>
          </div>
        </div>
        <div className="rounded justify-start items-center gap-2.5 flex">
        <div className="w-11 h-11 relative bg-gray-800 rounded-md">
            <img src={Medium} alt="" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Footer;
