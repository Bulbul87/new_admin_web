
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Video as VideoIcon,
  Upload,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  FileVideo,
  Clock,
  HardDrive,
  Layers,
  ShieldCheck,
  X,
  Loader2,
  Info,
  PlayCircle,
} from "lucide-react";

import {
  getCurrentVideo,
  uploadHowToUseVideo,
  removeHowToUseVideo,
  getVideoFileUrl,
  formatVideoSize,
  formatVideoDate,
  type CurrentVideo,
} from "../service/videoservice";
import { FaArrowLeft } from "react-icons/fa6";
import "../css/video.css";

const VideoManagement: React.FC = () => {
    const navigate = useNavigate();
  const [video, setVideo] = useState<CurrentVideo | null>(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  const [progress, setProgress] = useState(0);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "info">(
    "success"
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // --------------------------------------------------
  // NOTIFICATION
  // --------------------------------------------------

  const showMessage = (
    text: string,
    type: "success" | "error" | "info" = "success"
  ) => {
    setMessage(text);
    setMessageType(type);
  };

  const clearMessage = () => {
    setMessage("");
  };

  // --------------------------------------------------
  // GET CURRENT VIDEO
  // --------------------------------------------------

  const fetchVideo = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      }

      const response = await getCurrentVideo();

      setVideo(response);
    } catch (error: any) {
      showMessage(
        error?.message || "Unable to load How to Use video.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVideo();

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchVideo]);

  // --------------------------------------------------
  // OPEN FILE PICKER
  // --------------------------------------------------

  const openFilePicker = () => {
    if (uploading || removing) return;

    clearMessage();
    fileInputRef.current?.click();
  };

  // --------------------------------------------------
  // FILE SELECTION AND VALIDATION
  // --------------------------------------------------

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    // Reset input to allow selecting the same file again
    event.target.value = "";

    clearMessage();

    // MP4 extension validation
    if (!file.name.toLowerCase().endsWith(".mp4")) {
      showMessage(
        "Only MP4 files are supported. Please select an MP4 video.",
        "error"
      );
      return;
    }

    // Maximum 100 MB
    const maxSize =
      video?.limits?.maxVideoBytes || 100 * 1024 * 1024;

    if (file.size > maxSize) {
      showMessage(
        `Video size cannot exceed ${formatVideoSize(maxSize)}.`,
        "error"
      );
      return;
    }

    if (file.size === 0) {
      showMessage("Selected video file is empty.", "error");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to ${
        video?.isPlaceholder ? "upload" : "replace"
      } the current video with "${file.name}"?`
    );

    if (!confirmed) return;

    await handleUpload(file);
  };

  // --------------------------------------------------
  // UPLOAD VIDEO
  // --------------------------------------------------

  const handleUpload = async (file: File) => {
    const controller = new AbortController();

    abortControllerRef.current = controller;

    setUploading(true);
    setProgress(0);
    clearMessage();

    try {
      const result = await uploadHowToUseVideo(
        file,
        (percentage) => {
          setProgress(percentage);
        },
        controller.signal
      );

      // Reload latest video details from backend
      await fetchVideo(false);

      showMessage(
        result.message || "How to Use video updated successfully.",
        "success"
      );

      setProgress(100);
    } catch (error: any) {
      if (
        error?.name === "AbortError" ||
        controller.signal.aborted
      ) {
        showMessage("Video upload cancelled.", "info");
      } else {
        showMessage(
          error?.message || "Video upload failed. Please try again.",
          "error"
        );
      }

      setProgress(0);
    } finally {
      setUploading(false);
      abortControllerRef.current = null;
    }
  };

  // --------------------------------------------------
  // CANCEL UPLOAD
  // --------------------------------------------------

  const handleCancelUpload = () => {
    if (!uploading) return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this video upload?"
    );

    if (!confirmed) return;

    abortControllerRef.current?.abort();
  };

  // --------------------------------------------------
  // REMOVE VIDEO
  // --------------------------------------------------

  const handleRemoveVideo = async () => {
    if (!video || video.isPlaceholder || removing || uploading) {
      return;
    }

    const confirmed = window.confirm(
      "Remove the video? Users will see the default placeholder video."
    );

    if (!confirmed) return;

    try {
      setRemoving(true);
      clearMessage();

      const response = await removeHowToUseVideo();

      await fetchVideo(false);

      showMessage(
        response.message ||
          "How to Use video removed successfully.",
        "success"
      );
    } catch (error: any) {
      showMessage(
        error?.message || "Unable to remove video.",
        "error"
      );
    } finally {
      setRemoving(false);
    }
  };

  // --------------------------------------------------
  // REFRESH
  // --------------------------------------------------

  const handleRefresh = () => {
    clearMessage();
    fetchVideo();
  };

  // --------------------------------------------------
  // LOADING SCREEN
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="video-page"  >
        <div className="video-loading">
          <Loader2 className="animate-spin" size={32} />
          <p>Loading video settings...</p>
        </div>

      
      </div>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div  style={{
        marginLeft: '260px',
        marginTop: '70px',
        padding: '30px',
        minHeight: 'calc(100vh - 70px)',
        background: '#f4f7fb',
        boxSizing: 'border-box',
      }}>
      {/* HEADER */}

      <div className="video-header">
        <div className="video-heading-left">
          <div className="video-heading-icon">
            <VideoIcon size={25} />
          </div>

          <div>
            <h1>How to Use Video</h1>

            <p>
              Manage the instructional video displayed in the
              Requestor mobile application.
            </p>
          </div>
        </div>
 <div className="d-flex align-items-center gap-2">
 <button
          className="video-refresh-btn"
          onClick={handleRefresh}
          disabled={uploading || removing}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
         <button
                    type="button"
                    onClick={() => navigate("/admin-config")}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 7,
                      border: "1px solid #E3EAF2",
                      borderRadius: 10,
                      padding: "10px 14px",
                      background: "#FFFFFF",
                      color: "#14344A",
                      fontWeight: 600,
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    <FaArrowLeft size={16} />
                    Back
                  </button>
 </div>
       
      </div>

      {/* NOTIFICATION */}

      {message && (
        <div className={`video-alert ${messageType}`}>
          <div className="video-alert-icon">
            {messageType === "success" ? (
              <CheckCircle2 size={19} />
            ) : messageType === "error" ? (
              <AlertCircle size={19} />
            ) : (
              <Info size={19} />
            )}
          </div>

          <span>{message}</span>

          <button
            onClick={clearMessage}
            className="video-alert-close"
            aria-label="Close notification"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* MAIN CONTENT */}

      <div className="video-main-grid">
        {/* CURRENT VIDEO CARD */}

        <div className="video-card current-video-card">
          <div className="video-card-header">
            <div>
              <h2>Current Video</h2>
              <p>Video currently available in the Requestor app.</p>
            </div>

            {video?.isPlaceholder ? (
              <span className="video-status placeholder">
                <Info size={13} />
                Default placeholder video
              </span>
            ) : (
              <span className="video-status active">
                <CheckCircle2 size={13} />
                Active
              </span>
            )}
          </div>

          {/* VIDEO PLAYER */}

          <div className="video-preview-wrapper">
            {video?.url ? (
              <video
  key={`${video.url}-${video.version}`}
  className="video-player"
  controls
  preload="metadata"
  playsInline
  crossOrigin="anonymous"
>
  <source
    src={getVideoFileUrl(video.url)}
    type="video/mp4"
  />

  Your browser does not support HTML5 video.
</video>
            ) : (
              <div className="video-empty-preview">
                <PlayCircle size={54} />
                <p>Video preview unavailable</p>
              </div>
            )}
          </div>

          {/* VIDEO INFORMATION */}

          <div className="video-details">
            <div className="video-detail-item">
              <div className="video-detail-icon">
                <FileVideo size={18} />
              </div>

              <div>
                <span>File Name</span>

                <strong title={video?.originalName || "Default placeholder"}>
                  {video?.originalName || "Default placeholder video"}
                </strong>
              </div>
            </div>

            <div className="video-detail-item">
              <div className="video-detail-icon">
                <HardDrive size={18} />
              </div>

              <div>
                <span>File Size</span>

                <strong>
                  {formatVideoSize(video?.sizeBytes || 0)}
                </strong>
              </div>
            </div>

            <div className="video-detail-item">
              <div className="video-detail-icon">
                <Layers size={18} />
              </div>

              <div>
                <span>Version</span>

                <strong>v{video?.version ?? 0}</strong>
              </div>
            </div>

            <div className="video-detail-item">
              <div className="video-detail-icon">
                <Clock size={18} />
              </div>

              <div>
                <span>Last Updated</span>

                <strong>
                  {formatVideoDate(video?.updatedAt)}
                </strong>
              </div>
            </div>
          </div>

          {/* ACTION BUTTONS */}

          <div className="video-actions">
            <button
              className="video-upload-btn"
              onClick={openFilePicker}
              disabled={uploading || removing}
            >
              {uploading ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Upload size={17} />
              )}

              {video?.isPlaceholder
                ? "Upload Video"
                : "Replace Video"}
            </button>

            {!video?.isPlaceholder && (
              <button
                className="video-remove-btn"
                onClick={handleRemoveVideo}
                disabled={uploading || removing}
              >
                {removing ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Trash2 size={17} />
                )}

                Remove Video
              </button>
            )}
          </div>

          {/* HIDDEN FILE INPUT */}

          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,.mp4"
            onChange={handleFileChange}
            hidden
          />
        </div>

        {/* RIGHT SIDE INFORMATION */}

        <div className="video-side-column">
          {/* UPLOAD PROGRESS */}

          <div className="video-card upload-card">
            <div className="video-card-title-icon">
              <Upload size={20} />
              <h2>Upload Video</h2>
            </div>

            <p className="video-side-description">
              Upload or replace the current How to Use video
              for all Requestor app users.
            </p>

            <div className="video-requirement">
              <div>
                <CheckCircle2 size={17} />
                <span>MP4 video format</span>
              </div>

              <div>
                <CheckCircle2 size={17} />
                <span>H.264 video codec</span>
              </div>

              <div>
                <CheckCircle2 size={17} />
                <span>Maximum 100 MB</span>
              </div>

              <div>
                <CheckCircle2 size={17} />
                <span>720p resolution recommended</span>
              </div>
            </div>

            {uploading && (
              <div className="video-progress-section">
                <div className="video-progress-heading">
                  <span>Uploading video...</span>

                  <strong>{progress}%</strong>
                </div>

                <div
                  className="video-progress-track"
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="video-progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p>
                  Please keep this page open until the upload
                  completes.
                </p>

                <button
                  className="video-cancel-btn"
                  onClick={handleCancelUpload}
                >
                  <X size={15} />
                  Cancel Upload
                </button>
              </div>
            )}

            {!uploading && (
              <div className="video-upload-hint">
                <Info size={16} />

                <p>
                  MP4 (H.264), up to 100 MB. 720p recommended.
                  Export with "Optimize for web / Fast Start".
                </p>
              </div>
            )}
          </div>

          {/* VIDEO GUIDELINES */}

          <div className="video-card guidelines-card">
            <div className="video-card-title-icon">
              <ShieldCheck size={20} />
              <h2>Video Guidelines</h2>
            </div>

            <div className="video-guideline-row">
              <span>Supported format</span>
              <strong>MP4</strong>
            </div>

            <div className="video-guideline-row">
              <span>Video codec</span>
              <strong>H.264</strong>
            </div>

            <div className="video-guideline-row">
              <span>Maximum file size</span>
              <strong>100 MB</strong>
            </div>

            <div className="video-guideline-row">
              <span>Recommended resolution</span>
              <strong>720p</strong>
            </div>

            <div className="video-guideline-row">
              <span>Upload method</span>
              <strong>Chunked Upload</strong>
            </div>

            <div className="video-guideline-note">
              <Info size={16} />

              <p>
                MOV and HEVC videos are not supported. Convert
                your video to MP4 with H.264 before uploading.
              </p>
            </div>
          </div>
        </div>
      </div>

   
    </div>
  );
};

export default VideoManagement;


