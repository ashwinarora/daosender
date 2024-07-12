import React, { useEffect, useRef, useState } from "react";
import Papa from "papaparse";
import BigNumber from "bignumber.js";
import { ICSVHandlerProps, IRow, toDisplay, toReal, useRowsTotal, CheckBadge, Undo, Pencil, Trash } from "@poolzfinance/csvhandler";
import Example from "./Example";

const CSVHandler = ({
  rows,
  setRows,
  tokenDecimal,
  isDeletable,
  isEditable
}: ICSVHandlerProps) => {
  const [editableRow, setEditableRow] = useState<number | null>(null)
  const [dragging, setDragging] = useState<boolean>(false);
  const dragDiv = useRef<HTMLDivElement>(null);
  const [editedAddress, setEditedAddress] = useState<string>("");
  const [editedAmount, setEditedAmount] = useState<string>("");
  const [previousTokenDecimal, setPreviousTokenDecimal] = useState<number>(tokenDecimal || 0);

  const totalAmount = useRowsTotal({rows});

  useEffect(() => {
    if (rows.length === 0) return;
    if (tokenDecimal === previousTokenDecimal) return;
    setRows((oldRows) => {
      const newRows = oldRows.map(row => {
        const humanAmount = row.amount.dividedBy(new BigNumber(10).pow(previousTokenDecimal));
        const realAmount = humanAmount.multipliedBy(new BigNumber(10).pow(tokenDecimal ?? 0));
        return {
          ...row,
          amount: realAmount
        }
      })
      return newRows;
    })
    setPreviousTokenDecimal(tokenDecimal || 0);
  }, [tokenDecimal])

  useEffect(() => {
    const div = dragDiv.current;
    if (!div) return;
    const handleDragOver = (event: DragEvent) => {
      event.preventDefault();
      setDragging(true);
    };
    const handleDragEnter = (event: DragEvent) => {
      event.preventDefault();
      setDragging(true);
    };
    const handleDragLeave = (event: DragEvent) => {
      event.preventDefault();
      setDragging(false);
    };
    const handleDrop = (event: DragEvent) => {
      event.preventDefault();
      setDragging(false);
      // Access the files
      const files = event.dataTransfer?.files;
      if (files && files.length > 0) {
        const file = files[0]; // Get the first file
        parseData(file);
      }
    };
    div.addEventListener("dragover", handleDragOver);
    div.addEventListener("dragenter", handleDragEnter);
    div.addEventListener("dragleave", handleDragLeave);
    div.addEventListener("drop", handleDrop);
    return () => {
      div.removeEventListener("dragover", handleDragOver);
      div.removeEventListener("dragenter", handleDragEnter);
      div.removeEventListener("dragleave", handleDragLeave);
      div.removeEventListener("drop", handleDrop);
    };
  }, [])

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log("uploading");
    const file = event.target.files?.[0];
    if (!file) return;
    parseData(file);   
  };

  const handlePaste = async () => {
    const clipboardData = await navigator.clipboard.readText();
    parseData(clipboardData);
  };

  const parseData = (data: string | File) => {
    Papa.parse(data, {
      header: false,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (result: Papa.ParseResult<string>) => {
        setRows([]);
        const filteredData = [...result.data]
        // omit first row if it's not an address
        if(isNaN(Number(filteredData[0][1]))) {
          filteredData.shift();
        }
        while(isNaN(Number(filteredData[filteredData.length - 1][1])) || !Number(filteredData[filteredData.length - 1][1])) {
          filteredData.pop();
        }
        const finalData: IRow[] = filteredData.map((data: any) => {
          const address = data[0];
          const amount = getRealAmount(data[1]);
          return {
            address: address,
            amount: amount,
          };
        });
        setRows(finalData);
      },
    });
  }

  const isRowEditable = (rowIndex: number) => rowIndex === editableRow;
  const getRealAmount = (amount: string) => tokenDecimal ? toReal(amount, tokenDecimal) : new BigNumber(amount);
  const getDisplayAmount = (amount: string | BigNumber) => tokenDecimal ? toDisplay(amount, tokenDecimal) : amount;

  return (
    <div className="mt-8 w-full mx-auto">
      <div className="flex justify-between">
        <div className="text-xl">
          Upload Address and Amounts
          {!!rows.length && <button className="underline italic text-base mx-4" onClick={() => setRows([])}>Clear Data</button>}
        </div>
        <Example displayText="View Example" />
      </div>
      <div className="border border-textBorder  bg-textBoxBg mt-4 w-full h-72 rounded-xl">
        {
          !rows.length ? 
            <div className="relative h-full p-1">
              <div
                className={`p-2 w-full h-full relative cursor-pointer flex flex-col items-center justify-center text-xl ${
                  dragging ? "bg-gray-800" : "bg-textBoxBg"
                }`}
                ref={dragDiv}
              >
                <div className="">
                  {dragging ? "Drop to Upload" : "Drag & Drop or Click To Upload"}
                </div>
                <input
                  type="file"
                  accept=".csv"
                  className="absolute left-0 top-0 opacity-0 w-full h-full z-10 cursor-pointer"
                  onChange={handleFileUpload}
                />
                <button
                  onClick={handlePaste}
                  className="absolute bottom-0 right-1 ml-2 z-10 px-8 py-3 text-lg text-white cursor-pointer bg-blue-700 rounded-md hover:bg-blue-800"
                >
                  Paste
                </button>
              </div>
            </div>
          :
          <>
            <div className="w-full h-full overflow-auto flex flex-row items-start justify-start">
              <div className="flex p-2 flex-col items-center justify-start bg-csvIndexBg gap-y-1">
                {
                  rows.map((_, index) => {
                    console.log(index)
                    return (
                      <div
                        key={`row-${index}`}
                        className="h-8 w-8 flex items-center justify-center"
                      >
                        {index + 1}
                      </div>
                    )
                  })
                }
              </div>
              <div className="grow p-2 flex flex-col items-start justify-start gap-y-1">
                {
                  rows.map((row, index) => (
                    <div
                      key={`${row.address}-${row.amount}-${index.toString()}`}
                      className={`w-full grid grid-cols-[_25fr_auto_auto_auto] gap-3 p-1 items-center`}
                    >
                      {
                        isRowEditable(index) ?
                        <input
                          type="text"
                          className="px-5 py-1 border-solid border-2 border-gray-300 bg-blue-950 rounded-lg"
                          value={editedAddress}
                          onChange={(event) => setEditedAddress(event.target.value)}
                        /> :
                        <span>{row.address}</span>
                      }
                      {
                        isRowEditable(index) ?
                        <input
                          type="text"
                          className="px-5 py-1 border-solid border-2 border-gray-300 text-right bg-blue-950 rounded-lg"
                          value={editedAmount}
                          onChange={(event) => setEditedAmount(event.target.value)}
                        /> :
                        <span>{getDisplayAmount(row.amount).toString()}</span>
                      }
                      {
                        editableRow === null && isEditable && 
                        <button title="Edit" onClick={() => {
                          setEditedAddress(row.address);
                          setEditedAmount(getDisplayAmount(row.amount).toString());
                          setEditableRow(index)
                        }}><Pencil /></button>
                      }
                      {
                        editableRow === null && isDeletable && 
                        <button
                          title="Delete"
                          onClick={() => {
                            setRows((oldRows) => {
                              const newRows = [...oldRows];
                              newRows.splice(index, 1);
                              return newRows;
                            })
                          }}
                        >
                          <Trash />
                        </button>
                      }
                      {
                        isRowEditable(index) && <>
                          <button title="Save" onClick={() => {
                            setEditableRow(null)
                            setRows((oldRows) => {
                              const newRows = [...oldRows];
                              newRows[index].address = editedAddress;
                              newRows[index].amount = getRealAmount(editedAmount.replace(/,/g, '')); // removing commas
                              return newRows;
                            })
                            setEditedAddress("");
                            setEditedAmount("");
                          }}> <CheckBadge /> </button>
                          <button title="Undo" onClick={() => {
                            setEditableRow(null)
                            setEditedAddress("");
                            setEditedAmount("");
                          }}> <Undo /> </button>
                        </>
                      }
                    </div>
                  ))
                }
              </div>
            </div>
          </>
        }
      </div>
      {
        !!rows.length && 
        <div className="sticky flex justify-between mb-1 bottom-0 ">
          <p className="font-semibold">Total Addresses: {rows.length}</p>
          <p className="font-semibold">
            Total Amount: {getDisplayAmount(totalAmount).toString()}
          </p>
        </div>
      }
    </div>
  );
};

export default CSVHandler;
