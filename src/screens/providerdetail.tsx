
import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation, } from "react-router-dom";
import {
  FaStar,
  FaEnvelope,
  FaPhone,
  FaCheckCircle,
  FaInfoCircle,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaIdCard,
  FaBriefcase,
  FaCreditCard,
  FaBell,
  FaCertificate,
  FaUserCircle,
  FaTimes,
} from "react-icons/fa";
import { ArrowLeft, Pencil } from "lucide-react";
import rating1 from "../assets/rating1.png";
import rating2 from "../assets/rating2.png";
import rating3 from "../assets/rating3.png";
import {
  getAllProviders,
  getProfileImage,
  getAdminUserReviews,
  uploadLicenseProof,
  updateCaregiverLicenseDocument,
  getCaregiverLicenses,
  getAdminLicenseTypes,
  addCaregiverLicense,
  updateCaregiverLicense,
  deleteCaregiverLicense,
  uploadAdminProfilePhoto,
  getCaregiverProfile,
  updateCaregiverProfile,
} from "../service/admin.service";
import { BriefcaseBusiness ,Trash2} from "lucide-react";
import CaregiverServiceModal from "../components/caregiverservicemodel";

import { decryptData } from "../utils/crypto";
import { api } from "../service/api";

const colors = {
  navy: "#14344A",
  blue: "#163A5F",
  muted: "#667085",
  border: "#E6EBF1",
  background: "#F5F7FB",
  pale: "#F8FAFC",
};

const cardStyle: React.CSSProperties = {
  background: "#FFFFFF",
  border: `1px solid ${colors.border}`,
  borderRadius: 20,
  padding: 24,
  boxShadow: "0 5px 20px rgba(16, 24, 40, 0.045)",
  minWidth: 0,
};

const labelStyle: React.CSSProperties = {
  color: colors.muted,
  fontSize: 12,
  fontWeight: 700,
  marginBottom: 6,
  letterSpacing: 0.2,
  overflowWrap: "anywhere",
};

const valueStyle: React.CSSProperties = {
  color: colors.navy,
  fontSize: 14,
  fontWeight: 500,
  overflowWrap: "anywhere",
  whiteSpace: "pre-wrap",
  lineHeight: 1.6,
};


interface UserAvatarProps {
  profileImage?: string | null;
}

const UserAvatar: React.FC<UserAvatarProps> = ({ profileImage }) => {
  const [imageError, setImageError] = useState(false);

  const hasImage =
    !!profileImage &&
    profileImage.trim() !== "" &&
    profileImage !== "undefined";

  if (!hasImage || imageError) {
    return (
      <FaUserCircle
        className="text-gray-400"
        style={{
          width: "40px",
          height: "40px",
          minWidth: "40px",
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <img
      src={getProfileImage(profileImage)}
      alt="User Profile"
      width={40}
      height={40}
      crossOrigin="anonymous"
      className="w-10 h-10 rounded-full object-cover"
      style={{
        display: "block",
  width: 104,
  height: 104,
  minWidth: 104,
  minHeight: 104,
  borderRadius: "50%",
  objectFit: "cover",
  flexShrink: 0,
      }}
      onLoad={() => {
        console.log("Profile image loaded:", profileImage);
      }}
      onError={(e) => {
        console.error("Profile image failed:", e.currentTarget.src);
        setImageError(true);
      }}
    />
  );
};

const formatDate = (value: any, includeTime = false): string => {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return includeTime
    ? date.toLocaleString()
    : date.toLocaleDateString();
};

const display = (value: any): string => {
  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return String(value);
};

const Field: React.FC<{
  label: string;
  value?: React.ReactNode;
  wide?: boolean;
}> = ({ label, value, wide }) => (
  <div
    style={{
      minWidth: 0,
      gridColumn: wide ? "1 / -1" : undefined,
    }}
  >
    <div style={labelStyle}>{label}</div>
    <div style={valueStyle}>
      {value === null || value === undefined || value === ""
        ? "N/A"
        : value}
    </div>
  </div>
);

const Section: React.FC<{
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, description, icon, children }) => (
  <section style={cardStyle}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        borderBottom: `1px solid ${colors.border}`,
        paddingBottom: 15,
        marginBottom: 22,
      }}
    >
      {icon && (
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            background: "#EAF5FB",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: colors.navy,
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
      )}

      <div style={{ minWidth: 0 }}>
        <h2
          style={{
            color: colors.navy,
            fontSize: 18,
            margin: 0,
            fontWeight: 800,
          }}
        >
          {title}
        </h2>

        {description && (
          <p
            style={{
              color: colors.muted,
              fontSize: 12,
              margin: "6px 0 0",
              lineHeight: 1.6,
            }}
          >
            {description}
          </p>
        )}
      </div>
    </div>

    {children}
  </section>
);

const FieldGrid: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
      gap: "20px 24px",
      minWidth: 0,
    }}
  >
    {children}
  </div>
);

const SummaryItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}> = ({ icon, label, value }) => (
  <div
    style={{
      display: "flex",
      alignItems: "flex-start",
      gap: 12,
      minWidth: 0,
    }}
  >
    <div
      style={{
        width: 38,
        height: 38,
        flexShrink: 0,
        borderRadius: 12,
        background: "#EAF5FB",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: colors.navy,
      }}
    >
      {icon}
    </div>

    <div style={{ minWidth: 0, paddingTop: 1 }}>
      <div style={labelStyle}>{label}</div>
      <div style={valueStyle}>{value || "N/A"}</div>
    </div>
  </div>
);


/**
 * Shows an uploaded image or PDF when the file type is supported.
 * The original path is retained as a link for troubleshooting/opening.
 */

const API_ORIGIN = "https://api.senioramerica.us";

const resolveMediaUrl = (url?: string) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
};

const DocumentPreview: React.FC<{
  path?: string;
  label?: string;
}> = ({ path, label = "Document" }) => {
  const [signedUrl, setSignedUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadDocument = async () => {
      setSignedUrl("");
      setError("");

      if (!path || typeof path !== "string" || !path.trim()) {
        setError("No document uploaded.");
        return;
      }

      setLoading(true);

      try {
        const params = new URLSearchParams({
          path: path.trim(),
        });

        const response: any = await api.get(
          `/media/sign?${params.toString()}`
        );

        // Actual response from your API wrapper
        const signedPath =
          response?.url ||
          response?.data?.url ||
          response?.data?.data?.url;

        if (!signedPath) {
          console.error("Unexpected sign-media response:", response);
          throw new Error("Signed document URL was not returned.");
        }

        const finalUrl = resolveMediaUrl(signedPath);

        if (!cancelled) {
          setSignedUrl(finalUrl);
        }
      } catch (err: any) {
        console.error("DOCUMENT SIGNING ERROR:", err);
        console.error("API ERROR RESPONSE:", err?.response?.data);
        console.error("API ERROR STATUS:", err?.response?.status);

        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
            err?.message ||
            "Unable to generate secure document link."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDocument();

    return () => {
      cancelled = true;
    };
  }, [path, retryCount]);

  const normalizedPath = (path || "").split("?")[0].toLowerCase();

  const isImage = /\.(jpg|jpeg|png|gif|webp|bmp|avif)$/i.test(
    normalizedPath
  );

  const isPdf = /\.pdf$/i.test(normalizedPath);

  const fileType = isPdf ? "PDF Document" : isImage ? "Image Document" : "Document";

  return (
    <div
      style={{
        display: "grid",
        gap: 14,
        minWidth: 0,
      }}
    >
      {/* LOADING STATE */}
      {loading && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: 20,
            background: "#F7FAFD",
            border: "1px solid #E1EAF3",
            borderRadius: 16,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: "#E6EFF8",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
            }}
          >
            ⟳
          </div>

          <div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: "#14344A",
              }}
            >
              Preparing secure document
            </div>

            <div
              style={{
                marginTop: 4,
                fontSize: 12,
                color: "#71849A",
              }}
            >
              Please wait while {label.toLowerCase()} is being prepared...
            </div>
          </div>
        </div>
      )}

      {/* ERROR STATE */}
      {!loading && error && (
        <div
          style={{
            padding: 18,
            background: "#FFF8F8",
            border: "1px solid #F0D5D5",
            borderRadius: 15,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                flexShrink: 0,
                borderRadius: 11,
                background: "#FDEAEA",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#B42318",
                fontSize: 18,
              }}
            >
              !
            </div>

            <div style={{ flex: 1 }}>
              <div
                style={{
                  color: "#8F2525",
                  fontWeight: 700,
                  fontSize: 14,
                }}
              >
                Document unavailable
              </div>

              <div
                style={{
                  color: "#9B5555",
                  fontSize: 12,
                  marginTop: 5,
                  lineHeight: 1.6,
                }}
              >
                {error}
              </div>

              <button
                type="button"
                onClick={() => setRetryCount((prev) => prev + 1)}
                style={{
                  marginTop: 12,
                  padding: "9px 14px",
                  border: "none",
                  borderRadius: 9,
                  background: "#14344A",
                  color: "#FFFFFF",
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Retry Loading
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DOCUMENT CARD */}
      {!loading && !error && signedUrl && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
            padding: 20,
            border: "1px solid #DFE8F1",
            borderRadius: 16,
            background:
              "linear-gradient(135deg, #FFFFFF 0%, #F6F9FC 100%)",
            boxShadow: "0 4px 15px rgba(20,52,74,0.04)",
          }}
        >
          {/* File icon */}
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 16,
              background: isPdf ? "#FFF0EE" : "#EAF3FC",
              color: isPdf ? "#C24132" : "#1B5B87",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 25,
              flexShrink: 0,
            }}
          >
            {isPdf ? "PDF" : "IMG"}
          </div>

          {/* Document info */}
          <div
            style={{
              flex: "1 1 160px",
              minWidth: 0,
            }}
          >
            <div
              style={{
                color: "#14344A",
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              {label}
            </div>

            <div
              style={{
                color: "#71849A",
                fontSize: 12,
                marginTop: 5,
              }}
            >
              {fileType} • Securely stored
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                marginTop: 8,
                color: "#16804A",
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              <span>●</span>
              Secure link generated successfully
            </div>
          </div>

          {/* OPEN DOCUMENT */}
          <a
            href={signedUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              padding: "12px 18px",
              borderRadius: 11,
              background: "linear-gradient(135deg, #14344A, #1E5276)",
              color: "#FFFFFF",
              textDecoration: "none",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 0.2,
              boxShadow: "0 4px 10px rgba(20,52,74,0.15)",
              whiteSpace: "nowrap",
            }}
          >
            ↗ View {isPdf ? "PDF" : "Document"}
          </a>
        </div>
      )}
    </div>
  );
};



