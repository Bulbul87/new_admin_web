
const API_BASE = "https://api.senioramerica.us/api/admin/settings/how-to-use-video";
const FILE_BASE = "https://api.senioramerica.us";

export interface VideoLimits {
  maxVideoBytes: number;
  recommendedChunkBytes: number;
  maxChunkBytes: number;
  format: string;
}

export interface CurrentVideo {
  url: string;
  version: number;
  sizeBytes: number;
  isPlaceholder: boolean;
  updatedAt: string | null;
  originalName: string | null;
  fastStart?: boolean;
  limits: VideoLimits;
  uploadsInProgress?: UploadProgress[];
}

export interface UploadProgress {
  uploadId: string;
  fileName: string;
  sizeBytes: number;
  receivedBytes: number;
  recommendedChunkBytes: number;
  maxChunkBytes: number;
  expiresAt?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface UploadStartResponse {
  uploadId: string;
  fileName: string;
  sizeBytes: number;
  receivedBytes: number;
  recommendedChunkBytes: number;
  maxChunkBytes: number;
  expiresAt?: string;
}

export interface UploadResult {
  message: string;
  data: CurrentVideo;
}

const getToken = (): string => {
  const token = localStorage.getItem("adminToken");

  if (!token) {
    throw new Error("Admin authentication token not found. Please login again.");
  }

  return token;
};

const getHeaders = (extraHeaders: HeadersInit = {}): HeadersInit => ({
  Authorization: `Bearer ${getToken()}`,
  ...extraHeaders,
});

const parseResponse = async <T>(
  response: Response
): Promise<ApiResponse<T>> => {
  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      body?.message || `Request failed with status ${response.status}`
    );
  }

  return body;
};

const apiFetch = async <T>(
  url: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> => {
  const response = await fetch(url, {
    ...options,
    headers: getHeaders(options.headers),
  });

  return parseResponse<T>(response);
};

// --------------------------------------------------
// GET CURRENT VIDEO
// --------------------------------------------------

export const getCurrentVideo = async (): Promise<CurrentVideo> => {
  const response = await apiFetch<CurrentVideo>(API_BASE, {
    method: "GET",
  });

  return response.data;
};

// --------------------------------------------------
// START UPLOAD
// --------------------------------------------------

const startVideoUpload = async (
  file: File
): Promise<UploadStartResponse> => {
  const response = await apiFetch<UploadStartResponse>(
    `${API_BASE}/uploads`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        fileName: file.name,
        sizeBytes: file.size,
      }),
    }
  );

  return response.data;
};

// --------------------------------------------------
// GET UPLOAD PROGRESS FROM SERVER
// --------------------------------------------------

export const getUploadProgress = async (
  uploadId: string
): Promise<UploadProgress> => {
  const response = await apiFetch<UploadProgress>(
    `${API_BASE}/uploads/${uploadId}`,
    {
      method: "GET",
    }
  );

  return response.data;
};

// --------------------------------------------------
// SEND SINGLE VIDEO CHUNK
// --------------------------------------------------

const sendVideoChunk = async (
  uploadId: string,
  offset: number,
  chunk: Blob,
  signal?: AbortSignal
): Promise<UploadProgress> => {
  const response = await fetch(
    `${API_BASE}/uploads/${uploadId}?offset=${offset}`,
    {
      method: "PUT",
      headers: getHeaders({
        "Content-Type": "application/octet-stream",
      }),
      body: chunk,
      signal,
    }
  );

  const body = await response.json().catch(() => ({}));

  if (response.status === 200 || response.status === 409) {
    if (typeof body?.data?.receivedBytes !== "number") {
      throw new Error("Invalid upload progress received from server.");
    }

    return body.data;
  }

  throw new Error(
    body?.message || `Chunk upload failed (${response.status})`
  );
};

// --------------------------------------------------
// CANCEL SERVER UPLOAD
// --------------------------------------------------

export const cancelVideoUpload = async (
  uploadId: string
): Promise<void> => {
  await apiFetch(`${API_BASE}/uploads/${uploadId}`, {
    method: "DELETE",
  });
};

// --------------------------------------------------
// RETRY DELAY
// --------------------------------------------------

const retryDelay = (attempt: number, signal?: AbortSignal) => {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Upload cancelled", "AbortError"));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, 1000 * attempt);

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Upload cancelled", "AbortError"));
    };

    signal?.addEventListener("abort", onAbort, { once: true });
  });
};

