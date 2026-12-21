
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

        <style>{styles}</style>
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

      <style>{styles}</style>
    </div>
  );
};

export default VideoManagement;

// --------------------------------------------------
// PAGE STYLES
// --------------------------------------------------

const styles = `
.video-page {
  --video-navy: #14344a;
  --video-primary: #163e5c;
  --video-blue: #2878b7;
  --video-bg: #f5f7fb;
  --video-border: #e5eaf0;
  --video-text: #243447;
  --video-muted: #738195;

  
  background: var(--video-bg);
  padding: 28px 30px 40px;
  color: var(--video-text);
  box-sizing: border-box;
}

.video-page * {
  box-sizing: border-box;
}

.video-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 25px;
}

.video-heading-left {
  display: flex;
  align-items: center;
  gap: 15px;
}

.video-heading-icon {
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  background: linear-gradient(135deg, #14344a, #2878b7);
  box-shadow: 0 5px 14px rgba(20, 52, 74, 0.16);
}

.video-heading-left h1 {
  font-size: 24px;
  font-weight: 750;
  margin: 0 0 5px;
  color: var(--video-navy);
}

.video-heading-left p {
  font-size: 13px;
  margin: 0;
  color: var(--video-muted);
}

.video-refresh-btn {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 15px;
  background: white;
  border: 1px solid var(--video-border);
  border-radius: 8px;
  color: var(--video-navy);
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
}

.video-refresh-btn:hover {
  background: #f0f6fb;
}

.video-refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.video-alert {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 13px 15px;
  margin-bottom: 20px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 500;
  border: 1px solid transparent;
}

.video-alert.success {
  background: #edfaf3;
  border-color: #b9e8cd;
  color: #167548;
}

.video-alert.error {
  background: #fff1f0;
  border-color: #f2c6c2;
  color: #c0392b;
}

.video-alert.info {
  background: #eef6ff;
  border-color: #c8ddf5;
  color: #245d91;
}

.video-alert-icon {
  display: flex;
  flex-shrink: 0;
}

.video-alert span {
  flex: 1;
}

.video-alert-close {
  border: 0;
  background: transparent;
  color: inherit;
  display: flex;
  cursor: pointer;
  padding: 3px;
}

.video-main-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(290px, 0.85fr);
  gap: 22px;
  align-items: start;
}

.video-card {
  background: white;
  border: 1px solid var(--video-border);
  border-radius: 12px;
  padding: 22px;
  box-shadow: 0 2px 9px rgba(20, 52, 74, 0.035);
  min-width: 0;
}

.video-card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 19px;
  flex-wrap: wrap;
}

.video-card-header h2,
.video-card-title-icon h2 {
  font-size: 17px;
  font-weight: 700;
  margin: 0 0 5px;
  color: var(--video-navy);
}

.video-card-header p {
  font-size: 12px;
  margin: 0;
  color: var(--video-muted);
}

.video-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 650;
  white-space: nowrap;
}

.video-status.active {
  color: #167548;
  background: #e9f8f0;
}

.video-status.placeholder {
  color: #996b16;
  background: #fff6df;
}

.video-preview-wrapper {
  width: 100%;
  background: #101820;
  border-radius: 9px;
  overflow: hidden;
  min-height: 230px;
  aspect-ratio: 16 / 9;
  display: flex;
  align-items: center;
  justify-content: center;
}

.video-player {
  width: 100%;
  height: 100%;
  aspect-ratio: 16 / 9;
  display: block;
  background: #101820;
  object-fit: contain;
}

.video-empty-preview {
  color: #a9bac9;
  text-align: center;
}

.video-empty-preview p {
  font-size: 13px;
}

.video-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 19px 15px;
  margin-top: 23px;
  padding-bottom: 21px;
  border-bottom: 1px solid var(--video-border);
}

.video-detail-item {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.video-detail-icon {
  height: 37px;
  width: 37px;
  min-width: 37px;
  border-radius: 9px;
  background: #eef5fb;
  color: #2878b7;
  display: flex;
  align-items: center;
  justify-content: center;
}

.video-detail-item div:last-child {
  min-width: 0;
}

.video-detail-item span {
  display: block;
  color: var(--video-muted);
  font-size: 11px;
  margin-bottom: 5px;
}

.video-detail-item strong {
  display: block;
  color: var(--video-text);
  font-size: 12px;
  font-weight: 650;
  overflow-wrap: anywhere;
}

.video-actions {
  display: flex;
  gap: 11px;
  margin-top: 20px;
  flex-wrap: wrap;
}

.video-upload-btn,
.video-remove-btn {
  height: 42px;
  padding: 0 17px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  transition: 0.2s ease;
}

.video-upload-btn {
  color: white;
  border: 1px solid var(--video-primary);
  background: linear-gradient(110deg, #14344a, #2878b7);
}

.video-upload-btn:hover {
  box-shadow: 0 4px 12px rgba(40, 120, 183, 0.2);
  transform: translateY(-1px);
}

.video-remove-btn {
  color: #cf4141;
  border: 1px solid #f0cece;
  background: white;
}

.video-remove-btn:hover {
  background: #fff3f3;
}

.video-upload-btn:disabled,
.video-remove-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

.video-side-column {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.video-card-title-icon {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #2878b7;
  margin-bottom: 12px;
}

.video-card-title-icon h2 {
  margin: 0;
}

.video-side-description {
  font-size: 12px;
  line-height: 1.7;
  color: var(--video-muted);
  margin: 0 0 18px;
}

.video-requirement {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.video-requirement div {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 12px;
  color: #455568;
}

.video-requirement svg {
  color: #26996a;
  flex-shrink: 0;
}

.video-upload-hint {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 20px;
  padding: 12px;
  border-radius: 8px;
  background: #f0f6fc;
  color: #315e82;
}

.video-upload-hint svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.video-upload-hint p {
  margin: 0;
  font-size: 11px;
  line-height: 1.7;
}

.video-progress-section {
  margin-top: 23px;
  padding-top: 18px;
  border-top: 1px solid var(--video-border);
}

.video-progress-heading {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  margin-bottom: 10px;
}

.video-progress-heading span {
  color: #526477;
}

.video-progress-heading strong {
  color: #2878b7;
}

.video-progress-track {
  height: 9px;
  background: #e8edf3;
  border-radius: 20px;
  overflow: hidden;
}

.video-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #14344a, #3999d7);
  border-radius: 20px;
  transition: width 0.25s ease;
}

.video-progress-section > p {
  color: var(--video-muted);
  font-size: 11px;
  line-height: 1.6;
  margin: 10px 0;
}

.video-cancel-btn {
  height: 34px;
  padding: 0 12px;
  background: white;
  color: #cb4141;
  border: 1px solid #edcccc;
  border-radius: 7px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  margin-top: 5px;
}

.video-cancel-btn:hover {
  background: #fff4f4;
}

.video-guideline-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #edf0f4;
  font-size: 12px;
}

.video-guideline-row span {
  color: var(--video-muted);
}

.video-guideline-row strong {
  color: var(--video-navy);
  text-align: right;
  font-weight: 650;
}

.video-guideline-note {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 12px;
  background: #fff8eb;
  border-radius: 8px;
  color: #90651f;
  margin-top: 16px;
}

.video-guideline-note svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.video-guideline-note p {
  font-size: 11px;
  line-height: 1.7;
  margin: 0;
}

.video-loading {
  min-height: 65vh;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 12px;
  color: var(--video-primary);
}

.video-loading p {
  font-size: 13px;
  color: var(--video-muted);
}

@media (max-width: 1050px) {
  .video-main-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .video-side-column {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
  }
}

@media (max-width: 700px) {
  .video-page {
    padding: 18px 14px 30px;
  }

  .video-header {
    align-items: flex-start;
  }

  .video-heading-left h1 {
    font-size: 19px;
  }

  .video-heading-left p {
    line-height: 1.5;
  }

  .video-heading-icon {
    width: 43px;
    height: 43px;
  }

  .video-refresh-btn {
    padding: 0 10px;
    font-size: 0;
  }

  .video-refresh-btn svg {
    width: 17px;
  }

  .video-card {
    padding: 16px;
  }

  .video-side-column {
    display: flex;
  }

  .video-details {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }

  .video-actions {
    flex-direction: column;
  }

  .video-upload-btn,
  .video-remove-btn {
    width: 100%;
  }

  .video-preview-wrapper {
    min-height: 180px;
  }

  .video-card-header {
    flex-direction: column;
  }
}
`;
