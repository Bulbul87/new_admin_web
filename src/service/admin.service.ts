


import { api } from "../service/api";

// ==============================
// TYPES
// ==============================

export interface License {
  _id?: string;
  type?: string;
  number?: string;
  state?: string;
  issueDate?: string; 
  expiryDate?: string;
  status?: string;
  photoUrl?: string;
  verifiedAt?: string | null;
  [key: string]: any;
}

export interface LicenseType {
  _id: string;
  name: string;
  code: string;
  description?: string;
  status?: boolean;
}

export interface CaregiverLicensesResponse {
  success: boolean;
  data: {
    caregiver: {
      _id: string;
      firstName?: string;
      lastName?: string;
      email?: string;
      publicProviderId?: string;
    };
    licenses: License[];
    declaredNoProfessionalLicenses?: boolean;
    licensedStates?: string[];
  };
}

export interface LicenseProofUploadResponse {
  success: boolean;
  message: string;
  data: {
    url: string;
  };
}

export interface AdminProfilePhotoUploadResponse {
  success: boolean;
  message: string;
  data: {
    userId: string;
    role: "user" | "provider";
    profileImage: string;
  };
}

export interface User {
  _id: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  email: string;
  phone: string;
  role?: string;
  profileImage?: string;
  dateOfBirth?: string;
  address?: Record<string, any>;
  location?: Record<string, any>;
  liveLocation?: Record<string, any>;
  requestorInfo?: Record<string, any>;

  providerInfo?: {
    identityData?: {
      ssn?: string;
      ssnLast4?: string;
      [key: string]: any;
    };

    licenses?: License[];

    [key: string]: any;
  };

  [key: string]: any;
}

// ==============================
// ADMIN PROFILE TYPES
// ==============================

export interface AdminProfileAddress {
  street?: string;
  aptSuite?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  [key: string]: any;
}

export interface PowerOfAttorney {
  confirmed?: boolean;
  confirmedAt?: string;
  fileName?: string;
  fileUrl?: string;
  uploadedAt?: string;
}

export interface AdminRequesterProfile {
  _id: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  gender?: string;
  dateOfBirth?: string;
  profileImage?: string;
  address?: AdminProfileAddress;
  requestorInfo?: Record<string, any>;
  powerOfAttorney?: PowerOfAttorney;
  requestorHomeServices?: any[];
  requestorCarePreferences?: any[];
  [key: string]: any;
}

export interface AdminCaregiverProfile {
  _id: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  gender?: string;
  dateOfBirth?: string;
  profileImage?: string;
  address?: AdminProfileAddress;
  experience?: any;
  bio?: string;
  professionalTitle?: string;
  caringMessage?: string;
  workArea?: Record<string, any>;
  [key: string]: any;
}


// ==============================
// PAGINATION TYPES
// ==============================

export interface Pagination {
  page: number;
  totalPages: number;
  total: number;
}

export interface PaginatedUsersResponse {
  users: User[];
  pagination: Pagination;
}

// ==============================
// ADMIN APIs
// ==============================

   export  const getProfileImage = (profileImage?: string) => {
  if (!profileImage || profileImage === "undefined") {
    return "/default-profile.png";
  }

  if (profileImage.startsWith("http")) {
    return profileImage;
  }

  return `https://api.senioramerica.us${
    profileImage.startsWith("/") ? "" : "/"
  }${profileImage}`;
};



// Get all requesters (users)
export const getAllUsers = async (
  page = 1,
  limit = 20
): Promise<PaginatedUsersResponse> => {
  const res = await api.get<{
    users?: User[];
    pagination?: Pagination;
  }>(`/admin/users?role=user&page=${page}&limit=${limit}`);

  return {
    users: res?.users || [],
    pagination: res?.pagination || {
      page,
      totalPages: 0,
      total: 0,
    },
  };
};

// Get all providers
export const getAllProviders = async (
  page = 1,
  limit = 20
): Promise<PaginatedUsersResponse> => {
  const res = await api.get<{
    users?: User[];
    providers?: User[];
    pagination?: Pagination;
  }>(`/admin/providers?page=${page}&limit=${limit}`);

  return {
    users: res?.providers || res?.users || [],
    pagination: res?.pagination || {
      page,
      totalPages: 0,
      total: 0,
    },
  };
};

// Search providers
export const searchProviders = async (params?: any) => {
  const query = new URLSearchParams(params).toString();

  const res: any = await api.get(
    `/providers/search${query ? `?${query}` : ""}`
  );

  return res?.data || res;
};

