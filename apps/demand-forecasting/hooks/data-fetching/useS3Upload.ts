import { post } from "@/lib/http-client";
import { useMutation } from "@tanstack/react-query";
import { MainResponse } from "./types";

interface S3PresignedUrlRequest {
  s3_folder_name: string;
  files: {
    content_type: string;
    file_name: string;
  }[];
}

interface S3PresignedUrlResponse {
  key: string;
  file_name: string;
  presigned_url: string;
}

export const useGetPresignedUrl = () => {
  return useMutation<MainResponse<S3PresignedUrlResponse[]>, Error, S3PresignedUrlRequest>({
    mutationFn: (data) => post("/knowledge-base/upload/presigned-url", data)
  });
};

export const useUploadToS3 = () => {
  return useMutation<void, Error, { presignedUrl: string; file: File }>({
    mutationFn: async ({ presignedUrl, file }) => {
      await fetch(presignedUrl, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type
        }
      });
    }
  });
};