// --------------------------------------------------
// COMPLETE UPLOAD
// --------------------------------------------------

const completeVideoUpload = async (
  uploadId: string
): Promise<ApiResponse<CurrentVideo>> => {
  return apiFetch<CurrentVideo>(
    `${API_BASE}/uploads/${uploadId}/complete`,
    {
      method: "POST",
    }
  );
};

// --------------------------------------------------
// MAIN CHUNKED VIDEO UPLOAD
// --------------------------------------------------

export const uploadHowToUseVideo = async (
  file: File,
  onProgress: (percentage: number) => void,
  signal?: AbortSignal
): Promise<UploadResult> => {
  let uploadId: string | null = null;
  let uploadCompleted = false;

  try {
    // Client validation
    if (!file.name.toLowerCase().endsWith(".mp4")) {
      throw new Error("Only MP4 video files are supported.");
    }

    const MAX_SIZE = 100 * 1024 * 1024;

    if (file.size > MAX_SIZE) {
      throw new Error("Video size must not exceed 100 MB.");
    }

    if (file.size === 0) {
      throw new Error("Selected video file is empty.");
    }

    if (signal?.aborted) {
      throw new DOMException("Upload cancelled", "AbortError");
    }

    // Step 1: Start upload
    const start = await startVideoUpload(file);

    uploadId = start.uploadId;

    const chunkSize = start.recommendedChunkBytes;

    if (!chunkSize || chunkSize > 8 * 1024 * 1024) {
      throw new Error("Invalid chunk size received from server.");
    }

    let offset = start.receivedBytes || 0;

    onProgress(Math.round((offset / file.size) * 100));

    // Step 2: Upload chunks
    while (offset < file.size) {
      if (signal?.aborted) {
        throw new DOMException("Upload cancelled", "AbortError");
      }

      const chunk = file.slice(offset, offset + chunkSize);

      let attempt = 0;

      while (true) {
        try {
          const result = await sendVideoChunk(
            uploadId,
            offset,
            chunk,
            signal
          );

          const receivedBytes = result.receivedBytes;

          if (
            receivedBytes < 0 ||
            receivedBytes > file.size ||
            receivedBytes === offset
          ) {
            throw new Error("Server returned an invalid upload offset.");
          }

          offset = receivedBytes;

          onProgress(
            Math.min(100, Math.round((offset / file.size) * 100))
          );

          break;
        } catch (error: any) {
          if (
            signal?.aborted ||
            error?.name === "AbortError"
          ) {
            throw error;
          }

          attempt++;

          if (attempt > 5) {
            throw error;
          }

          await retryDelay(attempt, signal);
        }
      }
    }

    // Step 3: Complete upload
    if (signal?.aborted) {
      throw new DOMException("Upload cancelled", "AbortError");
    }

    const completed = await completeVideoUpload(uploadId);

    uploadCompleted = true;

    onProgress(100);

    return {
      message: completed.message || "How to Use video updated.",
      data: completed.data,
    };
  } catch (error) {
    // Free server upload space if failed/cancelled
    if (uploadId && !uploadCompleted) {
      try {
        await cancelVideoUpload(uploadId);
      } catch {
        // Ignore cleanup error
      }
    }

    throw error;
  }
};

// --------------------------------------------------
// REMOVE CURRENT VIDEO
// --------------------------------------------------

export const removeHowToUseVideo = async (): Promise<{
  message: string;
  data: Partial<CurrentVideo>;
}> => {
  const response = await apiFetch<Partial<CurrentVideo>>(API_BASE, {
    method: "DELETE",
  });

  return {
    message:
      response.message ||
      "How to Use video removed. Apps now show the placeholder video.",
    data: response.data,
  };
};

// --------------------------------------------------
// VIDEO FILE URL
// --------------------------------------------------

export const getVideoFileUrl = (url: string): string => {
  if (!url) return "";

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  return `${FILE_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
};

// --------------------------------------------------
// FORMAT FILE SIZE
// --------------------------------------------------

export const formatVideoSize = (bytes: number): string => {
  if (!bytes || bytes <= 0) return "0 MB";

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

// --------------------------------------------------
// FORMAT DATE
// --------------------------------------------------

export const formatVideoDate = (date?: string | null): string => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