const ProviderDetails: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const [provider, setProvider] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [ssnValue, setSsnValue] = useState("");
  const [loadingSsn] = useState(false);
  const [showSsn, setShowSsn] = useState(false);
  const [showReviews, setShowReviews] = useState(false);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState("");
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotalPages, setReviewTotalPages] = useState(1);
  const [reviewSummary, setReviewSummary] = useState<any>(null);
  const [uploadingLicenseId, setUploadingLicenseId] = useState<string | null>(null);
  const [licenseRecords, setLicenseRecords] = useState<any[]>([]);
const [licenseTypes, setLicenseTypes] = useState<any[]>([]);
const [licenseLoading, setLicenseLoading] = useState(false);
const [licenseSaving, setLicenseSaving] = useState(false);
const [showLicenseModal, setShowLicenseModal] = useState(false);
const [editingLicenseId, setEditingLicenseId] = useState<string | null>(null);
const [showCategoryActivation, setShowCategoryActivation] = useState(false);
const [showDeleteSsnModal, setShowDeleteSsnModal] = useState(false);
const [deletingSsn, setDeletingSsn] = useState(false);
const [licenseForm, setLicenseForm] = useState({
  type: "",
  number: "",
  state: "",
  issueDate:"",
  expiryDate: "",
});

const [licenseFile, setLicenseFile] = useState<File | null>(null);
const [photoUploading, setPhotoUploading] = useState(false);
const [photoPreview, setPhotoPreview] = useState("");
const [showProfileModal, setShowProfileModal] = useState(false);
const [profileSaving, setProfileSaving] = useState(false);

