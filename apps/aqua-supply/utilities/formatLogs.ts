interface LogEntry {
  level: string;
  message: string;
  log_time: string;
  block_uuid?: string;
  pipeline_run_id?: number;
  cpu?: number;
  memory?: number;
  [key: string]: any;
}

export interface FormattedLog {
  text: string;
  isError: boolean;
}

export const formatLogs = (logs: LogEntry[]): FormattedLog[] => {
  return logs.map((log) => {
    const timestamp = new Date(log.log_time).toLocaleTimeString();
    const blockInfo = log.block_uuid ? `[${log.block_uuid}] ` : "";
    const level = `[${log.level}]`;

    return {
      text: `${timestamp} ${level} ${blockInfo}${log.message}`,
      isError: log.level === "ERROR",
    };
  });
};
