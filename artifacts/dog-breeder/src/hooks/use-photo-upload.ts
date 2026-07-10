import { useState, useCallback } from "react";

interface UploadResult {
  objectPath: string;
  /** Full serving URL, e.g. /api/storage/objects/... */
  url: string;
}

interface UsePhotoUploadOptions {
  onSuccess?: (result: UploadResult) => void;
  onError?: (err: Error) => void;
}

export function usePhotoUpload(opts: UsePhotoUploadOptions = {}) {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<Error | null>(null);

  const uploadFile = useCallback(
    async (file: File): Promise<UploadResult | null> => {
      setIsUploading(true);
      setError(null);
      setProgress(10);
      try {
        // Step 1: get presigned URL
        const metaRes = await fetch("/api/storage/uploads/request-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name: file.name,
            size: file.size,
            contentType: file.type || "application/octet-stream",
          }),
        });
        if (!metaRes.ok) {
          const data = await metaRes.json().catch(() => ({}));
          throw new Error(data.error || "Failed to get upload URL");
        }
        const { uploadURL, objectPath } = await metaRes.json();
        setProgress(40);

        // Step 2: PUT file directly to GCS
        const putRes = await fetch(uploadURL, {
          method: "PUT",
          body: file,
          headers: { "Content-Type": file.type || "application/octet-stream" },
        });
        if (!putRes.ok) throw new Error("Failed to upload file");
        setProgress(100);

        const result: UploadResult = {
          objectPath,
          url: `/api/storage${objectPath}`,
        };
        opts.onSuccess?.(result);
        return result;
      } catch (err) {
        const e = err instanceof Error ? err : new Error("Upload failed");
        setError(e);
        opts.onError?.(e);
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [opts],
  );

  return { uploadFile, isUploading, progress, error };
}