// ==============================
// ACTION APIs
// ==============================

// Approve Provider
export const approveProvider = async (id: string) => {
  return api.post(`/admin/providers/${id}/approve`, {});
};

// Reject Provider
export const rejectProvider = async (
  id: string,
  reason: string
) => {
  return api.post(`/admin/providers/${id}/reject`, {
    reason,
  });
};

// Suspend User
export const suspendUser = async (
  id: string,
  reason: string
) => {
  return api.post(`/admin/users/${id}/suspend`, {
    reason,
  });
};

// Activate User
export const activateUser = async (id: string) => {
  return api.patch(`/admin/users/${id}/activate`);
};

// ==============================
// EXTRA APIs
// ==============================

// Get pending providers
export const getPendingProviders = async (): Promise<User[]> => {
  const res = await api.get<{ providers?: User[] }>(
    "/admin/verifications/pending"
  );

  return res?.providers || [];
};

// Get admin stats
export const getAdminStats = async () => {
  return api.get("/admin/stats");
};

// Decrypt Value By Key
export const decryptByKey = async (key: string) => {
  return api.get(
    `/crypto/decrypt?key=${encodeURIComponent(key)}`
  );
};

export interface ProviderAcceptingSession {
  _id: string;
  provider:
    | {
        _id: string;
        firstName?: string;
        lastName?: string;
        email?: string;
      }
    | string
    | null;
  state: "online" | "offline";
  startedAt: string;
  endedAt: string | null;
  durationSeconds?: number;
  source: "toggle" | "logout" | "admin_suspend" | "backfill";
  createdAt: string;
  updatedAt: string;
}

export interface ProviderAcceptingSessionsResponse {
  success: boolean;
  message: string;
  data: ProviderAcceptingSession[];
  pagination: {
    currentPage: number;
    limit: number;
    totalRecords: number;
    totalPages: number;
  };
}

export const getProviderAcceptingSessions = async (
  page = 1,
  limit = 20,
  search = "",
  state = "",
  source = ""
): Promise<ProviderAcceptingSessionsResponse> => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    search,
    state,
    source,
  });

  const response = await api.get<ProviderAcceptingSessionsResponse>(
    `/admin/provider-acceptingsessions?${params.toString()}`
  );

  return response;
};




export interface AdminReview {
  _id: string;

  reviewer: {
    _id: string;
    name: string;
    email: string;
    role: string;
    profileImage?: string;
  } | null;

  rating: number | null;
  comment: string;

  categories?: {
    professionalism?: number;
    punctuality?: number;
    quality?: number;
    communication?: number;
  };

  isVerified?: boolean;
  createdAt: string;
  updatedAt?: string;

  response?: {
    comment?: string;
    respondedAt?: string;
  } | null;

  booking?: {
    _id: string;
    status?: string;
    startDate?: string;
    endDate?: string;
  } | null;
}

export interface AdminReviewsResponse {
  success: boolean;
  message: string;

  profile: {
    _id: string;
    name: string;
    role: string;
  };

  summary: {
    totalReviews: number;
    totalRatings: number;
    totalComments: number;
    averageRating: number | null;
  };

  pagination: {
    currentPage: number;
    limit: number;
    totalPages: number;
    totalRecords: number;
  };

  data: AdminReview[];
}

export const getAdminUserReviews = async (
  userId: string,
  profileType: "provider" | "requester",
  page: number = 1,
  limit: number = 10
): Promise<AdminReviewsResponse> => {
  const endpoint =
    `/admin/users/${encodeURIComponent(userId)}/reviews` +
    `?profileType=${profileType}` +
    `&page=${page}` +
    `&limit=${limit}`;

  return api.get<AdminReviewsResponse>(endpoint);
};

// Upload license document
export const uploadLicenseProof = async (
  file: File
): Promise<{ url: string }> => {
  const formData = new FormData();

  // "document" ko backend ke multer upload.single('...') field name ke according rakhna hai
  formData.append("document", file);

  const token = localStorage.getItem("adminToken");

  const response = await fetch(
    "https://api.senioramerica.us/api/auth/profile/license-proof",
    {
      method: "POST",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "License document upload failed");
  }

  return result.data;
};


