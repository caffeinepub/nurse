import { useCallback, useState } from "react";
import { ExternalBlob } from "../backend";

export function useUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const uploadFile = useCallback(async (file: File): Promise<ExternalBlob> => {
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const blob = ExternalBlob.fromBytes(bytes).withUploadProgress((pct) => {
        setUploadProgress(pct);
      });
      return blob;
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  }, []);

  return { uploadFile, isUploading, uploadProgress };
}
