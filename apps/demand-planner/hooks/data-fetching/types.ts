export interface MainResponse<Data> {
  message: string;
  status_code?: number;
  status?: number;
  code: number;
  data: Data;
  pagination?: {
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}
export interface NoDataResponse {
  message: string;
  status_code: number;
  code: number;
}