// Save uploaded document URL in caregiver's existing license
export const updateCaregiverLicenseDocument = async (
  userId: string,
  licenseId: string,
  photoUrl: string
) => {
  return api.patch(
    `/admin/users/${encodeURIComponent(userId)}/licenses/${encodeURIComponent(licenseId)}/document`,
    { photoUrl }
  );
};


// ======================================
// ADMIN CAREGIVER LICENSE APIs
// ======================================

// Get license types for dropdown
export const getAdminLicenseTypes = async (): Promise<LicenseType[]> => {
  const response: any = await api.get("/admin/license-types");

  return (
    response?.data?.licenses ||
    response?.licenses ||
    response?.data ||
    []
  );
};

// Get selected caregiver licenses
export const getCaregiverLicenses = async (
  userId: string
): Promise<CaregiverLicensesResponse> => {
  return api.get<CaregiverLicensesResponse>(
    `/admin/users/${encodeURIComponent(userId)}/licenses`
  );
};

// Add license
export const addCaregiverLicense = async (
  userId: string,
  licenseData: {
    type: string;
    number: string;
    state: string;
    issueDate?: string;
    expiryDate?: string;
    photoUrl?: string;
  }
) => {
  return api.post(
    `/admin/users/${encodeURIComponent(userId)}/licenses`,
    licenseData
  );
};

// Update license details
export const updateCaregiverLicense = async (
  userId: string,
  licenseId: string,
  licenseData: {
    type?: string;
    number?: string;
    state?: string;
    issueDate?: string;
    expiryDate?: string;
    photoUrl?: string;
  }
) => {
  return api.put(
    `/admin/users/${encodeURIComponent(userId)}/licenses/${encodeURIComponent(licenseId)}`,
    licenseData
  );
};

// Delete license
export const deleteCaregiverLicense = async (
  userId: string,
  licenseId: string
) => {
  return api.delete(
    `/admin/users/${encodeURIComponent(userId)}/licenses/${encodeURIComponent(licenseId)}`
  );
};


// ======================================
// ADMIN REQUESTER PROFILE APIs
// ======================================

// Get requester profile
export const getRequesterProfile = async (
  userId: string
) => {
  return api.get(
    `/admin/requesters/${encodeURIComponent(userId)}/profile`
  );
};

export const getSignedMediaUrl = async (fileUrl: string) => {
  const response: any = await api.get(
    `/media/sign?path=${encodeURIComponent(fileUrl)}`
  );

  return (
    response?.data?.url ||
    response?.url ||
    response?.data?.signedUrl ||
    response?.signedUrl
  );
};

// Update requester profile
export const updateRequesterProfile = async (
  userId: string,
  profileData: Partial<AdminRequesterProfile>
) => {
  return api.put(
    `/admin/requesters/${encodeURIComponent(userId)}/profile`,
    profileData
  );
};


// ======================================
// ADMIN CAREGIVER PROFILE APIs
// ======================================

// Get caregiver profile
export const getCaregiverProfile = async (
  userId: string
) => {
  return api.get(
    `/admin/caregivers/${encodeURIComponent(userId)}/profile`
  );
};

// Update caregiver profile
export const updateCaregiverProfile = async (
  userId: string,
  profileData: Partial<AdminCaregiverProfile>
) => {
  return api.put(
    `/admin/caregivers/${encodeURIComponent(userId)}/profile`,
    profileData
  );
};


// ======================================
// ADMIN PROFILE PHOTO UPLOAD API
// ======================================

export const uploadAdminProfilePhoto = async (
  userId: string,
  file: File
): Promise<AdminProfilePhotoUploadResponse> => {
  const formData = new FormData();

  // Backend multer field name: photo
  formData.append("photo", file);

  const token = localStorage.getItem("adminToken");

  const response = await fetch(
    `https://api.senioramerica.us/api/admin/users/${encodeURIComponent(userId)}/profile-photo`,
    {
      method: "POST",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || "Profile photo upload failed"
    );
  }

  return result;
};



// ======================================
// ADMIN CAREGIVER SSN DELETE API
// ======================================

export interface DeleteCaregiverSSNResponse {
  success: boolean;
  message: string;
  data?: {
    caregiverId: string;
    ssnDeleted: boolean;
  };
}

export const deleteCaregiverSSN = async (
  userId: string
): Promise<DeleteCaregiverSSNResponse> => {
  if (!userId) {
    throw new Error("Caregiver ID is required");
  }

  return api.delete<DeleteCaregiverSSNResponse>(
    `/admin/caregivers/${encodeURIComponent(userId)}/ssn`
  );
};


