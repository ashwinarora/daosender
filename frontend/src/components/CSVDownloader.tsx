import { CSVLink } from "react-csv";

type CSVDownloaderProps = {
  data: any[];
  fileName: string;
  headers: string[];
  children: React.ReactNode;
  className?: string
};

const CSVDownloader = ({ data, fileName, headers, className, children }: CSVDownloaderProps) => {
  return (
    <CSVLink
      data={data}
      filename={fileName + ".csv"}
      headers={headers}
      data-testid="DownloadLinkTestId"
      className={className}
    >
      {children}
    </CSVLink>
  );
};

export default CSVDownloader;
