import { CSVLink } from "react-csv";

type CSVDownloaderProps = {
  data: any[];
  fileName: string;
  headers: string[];
  disabled?: boolean;
  text?: string;
  classes?: string
};

const CSVDownloader = ({ data, fileName, headers, disabled, text, classes }: CSVDownloaderProps) => {
  return (
    <CSVLink
      data={data}
      filename={fileName + ".csv"}
      headers={headers}
      data-testid="DownloadLinkTestId"
    >
      <button className={classes} disabled={!!disabled}
        onClick={() => {
          console.log(headers)
          console.log(data)
        }}
      >
        {text ?? "Download"}
      </button>
    </CSVLink>
  );
};

export default CSVDownloader;