const [profileForm, setProfileForm] = useState({
  firstName: "",
  middleName: "",
  lastName: "",
  email: "",
  phone: "",
  gender: "",
  dateOfBirth: "",
  professionalTitle: "",
  experience: "",
  bio: "",
  caringMessage: "",
  workAreaAddress: "",
  zipCode: "",
  radius: "",
  latitude: "",
  longitude: "",
});

  useEffect(() => {
    let active = true;

    const fetchProviderDetails = async () => {
      try {
        setLoading(true);

        const firstRes = await getAllProviders(1, 100);
        let providers = [...(firstRes.users || [])];
        const totalPages = firstRes.pagination?.totalPages || 1;

        for (let page = 2; page <= totalPages; page++) {
          const res = await getAllProviders(page, 100);
          providers = [...providers, ...(res.users || [])];
        }

        const match = providers.find(
          (item: any) => item._id?.toString() === id
        );

        if (active) {
          setProvider(match || null);

          setSsnValue("");
          setShowSsn(false);
        }
      } catch (error) {
        console.error("Failed to fetch provider details:", error);

        if (active) {
          setProvider(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchProviderDetails();

    return () => {
      active = false;
    };
  }, [id]);


useEffect(() => {
  if (!id) return;

  let active = true;

  const loadLicenses = async () => {
    try {
      setLicenseLoading(true);

      const [licenseResponse, typeResponse] = await Promise.all([
        getCaregiverLicenses(id),
        getAdminLicenseTypes(),
      ]);

      if (!active) return;

      const licenses =
        licenseResponse?.data?.licenses ||
        (licenseResponse as any)?.licenses ||
        [];

      setLicenseRecords(licenses);

      setLicenseTypes(Array.isArray(typeResponse) ? typeResponse : []);
    } catch (error) {
      console.error("Failed to load caregiver licenses:", error);

      if (active) {
        setLicenseRecords([]);
        setLicenseTypes([]);
      }
    } finally {
      if (active) setLicenseLoading(false);
    }
  };

  loadLicenses();

  return () => {
    active = false;
  };
}, [id]);


  const [decryptedDirectDeposit, setDecryptedDirectDeposit] = useState({
    bankName: "",
    accountNumber: "",
    routingNumber: "",
    accountType: "",
    accountHolderFirstName: "",
    accountHolderLastName: "",
    bankAddress: "",
  });

  useEffect(() => {
    let isMounted = true;

    const decryptField = async (value?: string): Promise<string> => {
      if (!value) return "";

      const decryptedValue = await decryptData(value);

      // Agar value encrypted nahi hai, to original value preserve karo.
      return decryptedValue ?? value;
    };

    const decryptBankDetails = async () => {
      const details = provider?.providerInfo?.directDeposit;

      if (!details) {
        if (isMounted) {
          setDecryptedDirectDeposit({
            bankName: "",
            accountNumber: "",
            routingNumber: "",
            accountType: "",
            accountHolderFirstName: "",
            accountHolderLastName: "",
            bankAddress: "",
          });
        }
        return;
      }

      const [
        bankName,
        accountNumber,
        routingNumber,
        accountType,
        accountHolderFirstName,
        accountHolderLastName,
        bankAddress,
      ] = await Promise.all([
        decryptField(details.bankName),
        decryptField(details.accountNumber),
        decryptField(details.routingNumber),
        decryptField(details.accountType),
        decryptField(details.accountHolderFirstName),
        decryptField(details.accountHolderLastName),
        decryptField(details.bankAddress),
      ]);

      if (isMounted) {
        setDecryptedDirectDeposit({
          bankName,
          accountNumber,
          routingNumber,
          accountType,
          accountHolderFirstName,
          accountHolderLastName,
          bankAddress,
        });
      }
    };

    decryptBankDetails();

    return () => {
      isMounted = false;
    };
  }, [
    provider?.providerInfo?.directDeposit?.bankName,
    provider?.providerInfo?.directDeposit?.accountNumber,
    provider?.providerInfo?.directDeposit?.routingNumber,
    provider?.providerInfo?.directDeposit?.accountType,
    provider?.providerInfo?.directDeposit?.accountHolderFirstName,
    provider?.providerInfo?.directDeposit?.accountHolderLastName,
    provider?.providerInfo?.directDeposit?.bankAddress,
  ]);

  const fetchProviderReviews = async (page: number = 1) => {
    if (!id) return;

    try {
      setReviewsLoading(true);
      setReviewsError("");

      const response: any = await getAdminUserReviews(
        id,
        "provider",
        page,
        10
      );

      // API service response unwrap kar sakti hai.
      // Array aur full response dono structures handle karein.
      const reviewList = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : [];

      setReviews(reviewList);

      if (!Array.isArray(response)) {
        setReviewSummary(response?.summary ?? null);

        const pagination = response?.pagination;

        setReviewPage(pagination?.currentPage ?? page);
        setReviewTotalPages(
          Math.max(1, pagination?.totalPages ?? 1)
        );
      } else {
        setReviewPage(page);

        // Provider profile mein totalReviews available hai.
        setReviewTotalPages(
          Math.max(1, Math.ceil((Number(info?.totalReviews) || 0) / 10))
        );
      }
    } catch (error: any) {
      console.error("Failed to fetch provider reviews:", error);
      setReviewsError(
        error?.message || "Failed to load reviews. Please try again."
      );
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  };

  const openProviderReviews = () => {
    setShowReviews(true);
    setReviewPage(1);
    void fetchProviderReviews(1);
  };

  const closeProviderReviews = () => {
    setShowReviews(false);
    setReviewsError("");
  };


  const handleProfilePhotoUpload = async (
  event: React.ChangeEvent<HTMLInputElement>
) => {
  const file = event.target.files?.[0];

  if (!file || !id || photoUploading) return;

  const allowedTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
  ];

  if (!allowedTypes.includes(file.type)) {
    alert("Only JPG, JPEG and PNG images are allowed.");
    event.target.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    alert("Image size must not exceed 5 MB.");
    event.target.value = "";
    return;
  }

  const previewUrl = URL.createObjectURL(file);

  try {
    setPhotoUploading(true);
    setPhotoPreview(previewUrl);

    const response = await uploadAdminProfilePhoto(id, file);

    const updatedImage = response?.data?.profileImage;

    if (!updatedImage) {
      throw new Error("Profile photo URL was not returned by server.");
    }

    setProvider((previous: any) => ({
      ...previous,
      profileImage: updatedImage,
    }));

    setPhotoPreview("");

    alert("Caregiver profile photo updated successfully.");
  } catch (error: any) {
    console.error("Caregiver profile photo upload failed:", error);

    setPhotoPreview("");

    alert(
      error?.message || "Unable to upload caregiver profile photo."
    );
  } finally {
    URL.revokeObjectURL(previewUrl);
    setPhotoUploading(false);
    event.target.value = "";
  }
};

const openEditProfile = async () => {
  if (!id) return;

  try {
    const response: any = await getCaregiverProfile(id);

    const profile =
      response?.data?.caregiver ||
      response?.data?.profile ||
      response?.caregiver ||
      response?.profile ||
      response?.data ||
      response;

    const profileInfo = profile?.providerInfo || {};
    const area = profile?.workArea || profileInfo?.workArea || {};
    const center = area?.center || {};

    setProfileForm({
      firstName: profile?.firstName || provider?.firstName || "",
      middleName: profile?.middleName || provider?.middleName || "",
      lastName: profile?.lastName || provider?.lastName || "",
      email: profile?.email || provider?.email || "",
      phone: profile?.phone || provider?.phone || "",
      gender: profile?.gender || profileInfo?.gender || "",
      dateOfBirth: profile?.dateOfBirth
        ? String(profile.dateOfBirth).slice(0, 10)
        : "",
      professionalTitle:
        profile?.professionalTitle ||
        profileInfo?.professionalTitle ||
        "",
      experience: String(
        profile?.experience ?? profileInfo?.experience ?? ""
      ),
      bio: profile?.bio || profileInfo?.bio || "",
      caringMessage:
        profile?.caringMessage || profileInfo?.caringMessage || "",
      workAreaAddress: area?.address || "",
      zipCode: area?.zipCode || "",
      radius: String(area?.radius ?? ""),
      latitude: String(center?.latitude ?? ""),
      longitude: String(center?.longitude ?? ""),
    });

    setShowProfileModal(true);
  } catch (error: any) {
    console.error("Failed to load caregiver profile:", error);
    alert(error?.message || "Unable to load caregiver profile.");
  }
};


const handleSaveProfile = async () => {
  if (!id) return;

  if (
    !profileForm.firstName.trim() ||
    !profileForm.lastName.trim() ||
    !profileForm.email.trim()
  ) {
    alert("First Name, Last Name and Email are required.");
    return;
  }

  try {
    setProfileSaving(true);

    const payload = {
      firstName: profileForm.firstName.trim(),
      middleName: profileForm.middleName.trim(),
      lastName: profileForm.lastName.trim(),
      email: profileForm.email.trim(),
      phone: profileForm.phone.trim(),
      dateOfBirth: profileForm.dateOfBirth || undefined,

      providerInfo: {
        gender: profileForm.gender,
        professionalTitle: profileForm.professionalTitle.trim(),
        experience:
          profileForm.experience === ""
            ? undefined
            : Number(profileForm.experience),
        bio: profileForm.bio.trim(),
        caringMessage: profileForm.caringMessage.trim(),

        workArea: {
          address: profileForm.workAreaAddress.trim(),
          zipCode: profileForm.zipCode.trim(),
          radius:
            profileForm.radius === ""
              ? undefined
              : Number(profileForm.radius),

          center: {
            latitude:
              profileForm.latitude === ""
                ? undefined
                : Number(profileForm.latitude),

            longitude:
              profileForm.longitude === ""
                ? undefined
                : Number(profileForm.longitude),
          },
        },
      },
    };

    const response: any = await updateCaregiverProfile(id, payload);

    console.log("CAREGIVER UPDATE RESPONSE:", response);

    setProvider((previous: any) => ({
      ...previous,
      firstName: payload.firstName,
      middleName: payload.middleName,
      lastName: payload.lastName,
      email: payload.email,
      phone: payload.phone,
      dateOfBirth: payload.dateOfBirth,
      providerInfo: {
        ...previous?.providerInfo,
        ...payload.providerInfo,
      },
    }));

    setShowProfileModal(false);

    alert("Caregiver profile updated successfully.");

  } catch (error: any) {
    console.error(
      "CAREGIVER PROFILE UPDATE ERROR:",
      error?.response?.data || error
    );

    alert(
      error?.response?.data?.message ||
      error?.message ||
      "Unable to update caregiver profile."
    );
  } finally {
    setProfileSaving(false);
  }
};

  const handleLicenseDocumentUpload = async (
    licenseId: string,
    file: File
  ) => {
    if (!id || !licenseId || !file) {
      alert("Missing caregiver or license information.");
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/jpg",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Please upload a PDF, JPG, PNG, or WEBP document.");
      return;
    }

    try {
      setUploadingLicenseId(licenseId);

      // Step 1: Upload document
      const uploadResponse = await uploadLicenseProof(file);

      if (!uploadResponse?.url) {
        throw new Error("Document URL was not returned.");
      }

      // Step 2: Update the existing license only
      await updateCaregiverLicenseDocument(
        id,
        licenseId,
        uploadResponse.url
      );

      setLicenseRecords((previous) =>
  previous.map((license) =>
    license._id === licenseId
      ? { ...license, photoUrl: uploadResponse.url }
      : license
  )
);

      alert("License document uploaded successfully.");
    } catch (error: any) {
      console.error("License document upload error:", error);
      alert(error?.message || "Failed to upload license document.");
    } finally {
      setUploadingLicenseId(null);
    }
  };


  const openAddLicenseModal = () => {
  setEditingLicenseId(null);
  setLicenseForm({
    type: "",
    number: "",
    state: "",
    issueDate: "",
    expiryDate: "",
  });
  setLicenseFile(null);
  setShowLicenseModal(true);
};

const openEditLicenseModal = (license: any) => {
  setEditingLicenseId(license._id);

  setLicenseForm({
    type: license.type || "",
    number: license.number || "",
    state: license.state || "",
    issueDate:license.issueDate||"",
    expiryDate: license.expiryDate
      ? String(license.expiryDate).slice(0, 10)
      : "",
  });

  setLicenseFile(null);
  setShowLicenseModal(true);
};

const handleSaveLicense = async () => {
  if (!id) return;

  if (
    !licenseForm.type ||
    !licenseForm.number.trim() ||
    !licenseForm.state.trim()
  ) {
    alert("Please fill License Type, License Number and State.");
    return;
  }

  try {
    setLicenseSaving(true);

    const payload = {
      type: licenseForm.type,
      number: licenseForm.number.trim(),
      state: licenseForm.state.trim(),
      issueDate:licenseForm.issueDate || undefined,
      expiryDate: licenseForm.expiryDate || undefined,
    };

    let savedLicense: any;

    if (editingLicenseId) {
      const response: any = await updateCaregiverLicense(
        id,
        editingLicenseId,
        payload
      );

      savedLicense =
        response?.data?.license ||
        response?.license ||
        response?.data;
    } else {
      const response: any = await addCaregiverLicense(id, payload);

      savedLicense =
        response?.data?.license ||
        response?.license ||
        response?.data;
    }

    // Agar add/edit ke saath document bhi select kiya hai
    if (licenseFile) {
      const licenseId = editingLicenseId || savedLicense?._id;

      if (!licenseId) {
        throw new Error(
          "License was saved, but its ID was not returned. Upload the document separately."
        );
      }

      const uploadResponse = await uploadLicenseProof(licenseFile);

      if (!uploadResponse?.url) {
        throw new Error("Uploaded document URL was not returned.");
      }

      await updateCaregiverLicenseDocument(
        id,
        licenseId,
        uploadResponse.url
      );
    }

    // Fresh data fetch after save
    const refreshed: any = await getCaregiverLicenses(id);

    setLicenseRecords(
      refreshed?.data?.licenses ||
      refreshed?.licenses ||
      []
    );

    setShowLicenseModal(false);
    setEditingLicenseId(null);
    setLicenseFile(null);

    alert(
      editingLicenseId
        ? "License updated successfully."
        : "License added successfully."
    );
  } catch (error: any) {
    console.error("Save license error:", error);
    alert(error?.message || "Failed to save license.");
  } finally {
    setLicenseSaving(false);
  }
};

const handleDeleteLicense = async (licenseId: string) => {
  if (!id || !licenseId) return;

  const confirmed = window.confirm(
    "Are you sure you want to delete this license?"
  );

  if (!confirmed) return;

  try {
    await deleteCaregiverLicense(id, licenseId);

    setLicenseRecords((previous) =>
      previous.filter((license) => license._id !== licenseId)
    );

    alert("License deleted successfully.");
  } catch (error: any) {
    console.error("Delete license error:", error);
    alert(error?.message || "Failed to delete license.");
  }
};

  const handleSsnReveal = () => {
    setShowSsn(true);

    if (ssnValue || loadingSsn) return;

    const identity = provider?.providerInfo?.identityData;

    // API se already decrypted SSN mil raha hai
    const ssn = String(
      identity?.ssn || identity?.ssnLast4 || ""
    ).replace(/\D/g, "");

    if (ssn.length === 9) {
      setSsnValue(ssn);
    } else if (ssn.length === 4) {
      setSsnValue(ssn);
    } else {
      setSsnValue("Not Available");
    }
  };

  const handleDeleteSsn = async () => {
  if (!id || deletingSsn) return;

  try {
    setDeletingSsn(true);

    // New admin-only backend API
    await api.delete(`/admin/caregivers/${id}/ssn`);

    // Update frontend state after successful deletion
    setProvider((previous: any) => ({
      ...previous,
      providerInfo: {
        ...previous?.providerInfo,
        identityData: {
          ...previous?.providerInfo?.identityData,
          ssn: undefined,
          ssnLast4: undefined,
        },
      },
    }));

    setSsnValue("");
    setShowSsn(false);
    setShowDeleteSsnModal(false);

    alert("Caregiver SSN permanently deleted successfully.");
  } catch (error: any) {
    console.error(
      "SSN DELETE ERROR:",
      error?.response?.data || error
    );

    alert(
      error?.response?.data?.message ||
      error?.message ||
      "Unable to delete caregiver SSN."
    );
  } finally {
    setDeletingSsn(false);
  }
};

  if (loading) {
    return (
      <div
        style={{
          marginLeft: 260,
          marginTop: 80,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div className="spinner-border" />
      </div>
    );
  }

  if (!provider) {
    return (
      <div
        style={{
          marginLeft: 260,
          marginTop: 100,
          textAlign: "center",
          color: colors.navy,
        }}
      >
        No Care giver Found
      </div>
    );
  }

  const info = provider.providerInfo || {};
  const identity = info.identityData || {};
  const workArea = info.workArea || {};
  const center = workArea.center || {};
  const directDeposit = info.directDeposit || {};
  const notificationSettings = info.notificationSettings || {};
  const alertTypes = notificationSettings.alertTypes || {};
  const notificationPreferences = notificationSettings.preferences || {};

  const fullName =
    [
      provider.firstName,
      provider.middleName,
      provider.lastName,
    ]
      .filter(Boolean)
      .join(" ") || "Care giver";



  const stats = [
    {
      image: rating1,
      value: info.experience ?? "N/A",
      label: "Years Experience",
    },
    {
      image: rating3,
      value: info.hourlyRate ?? "N/A",
      label: "Hourly Rate",
    },
    {
      image: rating2,
      value: info.completedBookings ?? 0,
      label: "Tasks Completed",
    },
  ];

  const listBox: React.CSSProperties = {
    border: `1px solid ${colors.border}`,
    borderRadius: 14,
    padding: 16,
    background: colors.pale,
    minWidth: 0,
  };

  const smallTitle: React.CSSProperties = {
    margin: "0 0 14px",
    color: colors.navy,
    fontSize: 14,
    fontWeight: 800,
  };

  const licenseInputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px 13px",
  border: "1px solid #D8E1EA",
  borderRadius: 10,
  background: "#FFFFFF",
  color: "#14344A",
  fontSize: 13,
  outline: "none",
};

  return (
    <div
      style={{
        marginLeft: 260,
        marginTop: 70,
        minHeight: "100vh",
        background: colors.background,
        padding: 30,
        color: colors.navy,
      }}
    >
      <button
        onClick={() =>
          navigate("/users", {
            state: {
              activeTab: location.state?.activeTab || "provider",
            },
          })
        }
        className="booking-back-btn "


      >
        <ArrowLeft size={18} /> Back
      </button>

      {/* CAREGIVER PROFILE HEADER */}
      <section
        style={{
          background:
            "linear-gradient(115deg, #FFFF6D 0%, #BDEBFA 55%, #8FDAFA 100%)",
          borderRadius: 26,
          padding: "30px 32px",
          marginTop: "4px",
          marginBottom: 24,
          boxShadow: "0 10px 28px rgba(20,52,74,0.09)",
          display: "flex",
          alignItems: "center",
          gap: 24,
          justifyContent: "space-between",
          flexWrap: "wrap",
        }}
      >

        {/* Caregiver Profile Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            flexWrap: "wrap",
          }}
        >
         {/* CAREGIVER PROFILE IMAGE WITH EDIT ICON */}
<div
  style={{
    position: "relative",
    width: 104,
    height: 104,
    minWidth: 104,
    flexShrink: 0,
  }}
>
  {/* PROFILE IMAGE */}
  <div
    style={{
      width: 104,
      height: 104,
      borderRadius: "50%",
      border: "4px solid #FFFFFF",
      boxShadow: "0 5px 16px rgba(0,0,0,0.12)",
      overflow: "hidden",
      background: "#FFFFFF",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <UserAvatar
      key={
        photoPreview ||
        provider.profileImage ||
        provider.providerInfo?.profileImage ||
        provider.providerInfo?.profilePhoto ||
        provider.profilePhoto ||
        "default"
      }
      profileImage={
        photoPreview ||
        provider.profileImage ||
        provider.providerInfo?.profileImage ||
        provider.providerInfo?.profilePhoto ||
        provider.profilePhoto ||
        ""
      }
    />
  </div>

  {/* EDIT ICON */}
  <label
    title="Change Profile Photo"
    style={{
      position: "absolute",
      right: 0,
      bottom: 3,
      width: 34,
      height: 34,
      borderRadius: "50%",
      background: "#14344A",
      color: "#FFFFFF",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      border: "3px solid #FFFFFF",
      cursor: photoUploading ? "not-allowed" : "pointer",
      opacity: photoUploading ? 0.6 : 1,
      boxShadow: "0 3px 8px rgba(0,0,0,0.2)",
    }}
  >
    {photoUploading ? (
      <span style={{ fontSize: 10 }}>...</span>
    ) : (
      <Pencil size={16} />
    )}

    <input
      type="file"
      accept="image/jpeg,image/jpg,image/png"
      onChange={handleProfilePhotoUpload}
      disabled={photoUploading}
      style={{ display: "none" }}
    />
  </label>
</div>

          {/* Caregiver Details */}
          <div style={{ flex: "1 1 260px", minWidth: 0 }}>
            {/* Profile Badge */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "6px 11px",
                borderRadius: 20,
                background: "rgba(255,255,255,0.72)",
                color: colors.navy,
                fontSize: 12,
                fontWeight: 800,
                marginBottom: 9,
              }}
            >
              CAREGIVER PROFILE
            </div>

            {/* Caregiver Name */}
            <h1
              style={{
                fontSize: 28,
                lineHeight: 1.25,
                fontWeight: 800,
                margin: "0 0 8px",
                color: colors.navy,
                overflowWrap: "anywhere",
              }}
            >
              {fullName}
            </h1>

            {/* Contact & Rating */}
            <div
              style={{
                display: "flex",
                gap: 14,
                flexWrap: "wrap",
                alignItems: "center",
                color: colors.navy,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <FaEnvelope />
                {provider.email || "No email"}
              </span>

              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <FaPhone />
                {provider.phone || "No phone"}
              </span>

              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <FaStar color="#9A6700" />
                {info.rating ?? provider.rating ?? 0} Rating (
                <button
                  type="button"
                  onClick={openProviderReviews}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: colors.navy,
                    textDecoration: "underline",
                    cursor: "pointer",
                    padding: 0,
                    font: "inherit",
                    fontWeight: 700,
                  }}
                  aria-label={`View ${info.totalReviews ?? 0} care giver reviews`}
                >
                  {info.totalReviews ?? 0} reviews
                </button>
                )
              </span>
            </div>
          </div>
        </div>


      <div
  style={{
    display: "flex",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  }}
>
  <div
    style={{
      padding: "10px 15px",
      borderRadius: 14,
      background: "rgba(255,255,255,0.78)",
      fontSize: 13,
      fontWeight: 800,
      color: info.isVerified ? "#137547" : "#9A5700",
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
    }}
  >
    <FaCheckCircle />
    {info.isVerified
      ? "Verified Care giver"
      : "Verification Pending"}
  </div>

  <button
    type="button"
    onClick={() => setShowCategoryActivation(true)}
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      padding: "11px 16px",
      border: "none",
      borderRadius: 12,
      background: "#14344A",
      color: "#FFFFFF",
      fontWeight: 700,
      fontSize: 13,
      cursor: "pointer",
    }}
  >
    <BriefcaseBusiness size={17} />
    Activate Categories
  </button>
  <button
  type="button"
  onClick={() => void openEditProfile()}
  style={{
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "11px 16px",
    border: "1px solid #14344A",
    borderRadius: 12,
    background: "#FFFFFF",
    color: "#14344A",
    fontWeight: 700,
    fontSize: 13,
    cursor: "pointer",
  }}
>
  <Pencil size={16} />
  Edit Profile
</button>
</div>
      </section>

      {/* SUMMARY STATS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 18,
          marginBottom: 24,
        }}
      >
        {stats.map((item) => (
          <div
            key={item.label}
            style={{
              ...cardStyle,
              display: "flex",
              alignItems: "center",
              gap: 16,
            }}
          >
            <div
              style={{
                width: 54,
                height: 54,
                flexShrink: 0,
                borderRadius: 16,
                background: "#F0F7FB",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <img
                src={item.image}
                alt=""
                width={36}
                height={36}
                style={{ objectFit: "contain" }}
              />
            </div>

            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  color: colors.navy,
                  fontSize: 23,
                  fontWeight: 800,
                  overflowWrap: "anywhere",
                }}
              >
                {item.value}
              </div>

              <div
                style={{
                  color: colors.muted,
                  fontSize: 12,
                  fontWeight: 600,
                  marginTop: 3,
                }}
              >
                {item.label}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* CONTACT OVERVIEW AND ABOUT */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 22,
          marginBottom: 24,
        }}
      >
        <section style={cardStyle}>
          <h2
            style={{
              margin: "0 0 22px",
              color: colors.navy,
              fontSize: 18,
              fontWeight: 800,
            }}
          >
            Contact & Account Overview
          </h2>

          <div style={{ display: "grid", gap: 20 }}>
            <SummaryItem
              icon={<FaEnvelope />}
              label="Email Address"
              value={provider.email}
            />
            <SummaryItem
              icon={<FaPhone />}
              label="Phone Number"
              value={provider.phone}
            />
            <SummaryItem
              icon={<FaCalendarAlt />}
              label="Date Created"
              value={formatDate(provider.createdAt)}
            />
            <SummaryItem
              icon={<FaMapMarkerAlt />}
              label="Work Area"
              value={workArea.address}
            />
          </div>
        </section>

        <section style={cardStyle}>
          <h2
            style={{
              margin: "0 0 12px",
              color: colors.navy,
              fontSize: 18,
              fontWeight: 800,
            }}
          >
            About Care giver
          </h2>

          <p
            style={{
              margin: 0,
              color: "#475467",
              lineHeight: 1.8,
              fontSize: 14,
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
            }}
          >
            {info.bio || "No bio available."}
          </p>

          <div
            style={{
              borderTop: `1px solid ${colors.border}`,
              paddingTop: 18,
              marginTop: 20,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                color: colors.navy,
                fontWeight: 800,
                fontSize: 14,
              }}
            >
              <FaIdCard /> Identity Information
            </div>

            {/* <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
                marginTop: 12,
              }}
            >
              <FaInfoCircle color={colors.muted} />

              <span style={{ color: colors.muted, fontSize: 13 }}>
                SSN
              </span>

              <button
                type="button"
                onMouseEnter={handleSsnReveal}
                onMouseLeave={() => setShowSsn(false)}
                onFocus={handleSsnReveal}
                onBlur={() => setShowSsn(false)}
                style={{
                  border: `1px solid ${colors.border}`,
                  borderRadius: 9,
                  background: colors.pale,
                  color: colors.navy,
                  padding: "7px 10px",
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {showSsn
                  ? loadingSsn
                    ? "Loading..."
                    : ssnValue || "Unavailable"
                  : "Hover to reveal"}
              </button>
            </div> */}

            <div
  style={{
    display: "flex",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
    marginTop: 12,
  }}
>
  <FaInfoCircle color={colors.muted} />

  <span style={{ color: colors.muted, fontSize: 13 }}>
    SSN
  </span>

  {identity?.ssn || identity?.ssnLast4 ? (
    <>
      <button
        type="button"
        onMouseEnter={handleSsnReveal}
        onMouseLeave={() => setShowSsn(false)}
        onFocus={handleSsnReveal}
        onBlur={() => setShowSsn(false)}
        style={{
          border: `1px solid ${colors.border}`,
          borderRadius: 9,
          background: colors.pale,
          color: colors.navy,
          padding: "7px 10px",
          cursor: "pointer",
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        {showSsn
          ? loadingSsn
            ? "Loading..."
            : ssnValue || "Unavailable"
          : "Hover to reveal"}
      </button>

      <button
        type="button"
        title="Permanently delete SSN"
        onClick={() => setShowDeleteSsnModal(true)}
        style={{
          width: 34,
          height: 34,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          border: "1px solid #F2CACA",
          borderRadius: 9,
          background: "#FFF1F1",
          color: "#C62828",
          cursor: "pointer",
        }}
      >
        <Trash2 size={16} />
      </button>
    </>
  ) : (
    <span
      style={{
        color: "#B42318",
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      SSN Deleted / Not Available
    </span>
  )}
</div>

            <p
              style={{
                margin: "8px 0 0",
                color: "#98A2B3",
                fontSize: 11,
              }}
            >
              Only the masked SSN value is displayed.
            </p>
          </div>
        </section>
      </div>

      <div style={{ display: "grid", gap: 22 }}>


        <Section
          title="Provider Profile & Work Details"
          description="Professional profile and care giver work preferences."
          icon={<FaBriefcase />}
        >
          <FieldGrid>
            <Field label="Gender" value={info.gender} />
            <Field label="Professional Title" value={info.professionalTitle} />

            <Field
              label="Accepting Requests"
              value={display(info.acceptingRequests)}
            />
            <Field
              label="Availability Timezone"
              value={info.availabilityTimezone}
            />
            <Field
              label="Declared No Professional Licenses"
              value={display(info.declaredNoProfessionalLicenses)}
            />




            <Field
              label="Specializations"
              value={
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
                    gap: "20px 16px",
                    width: "100%",
                    alignItems: "start",
                  }}
                >
                  {(() => {
                    const specializationList: string[] = Array.isArray(
                      info.specializations
                    )
                      ? info.specializations.map(String)
                      : (info.specializations || "").split(
                        /(?=[A-Za-z &]+:)/
                      );

                    const groups = specializationList
                      .map((item: string) => item.trim())
                      .filter(Boolean)
                      .reduce<Record<string, string[]>>(
                        (acc, item) => {
                          const separatorIndex = item.indexOf(":");

                          const category =
                            separatorIndex !== -1
                              ? item.slice(0, separatorIndex).trim()
                              : "Other";

                          const service =
                            separatorIndex !== -1
                              ? item.slice(separatorIndex + 1).trim()
                              : item;

                          if (!acc[category]) {
                            acc[category] = [];
                          }

                          acc[category].push(service);
                          return acc;
                        },
                        {}
                      );

                    return Object.entries(groups).map(
                      ([category, services]: [string, string[]]) => (
                        <div
                          key={category}
                          style={{
                            minWidth: 0,
                            overflowWrap: "anywhere",
                          }}
                        >
                          <div
                            style={{
                              fontWeight: 700,
                              color: "#14344A",
                              marginBottom: "8px",
                              fontSize: "14px",
                            }}
                          >
                            {category}
                          </div>

                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "7px",
                              paddingLeft: "10px",
                              color: "#475569",
                              fontSize: "13px",
                            }}
                          >
                            {services.map(
                              (service: string, index: number) => (
                                <div key={`${category}-${index}`}>
                                  • {service}
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )
                    );
                  })()}
                </div>
              }
              wide
            />



          </FieldGrid>
        </Section>

        <Section
          title="Identity & Verification"
          description="Identity details and onboarding/verification status. SSN is handled separately above."
          icon={<FaIdCard />}
        >
          <FieldGrid>
            <Field
              label="Legal Full Name"
              value={[
                identity.firstName,
                identity.noLegalMiddleName ? "" : identity.middleName,
                identity.lastName,
              ]
                .filter(Boolean)
                .join(" ")}
            />
            <Field
              label="Date of Birth"
              value={formatDate(identity.dateOfBirth)}
            />
            <Field
              label="Identity Confirmed At"
              value={formatDate(identity.confirmedAt, true)}
            />
            <Field
              label="Identity Confirmed"
              value={display(info.identityConfirmed)}
            />
            <Field label="Verified" value={display(info.isVerified)} />
            <Field
              label="Verification Status"
              value={info.verificationStatus}
            />
            <Field
              label="Verification Submitted At"
              value={formatDate(info.verificationSubmittedAt, true)}
            />
            <Field label="Rejection Reason" value={info.rejectionReason} />
            <Field label="Onboarding Step" value={info.onboardingStep} />
            <Field
              label="Activation Complete"
              value={display(info.activationComplete)}
            />
            <Field
              label="Profile Fully Complete"
              value={display(info.profileFullyComplete)}
            />
            <Field
              label="Activation Banner Dismissed At"
              value={formatDate(info.activationBannerDismissedAt, true)}
            />
          </FieldGrid>
        </Section>

        <Section
          title="Work Area & Location"
          description="Care giver service area and configured location coordinates."
          icon={<FaMapMarkerAlt />}
        >
          <FieldGrid>
            <Field label="Work Area Address" value={workArea.address} wide />
            <Field label="Work Area ZIP Code" value={workArea.zipCode} />
            <Field
              label="Service Radius"
              value={
                workArea.radius !== undefined
                  ? `${workArea.radius} miles`
                  : undefined
              }
            />
            <Field label="Center Latitude" value={center.latitude} />
            <Field label="Center Longitude" value={center.longitude} />
            <Field
              label="Location Tracking Enabled"
              value={display(info.locationTrackingEnabled)}
            />
          </FieldGrid>
        </Section>

        <Section
          title="Direct Deposit"
          description="Bank profile metadata. Full account and routing numbers are intentionally not displayed."
          icon={<FaCreditCard />}
        >
          <FieldGrid>
            <Field
              label="Direct Deposit Verified"
              value={display(directDeposit.verified)}
            />
            <Field label="Account Type" value={decryptedDirectDeposit.accountType} />
            <Field label="Bank Name" value={decryptedDirectDeposit.bankName} />

            <Field
              label="Account Holder First Name"
              value={decryptedDirectDeposit.accountHolderFirstName}
            />
            <Field
              label="Account Holder Last Name"
              value={decryptedDirectDeposit.accountHolderLastName}
            />
            <Field
              label="Bank Address"
              value={decryptedDirectDeposit.bankAddress}
              wide
            />
            <Field label="Account Number" value={decryptedDirectDeposit.accountNumber} />
            <Field label="Routing Number" value={decryptedDirectDeposit.routingNumber} />
            <Field
              label="Direct Deposit Updated At"
              value={formatDate(directDeposit.updatedAt, true)}
            />
          </FieldGrid>
        </Section>

        <Section
          title="Payout & Payment Settings"
          description="Payout status and payment method metadata. Secret financial identifiers are not shown."
          icon={<FaCreditCard />}
        >
          <FieldGrid>
            <Field
              label="Stripe Connect Status"
              value={info.stripeConnectStatus}
            />
            <Field
              label="Stripe Withdrawn Total"
              value={info.stripeWithdrawnTotal}
            />
            <Field
              label="PayPal Withdrawn Total"
              value={info.paypalWithdrawnTotal}
            />
            <Field
              label="Venmo Withdrawn Total"
              value={info.venmoWithdrawnTotal}
            />
            <Field label="PayPal Email" value={info.paypalEmail} />
            <Field label="Venmo Handle" value={info.venmoHandle} />
          </FieldGrid>

          <div style={{ marginTop: 22 }}>
            <h3 style={smallTitle}>
              Payment Methods (
              {Array.isArray(info.paymentMethods)
                ? info.paymentMethods.length
                : 0}
              )
            </h3>

            {Array.isArray(info.paymentMethods) &&
              info.paymentMethods.length ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: 14,
                }}
              >
                {info.paymentMethods.map((method: any, index: number) => (
                  <div
                    key={method?._id || index}
                    style={listBox}
                  >
                    <h4
                      style={{
                        margin: "0 0 12px",
                        color: colors.navy,
                        fontSize: 14,
                        fontWeight: 800,
                      }}
                    >
                      Payment Method {index + 1}
                    </h4>

                    <FieldGrid>
                      <Field label="Type" value={method?.type} />
                      <Field
                        label="Default Method"
                        value={display(method?.isDefault)}
                      />
                      <Field
                        label="Contact"
                        value={method?.details?.contact}
                        wide
                      />
                      <Field
                        label="Added At"
                        value={formatDate(method?.addedAt, true)}
                        wide
                      />
                    </FieldGrid>
                  </div>
                ))}
              </div>
            ) : (
              <div style={valueStyle}>No payment methods available.</div>
            )}
          </div>
        </Section>


        <Section
  title="Licenses"
  description="Manage caregiver professional licenses and their supporting documents."
  icon={<FaCertificate />}
>
  {/* Header actions */}
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 12,
      marginBottom: 20,
    }}
  >
    <div style={{ color: colors.muted, fontSize: 13 }}>
      Total Licenses: <strong>{licenseRecords.length}</strong>
    </div>

    <button
      type="button"
      onClick={openAddLicenseModal}
      style={{
        border: "none",
        borderRadius: 10,
        padding: "11px 18px",
        background: "linear-gradient(135deg, #14344A, #1E5276)",
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: 700,
        cursor: "pointer",
      }}
    >
      + Add License
    </button>
  </div>

  {licenseLoading ? (
    <div style={{ padding: 25, textAlign: "center", color: colors.muted }}>
      Loading caregiver licenses...
    </div>
  ) : licenseRecords.length ? (
    <div style={{ display: "grid", gap: 16 }}>
      {licenseRecords.map((license: any, index: number) => (
        <div key={license?._id || index} style={listBox}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 16,
            }}
          >
            <h3 style={{ ...smallTitle, margin: 0 }}>
              License {index + 1}
            </h3>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => openEditLicenseModal(license)}
                style={{
                  border: "1px solid #D5E2ED",
                  borderRadius: 8,
                  padding: "8px 13px",
                  background: "#FFFFFF",
                  color: colors.navy,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Edit
              </button>

              <button
                type="button"
                onClick={() => {
                  if (license?._id) {
                    void handleDeleteLicense(license._id);
                  }
                }}
                disabled={!license?._id}
                style={{
                  border: "1px solid #F3CCCC",
                  borderRadius: 8,
                  padding: "8px 13px",
                  background: "#FFF5F5",
                  color: "#B42318",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Delete
              </button>
            </div>
          </div>

          <FieldGrid>
            <Field label="License Type" value={license?.type} />
            <Field label="License Number" value={license?.number} />
            <Field label="State" value={license?.state} />
            <Field label="Issue Date" value={formatDate(license?.issueDate)} />
            <Field label="Expiry Date" value={formatDate(license?.expiryDate)} />
            <Field label="License Status" value={license?.status} />

            <div style={{ gridColumn: "1 / -1", minWidth: 0 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  marginBottom: 10,
                }}
              >
                <div style={labelStyle}>License Document</div>

                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    padding: "10px 15px",
                    borderRadius: 10,
                    background: uploadingLicenseId === license?._id
                      ? "#98A2B3"
                      : "linear-gradient(135deg, #14344A, #1E5276)",
                    color: "#FFFFFF",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor:
                      !license?._id || !!uploadingLicenseId
                        ? "not-allowed"
                        : "pointer",
                    opacity:
                      !license?._id || !!uploadingLicenseId ? 0.65 : 1,
                  }}
                >
                  {uploadingLicenseId === license?._id
                    ? "Uploading..."
                    : license?.photoUrl
                      ? "Replace Document"
                      : "Upload Document"}

                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    disabled={!license?._id || !!uploadingLicenseId}
                    style={{ display: "none" }}
                    onChange={(event) => {
                      const file = event.target.files?.[0];

                      if (file && license?._id) {
                        void handleLicenseDocumentUpload(
                          license._id,
                          file
                        );
                      }

                      event.target.value = "";
                    }}
                  />
                </label>
              </div>

              <DocumentPreview
                path={license?.photoUrl}
                label={`License ${index + 1} document`}
              />
            </div>
          </FieldGrid>
        </div>
      ))}
    </div>
  ) : (
    <div
      style={{
        padding: 25,
        borderRadius: 12,
        border: `1px dashed ${colors.border}`,
        textAlign: "center",
        color: colors.muted,
        fontSize: 13,
      }}
    >
      No licenses available. Click Add License to create one.
    </div>
  )}
