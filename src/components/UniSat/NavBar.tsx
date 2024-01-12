import React, { useContext, useEffect } from 'react';;

const Navbar: React.FC = () => {
  return (
    <div className="fixed top-0 left-0 right-0 bg-blue-500 text-white p-4">
      <div className="container mx-auto flex justify-between items-center">
        <div className="text-2xl font-bold">
          Dao Sender UniSat
        </div>
      </div>
    </div>
  );
};

export default Navbar;
