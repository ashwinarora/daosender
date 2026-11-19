import Twitter from "../assets/twitter.svg";
import Telegram from "../assets/telegram.svg";
import GitHub from "../assets/GitHub.svg";

const Footer = () => {
  return (
    <div className="w-auto mx-96 flex justify-between items-center mt-36 mb-12">
      <div>
        © Copyright {new Date().getFullYear()} Daosender. All rights reserved.
      </div>
      <div className="justify-start items-center gap-6 inline-flex">
        <div className="justify-start items-center gap-2.5 flex">
          <div className="w-11 h-11 bg-gray-800 rounded-md">
            <a href="https://x.com/Poolz__" target="_blank">
              <img src={Twitter} alt="" />
            </a>
          </div>
        </div>
        <div className="rounded justify-start items-center gap-2.5 flex">
          <div className="w-11 h-11 bg-gray-800 rounded-md">
            <a href="https://t.me/PoolzOfficialCommunity" target="_blank">
              <img src={Telegram} alt="" />
            </a>
          </div>
        </div>
        <div className="rounded justify-start items-center gap-2.5 flex">
        <div className="w-11 h-11 flex justify-center items-center bg-gray-800 rounded-md">
          <a href="https://github.com/The-Poolz/MultiSender" target="_blank">
            <img src={GitHub} alt="" className="w-7 h-7" />
          </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Footer;