</Section>

        <Section
          title="Certifications, Photos & Documents"
          description="Uploaded certification, profile photo and verification document records."
          icon={<FaCertificate />}
        >
          <h3 style={smallTitle}>
            Certifications (
            {Array.isArray(info.certifications)
              ? info.certifications.length
              : 0}
            )
          </h3>

          {Array.isArray(info.certifications) && info.certifications.length ? (
            <div
              style={{
                display: "grid",
                gap: 12,
                marginBottom: 22,
              }}
            >
              {info.certifications.map((cert: any, index: number) => (
                <div key={cert?._id || index} style={listBox}>
                  <h4 style={smallTitle}>Certification {index + 1}</h4>

                  <FieldGrid>
                    <Field label="Name" value={cert?.name} />
                    <Field label="Type" value={cert?.type} />
                    <Field label="Issuer" value={cert?.issuer} />
                    <Field label="Number" value={cert?.number} />
                    <Field
                      label="Issue Date"
                      value={formatDate(cert?.issueDate)}
                    />
                    <Field
                      label="Expiry Date"
                      value={formatDate(cert?.expiryDate)}
                    />
                    <Field label="Status" value={cert?.status} />

                    <div style={{ gridColumn: "1 / -1", minWidth: 0 }}>
                      <div style={labelStyle}>Certification Document</div>
                      <DocumentPreview
                        path={cert?.photoUrl || cert?.documentUrl}
                        label={`Certification ${index + 1} document`}
                      />
                    </div>
                  </FieldGrid>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ ...valueStyle, marginBottom: 22 }}>
              No certifications available.
            </p>
          )}

          <h3 style={smallTitle}>
            Provider Photos (
            {Array.isArray(info.photos) ? info.photos.length : 0})
          </h3>

          {Array.isArray(info.photos) && info.photos.length ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 12,
                marginBottom: 22,
              }}
            >
              {info.photos.map((photo: any, index: number) => {
                const photoPath =
                  typeof photo === "string"
                    ? photo
                    : photo?.url || photo?.photoUrl;

                return (
                  <div key={photo?._id || index} style={listBox}>
                    <h4 style={smallTitle}>Photo {index + 1}</h4>

                    <FieldGrid>
                      <div style={{ gridColumn: "1 / -1", minWidth: 0 }}>
                        <div style={labelStyle}>Photo</div>
                        <DocumentPreview
                          path={photoPath}
                          label={`Provider photo ${index + 1}`}
                        />
                      </div>

                      {typeof photo !== "string" && (
                        <>
                          <Field label="Caption" value={photo?.caption} />
                          <Field
                            label="Uploaded At"
                            value={formatDate(photo?.uploadedAt, true)}
                          />
                        </>
                      )}
                    </FieldGrid>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ ...valueStyle, marginBottom: 22 }}>
              No provider photos available.
            </p>
          )}

          <h3 style={smallTitle}>
            Verification Documents (
            {Array.isArray(info.verificationDocuments)
              ? info.verificationDocuments.length
              : 0}
            )
          </h3>

          {Array.isArray(info.verificationDocuments) &&
            info.verificationDocuments.length ? (
            <div style={{ display: "grid", gap: 12 }}>
              {info.verificationDocuments.map((doc: any, index: number) => (
                <div key={doc?._id || index} style={listBox}>
                  <h4 style={smallTitle}>
                    Verification Document {index + 1}
                  </h4>

                  <FieldGrid>
                    <Field
                      label="Document Type"
                      value={doc?.type || doc?.documentType}
                    />
                    <Field label="Document Status" value={doc?.status} />

                    <div style={{ gridColumn: "1 / -1", minWidth: 0 }}>
                      <div style={labelStyle}>Verification Document</div>
                      <DocumentPreview
                        path={
                          doc?.url ||
                          doc?.documentUrl ||
                          doc?.photoUrl
                        }
                        label={`Verification document ${index + 1}`}
                      />
                    </div>

                    <Field
                      label="Uploaded At"
                      value={formatDate(doc?.uploadedAt, true)}
                    />
                    <Field
                      label="Verified At"
                      value={formatDate(doc?.verifiedAt, true)}
                    />
                  </FieldGrid>
                </div>
              ))}
            </div>
          ) : (
            <div style={valueStyle}>
              No verification documents available.
            </div>
          )}
        </Section>

        <Section
          title="Notification Settings"
          description="Notification toggles and user preferences."
          icon={<FaBell />}
        >
          <FieldGrid>
            <Field
              label="Push Notifications Enabled"
              value={display(notificationSettings.pushEnabled)}
            />
            <Field
              label="Schedule Reminders"
              value={display(alertTypes.scheduleReminders)}
            />
            <Field
              label="License Expiry Alerts"
              value={display(alertTypes.licenseExpiry)}
            />
            <Field
              label="Message Alerts"
              value={display(alertTypes.messages)}
            />
            <Field
              label="App Updates"
              value={display(alertTypes.appUpdates)}
            />
            <Field
              label="Sound Preference"
              value={notificationPreferences.sound}
            />
            <Field
              label="Vibration Enabled"
              value={display(notificationPreferences.vibration)}
            />
          </FieldGrid>
        </Section>

        <Section
          title="Availability"
          description="Availability date slots supplied by the provider record."
        >
          {Array.isArray(info.availabilityDateSlots) &&
            info.availabilityDateSlots.length ? (
            <div style={{ display: "grid", gap: 12 }}>
              {info.availabilityDateSlots.map(
                (slot: any, index: number) => (
                  <div key={slot?._id || index} style={listBox}>
                    <h3 style={smallTitle}>
                      Availability Slot {index + 1}
                    </h3>

                    <FieldGrid>
                      <Field label="Date" value={formatDate(slot?.date)} />
                      <Field label="Start Time" value={slot?.startTime} />
                      <Field label="End Time" value={slot?.endTime} />
                      <Field
                        label="Available"
                        value={display(slot?.available)}
                      />
                      <Field
                        label="Timezone"
                        value={
                          slot?.timezone || info.availabilityTimezone
                        }
                      />
                    </FieldGrid>
                  </div>
                )
              )}
            </div>
          ) : (
            <div style={valueStyle}>
              No availability date slots available.
            </div>
          )}
        </Section>
      </div>

      <div
        style={{
          marginTop: 20,
          color: "#98A2B3",
          fontSize: 11,
          lineHeight: 1.6,
        }}
      >
        Passwords, device tokens, full bank account numbers and routing
        numbers are intentionally not displayed.
      </div>

      {/* model */}


      {showProfileModal && (
  <div
    onClick={() => !profileSaving && setShowProfileModal(false)}
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 10001,
      background: "rgba(15, 23, 42, 0.58)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
    }}
  >
    <div
      onClick={(event) => event.stopPropagation()}
      style={{
        width: "100%",
        maxWidth: 750,
        maxHeight: "90vh",
        overflowY: "auto",
        background: "#FFFFFF",
        borderRadius: 20,
        padding: 25,
        boxShadow: "0 24px 70px rgba(0,0,0,0.25)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 22,
        }}
      >
        <h2 style={{ margin: 0, color: colors.navy, fontSize: 20 }}>
          Edit Caregiver Profile
        </h2>

        <button
          type="button"
          disabled={profileSaving}
          onClick={() => setShowProfileModal(false)}
          style={{
            border: "none",
            background: "#F1F5F9",
            borderRadius: 9,
            width: 36,
            height: 36,
            cursor: "pointer",
          }}
        >
          <FaTimes />
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
        }}
      >
        {(
          [
            ["firstName", "First Name"],
            ["middleName", "Middle Name"],
            ["lastName", "Last Name"],
            ["email", "Email"],
            ["phone", "Phone"],
            ["professionalTitle", "Professional Title"],
            ["experience", "Experience (Years)"],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <label style={labelStyle}>{label}</label>
            <input
              type={key === "experience" ? "number" : "text"}
              value={profileForm[key]}
              onChange={(event) =>
                setProfileForm((previous) => ({
                  ...previous,
                  [key]: event.target.value,
                }))
              }
              style={licenseInputStyle}
            />
          </div>
        ))}

        <div>
          <label style={labelStyle}>Gender</label>
          <select
            value={profileForm.gender}
            onChange={(event) =>
              setProfileForm((previous) => ({
                ...previous,
                gender: event.target.value,
              }))
            }
            style={licenseInputStyle}
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div>
          <label style={labelStyle}>Date of Birth</label>
          <input
            type="date"
            value={profileForm.dateOfBirth}
            onChange={(event) =>
              setProfileForm((previous) => ({
                ...previous,
                dateOfBirth: event.target.value,
              }))
            }
            style={licenseInputStyle}
          />
        </div>

        {(
          [
            ["workAreaAddress", "Work Area Address"],
            ["zipCode", "ZIP Code"],
            ["radius", "Service Radius (Miles)"],
            ["latitude", "Center Latitude"],
            ["longitude", "Center Longitude"],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <label style={labelStyle}>{label}</label>
            <input
              type={["radius", "latitude", "longitude"].includes(key) ? "number" : "text"}
              value={profileForm[key]}
              onChange={(event) =>
                setProfileForm((previous) => ({
                  ...previous,
                  [key]: event.target.value,
                }))
              }
              style={licenseInputStyle}
            />
          </div>
        ))}

        <div style={{ gridColumn: "1 / -1" }}>
          <label style={labelStyle}>Bio</label>
          <textarea
            rows={4}
            value={profileForm.bio}
            onChange={(event) =>
              setProfileForm((previous) => ({
                ...previous,
                bio: event.target.value,
              }))
            }
            style={{
              ...licenseInputStyle,
              resize: "vertical",
            }}
          />
        </div>

        <div style={{ gridColumn: "1 / -1" }}>
          <label style={labelStyle}>Caring Message</label>
          <textarea
            rows={3}
            value={profileForm.caringMessage}
            onChange={(event) =>
              setProfileForm((previous) => ({
                ...previous,
                caringMessage: event.target.value,
              }))
            }
            style={{
              ...licenseInputStyle,
              resize: "vertical",
            }}
          />
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 24,
        }}
      >
        <button
          type="button"
          disabled={profileSaving}
          onClick={() => setShowProfileModal(false)}
          style={{
            border: `1px solid ${colors.border}`,
            borderRadius: 9,
            padding: "11px 17px",
            background: "#FFFFFF",
            color: colors.navy,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={profileSaving}
          onClick={() => void handleSaveProfile()}
          style={{
            border: "none",
            borderRadius: 9,
            padding: "11px 20px",
            background: "linear-gradient(135deg, #14344A, #1E5276)",
            color: "#FFFFFF",
            fontWeight: 700,
            cursor: profileSaving ? "not-allowed" : "pointer",
            opacity: profileSaving ? 0.7 : 1,
          }}
        >
          {profileSaving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  </div>
)}


      {showLicenseModal && (
  <div
    onClick={() => !licenseSaving && setShowLicenseModal(false)}
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 10000,
      background: "rgba(15, 23, 42, 0.58)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
    }}
  >
    <div
      onClick={(event) => event.stopPropagation()}
      style={{
        width: "100%",
        maxWidth: 550,
        maxHeight: "90vh",
        overflowY: "auto",
        background: "#FFFFFF",
        borderRadius: 20,
        padding: 25,
        boxShadow: "0 24px 70px rgba(0,0,0,0.25)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 22,
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: 20,
            fontWeight: 800,
            color: colors.navy,
          }}
        >
          {editingLicenseId ? "Edit License" : "Add New License"}
        </h2>

        <button
          type="button"
          disabled={licenseSaving}
          onClick={() => setShowLicenseModal(false)}
          style={{
            border: "none",
            background: "#F1F5F9",
            borderRadius: 9,
            width: 36,
            height: 36,
            cursor: "pointer",
          }}
        >
          <FaTimes />
        </button>
      </div>

      <div style={{ display: "grid", gap: 16 }}>
        {/* License Type */}
        <div>
          <label style={labelStyle}>License Type *</label>

          <select
            value={licenseForm.type}
            onChange={(event) =>
              setLicenseForm((prev) => ({
                ...prev,
                type: event.target.value,
              }))
            }
            style={licenseInputStyle}
          >
            <option value="">Select License Type</option>

            {licenseTypes.map((item: any) => (
              <option
                key={item._id}
                value={item.name}
              >
                {item.name}
              </option>
            ))}
          </select>
        </div>

        {/* License Number */}
        <div>
          <label style={labelStyle}>License Number *</label>

          <input
            type="text"
            value={licenseForm.number}
            onChange={(event) =>
              setLicenseForm((prev) => ({
                ...prev,
                number: event.target.value,
              }))
            }
            placeholder="Enter license number"
            style={licenseInputStyle}
          />
        </div>

        {/* State */}
        <div>
          <label style={labelStyle}>State *</label>

          <input
            type="text"
            value={licenseForm.state}
            onChange={(event) =>
              setLicenseForm((prev) => ({
                ...prev,
                state: event.target.value,
              }))
            }
            placeholder="Enter state"
            style={licenseInputStyle}
          />
        </div>

         {/* issudate Date */}
        <div>
          <label style={labelStyle}>Issue Date</label>

          <input
            type="date"
            value={licenseForm.issueDate}
            onChange={(event) =>
              setLicenseForm((prev) => ({
                ...prev,
                issueDate: event.target.value,
              }))
            }
            style={licenseInputStyle}
          />
        </div>

        {/* Expiry Date */}
        <div>
          <label style={labelStyle}>Expiry Date</label>

          <input
            type="date"
            value={licenseForm.expiryDate}
            onChange={(event) =>
              setLicenseForm((prev) => ({
                ...prev,
                expiryDate: event.target.value,
              }))
            }
            style={licenseInputStyle}
          />
        </div>

        {/* Document */}
        <div>
          <label style={labelStyle}>
            License Document {editingLicenseId ? "(Optional)" : "(Optional)"}
          </label>

          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            onChange={(event) =>
              setLicenseFile(event.target.files?.[0] || null)
            }
            style={{
              ...licenseInputStyle,
              padding: 10,
            }}
          />

          {licenseFile && (
            <p
              style={{
                fontSize: 12,
                color: "#16804A",
                margin: "7px 0 0",
              }}
            >
              Selected: {licenseFile.name}
            </p>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
            marginTop: 10,
          }}
        >
          <button
            type="button"
            disabled={licenseSaving}
            onClick={() => setShowLicenseModal(false)}
            style={{
              border: `1px solid ${colors.border}`,
              borderRadius: 9,
              padding: "11px 17px",
              background: "#FFFFFF",
              color: colors.navy,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={licenseSaving}
            onClick={() => void handleSaveLicense()}
            style={{
              border: "none",
              borderRadius: 9,
              padding: "11px 20px",
              background: "linear-gradient(135deg, #14344A, #1E5276)",
              color: "#FFFFFF",
              fontWeight: 700,
              cursor: licenseSaving ? "not-allowed" : "pointer",
              opacity: licenseSaving ? 0.7 : 1,
            }}
          >
            {licenseSaving
              ? "Saving..."
              : editingLicenseId
                ? "Update License"
                : "Save License"}
          </button>
        </div>
      </div>
    </div>
  </div>
)}

      {showReviews && (
        <div
          onClick={closeProviderReviews}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(15, 23, 42, 0.58)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="provider-reviews-title"
            onClick={(event) => event.stopPropagation()}
            style={{
              background: "#FFFFFF",
              borderRadius: 20,
              width: "100%",
              maxWidth: 760,
              maxHeight: "85vh",
              overflow: "hidden",
              boxShadow: "0 24px 70px rgba(0,0,0,0.25)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                padding: "20px 24px",
                borderBottom: `1px solid ${colors.border}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div>
                <h2
                  id="provider-reviews-title"
                  style={{
                    margin: 0,
                    fontSize: 20,
                    fontWeight: 800,
                    color: colors.navy,
                  }}
                >
                  Care giver Reviews
                </h2>

                <p
                  style={{
                    margin: "6px 0 0",
                    fontSize: 13,
                    color: colors.muted,
                  }}
                >
                  {reviewSummary?.totalReviews ??
                    info.totalReviews ??
                    0}{" "}
                  total reviews
                  {reviewSummary?.averageRating != null
                    ? ` · Average ${reviewSummary.averageRating}/5`
                    : ""}
                </p>
              </div>

              <button
                type="button"
                onClick={closeProviderReviews}
                aria-label="Close reviews"
                style={{
                  border: "none",
                  background: "#F1F5F9",
                  borderRadius: 10,
                  width: 38,
                  height: 38,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: colors.navy,
                  flexShrink: 0,
                }}
              >
                <FaTimes />
              </button>
            </div>

            <div
              style={{
                padding: 24,
                overflowY: "auto",
                display: "grid",
                gap: 16,
              }}
            >
              {reviewsLoading ? (
                <div
                  style={{
                    padding: 35,
                    textAlign: "center",
                    color: colors.muted,
                  }}
                >
                  Loading reviews...
                </div>
              ) : reviewsError ? (
                <div
                  style={{
                    padding: 20,
                    textAlign: "center",
                    color: "#B42318",
                  }}
                >
                  <p>{reviewsError}</p>

                  <button
                    type="button"
                    onClick={() => void fetchProviderReviews(reviewPage)}
                    style={{
                      border: "none",
                      background: colors.navy,
                      color: "#FFFFFF",
                      padding: "9px 16px",
                      borderRadius: 9,
                      cursor: "pointer",
                    }}
                  >
                    Retry
                  </button>
                </div>
              ) : reviews.length === 0 ? (
                <div
                  style={{
                    padding: 35,
                    textAlign: "center",
                    color: colors.muted,
                  }}
                >
                  <FaStar
                    size={28}
                    color="#CBD5E1"
                    style={{ marginBottom: 12 }}
                  />
                  <div style={{ fontWeight: 700, color: colors.navy }}>
                    No reviews available
                  </div>
                  <div style={{ fontSize: 13, marginTop: 6 }}>
                    This care giver has no visible reviews yet.
                  </div>
                </div>
              ) : (
                reviews.map((review: any) => (
                  <div
                    key={review._id}
                    style={{
                      border: `1px solid ${colors.border}`,
                      borderRadius: 15,
                      padding: 18,
                      background: "#FFFFFF",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 12,
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 15,
                            fontWeight: 800,
                            color: colors.navy,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {review.reviewer?.name || "Unknown reviewer"}
                        </div>

                        <div
                          style={{
                            color: colors.muted,
                            fontSize: 12,
                            marginTop: 4,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {review.reviewer?.email || "No email available"}
                        </div>
                      </div>

                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div
                          style={{
                            display: "flex",
                            gap: 3,
                            alignItems: "center",
                            justifyContent: "flex-end",
                          }}
                        >
                          {[1, 2, 3, 4, 5].map((star) => (
                            <FaStar
                              key={star}
                              size={14}
                              color={
                                star <= (Number(review.rating) || 0)
                                  ? "#F4B400"
                                  : "#D0D5DD"
                              }
                            />
                          ))}
                        </div>

                        <div
                          style={{
                            fontSize: 12,
                            color: colors.muted,
                            marginTop: 5,
                          }}
                        >
                          {formatDate(review.createdAt)}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: 14,
                        color: "#344054",
                        fontSize: 14,
                        lineHeight: 1.7,
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {review.comment?.trim() ||
                        "No written comment provided."}
                    </div>

                    {review.booking && (
                      <div
                        style={{
                          marginTop: 12,
                          paddingTop: 12,
                          borderTop: `1px solid ${colors.border}`,
                          fontSize: 12,
                          color: colors.muted,
                          display: "flex",
                          gap: 14,
                          flexWrap: "wrap",
                        }}
                      >
                        <span>
                          Booking:{" "}
                          {String(review.booking._id).slice(-8)}
                        </span>

                        {review.booking.status && (
                          <span>
                            Status: {review.booking.status}
                          </span>
                        )}

                        {review.booking.startDate && (
                          <span>
                            Start: {formatDate(review.booking.startDate)}
                          </span>
                        )}

                        {review.booking.endDate && (
                          <span>
                            End: {formatDate(review.booking.endDate)}
                          </span>
                        )}
                      </div>
                    )}

                    {review.response?.comment && (
                      <div
                        style={{
                          marginTop: 14,
                          padding: 12,
                          borderRadius: 10,
                          background: "#F8FAFC",
                          borderLeft: "3px solid #163A5F",
                        }}
                      >
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            color: colors.navy,
                            marginBottom: 5,
                          }}
                        >
                          Care giver Response
                        </div>

                        <div
                          style={{
                            fontSize: 13,
                            color: "#475467",
                            lineHeight: 1.6,
                          }}
                        >
                          {review.response.comment}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {!reviewsLoading &&
              !reviewsError &&
              reviewTotalPages > 1 && (
                <div
                  style={{
                    padding: "15px 24px",
                    borderTop: `1px solid ${colors.border}`,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <button
                    type="button"
                    disabled={reviewPage <= 1}
                    onClick={() => void fetchProviderReviews(reviewPage - 1)}
                    style={{
                      padding: "9px 14px",
                      borderRadius: 9,
                      border: `1px solid ${colors.border}`,
                      background: reviewPage <= 1 ? "#F2F4F7" : "#FFFFFF",
                      color: colors.navy,
                      cursor: reviewPage <= 1 ? "not-allowed" : "pointer",
                      opacity: reviewPage <= 1 ? 0.6 : 1,
                    }}
                  >
                    Previous
                  </button>

                  <span
                    style={{
                      fontSize: 13,
                      color: colors.muted,
                    }}
                  >
                    Page {reviewPage} of {reviewTotalPages}
                  </span>

                  <button
                    type="button"
                    disabled={reviewPage >= reviewTotalPages}
                    onClick={() => void fetchProviderReviews(reviewPage + 1)}
                    style={{
                      padding: "9px 14px",
                      borderRadius: 9,
                      border: `1px solid ${colors.border}`,
                      background:
                        reviewPage >= reviewTotalPages
                          ? "#F2F4F7"
                          : colors.navy,
                      color:
                        reviewPage >= reviewTotalPages
                          ? colors.navy
                          : "#FFFFFF",
                      cursor:
                        reviewPage >= reviewTotalPages
                          ? "not-allowed"
                          : "pointer",
                      opacity: reviewPage >= reviewTotalPages ? 0.6 : 1,
                    }}
                  >
                    Next
                  </button>
                </div>
              )}
          </div>
        </div>
      )}

     <CaregiverServiceModal
  isOpen={showCategoryActivation}
  onClose={() => setShowCategoryActivation(false)}
  caregiverId={provider._id}
  caregiverName={fullName}
  caregiverEmail={provider.email}
  publicCaregiverId={provider.providerInfo?.publicProviderId}
/>

{showDeleteSsnModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(15, 23, 42, 0.60)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 430,
        background: "#FFFFFF",
        borderRadius: 18,
        padding: 26,
        boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          background: "#FFF1F1",
          color: "#C62828",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 16,
        }}
      >
        <Trash2 size={23} />
      </div>

      <h3
        style={{
          margin: "0 0 10px",
          color: "#14344A",
          fontSize: 19,
          fontWeight: 800,
        }}
      >
        Permanently Delete SSN?
      </h3>

      <p
        style={{
          color: "#667085",
          fontSize: 13,
          lineHeight: 1.7,
          margin: "0 0 22px",
        }}
      >
        Are you sure you want to permanently delete this caregiver's
        SSN from the database? This action cannot be undone.
      </p>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          disabled={deletingSsn}
          onClick={() => setShowDeleteSsnModal(false)}
          style={{
            padding: "11px 18px",
            border: "1px solid #D0D5DD",
            borderRadius: 9,
            background: "#FFFFFF",
            color: "#344054",
            fontWeight: 700,
            cursor: deletingSsn ? "not-allowed" : "pointer",
          }}
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={deletingSsn}
          onClick={handleDeleteSsn}
          style={{
            padding: "11px 18px",
            border: "none",
            borderRadius: 9,
            background: "#C62828",
            color: "#FFFFFF",
            fontWeight: 700,
            cursor: deletingSsn ? "not-allowed" : "pointer",
            opacity: deletingSsn ? 0.65 : 1,
          }}
        >
          {deletingSsn ? "Deleting..." : "Yes, Delete SSN"}
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
};

export default ProviderDetails;
