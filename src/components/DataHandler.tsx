import React, { useState } from 'react';
import Papa from 'papaparse';
import { IRow } from '../pages/Home';
import BigNumber from 'bignumber.js';
import { toHumanNumber, toRealNumber } from '../utils/utils';

interface IDataHandlerProps {
  rows: IRow[];
  setRows: React.Dispatch<React.SetStateAction<IRow[]>>;
  totalAmount: BigNumber;
  setTotalAmount: React.Dispatch<React.SetStateAction<BigNumber>>;
  tokenDecimal?: number;
}

const DataHandler= ({
  rows,
  setRows,
  totalAmount,
  setTotalAmount,
  tokenDecimal,
}: IDataHandlerProps) => {
  const [dragging, setDragging] = useState<boolean>(false);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log("uploading")
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (result) => {
        processData(result.data as IRow[]);
      },
    });
  };

  const handlePaste = async () => {
    const clipboardData = await navigator.clipboard.readText();
    // console.log(clipboardData)
    Papa.parse(clipboardData, {
      header: false,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (result) => {
        setRows([])
        const data: IRow[] = result.data.map((data: any) => {
          return {
            address: data[0],
            amount: toRealNumber(data[1], tokenDecimal),
          };
        })
        processData(data);
      },
    });
  };

  const processData = (newRows: IRow[]) => {
    console.log(newRows)
    setRows(newRows);
    const newTotalAmount = newRows.reduce((acc, row) => acc.plus(row.amount), new BigNumber(0));
    console.log(newTotalAmount.toString())
    console.log(toHumanNumber(newTotalAmount, tokenDecimal))
    setTotalAmount(newTotalAmount);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    // ... File upload logic here
  };

  return (
    <div className="mt-8 p-8 max-w-3xl mx-auto">
      <div className='flex flex-row justify-between'>
        <div
          className={`border p-2 w-full h-14 ${dragging ? 'bg-gray-200' : 'bg-white'}`}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {dragging ? 'Drop to Upload' : 'Drag and Drop or Click to Upload'}
          <input
            type="file"
            accept=".csv"
            className="opacity-0 absolute"
            onChange={handleFileUpload}
          />
        </div>
        <button onClick={handlePaste} className='ml-2 z-10 px-4 text-white cursor-pointer bg-blue-500 rounded-lg'>Paste</button>
      </div>
      <div className="border mt-4 p-2 w-full h-60 overflow-auto">
        {rows.map((row, index) => (
          <div
            key={index}
            className={`p-1 ${index % 2 === 0 ? 'bg-gray-100' : 'bg-white'}`}
          >
            {index + 1}. {row.address}, {toHumanNumber(row.amount, tokenDecimal)}
          </div>
        ))}
      </div>
      <div className="mt-8">
        <p className="font-semibold">Total Indexes: {rows.length}</p>
        <p className="font-semibold">Total Amount: {toHumanNumber(totalAmount)}</p>
      </div>
    </div>
  );
  
};

export default DataHandler;
