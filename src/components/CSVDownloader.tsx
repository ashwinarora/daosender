import { CSVLink } from "react-csv";

type CSVDownloaderProps = {
  data: any[];
  fileName: string;
  headers: string[];
  children: React.ReactNode;
  disabled?: boolean;
  classes?: string
};

const CSVDownloader = ({ data, fileName, headers, disabled, classes, children }: CSVDownloaderProps) => {
  return (
    <CSVLink
      data={data}
      filename={fileName + ".csv"}
      headers={headers}
      data-testid="DownloadLinkTestId"
    >
      <button className={classes} disabled={!!disabled}
        title="Download CSV"
        onClick={() => {
          console.log(headers)
          console.log(data)
        }}
      >
        {children}
      </button>
    </CSVLink>
  );
};

export default CSVDownloader;
