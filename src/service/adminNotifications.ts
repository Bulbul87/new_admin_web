
import { api } from "./api";

export interface NotificationUser {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: "requestor" | "caregiver";
  publicId: string;
  hasDevice?: boolean;
}

export interface NotificationStats {
  recipients: number;
  inboxDelivered: number;
  pushUsers: number;
  pushSuccess: number;
  pushFailed: number;
}

export interface AdminNotification {
  _id: string;
  title: string;
  message: string;
  audience: "all" | "requestors" | "caregivers" | "user";
  targetUser: NotificationUser | null;
  status:
    | "scheduled"
    | "sending"
    | "sent"
    | "failed"
    | "cancelled";

  isScheduled: boolean;
  scheduledAt: string | null;
  sendStartedAt: string | null;
  sentAt: string | null;
  cancelledAt: string | null;

  stats: NotificationStats;
  lastError: string;

  createdBy: {
    _id: string;
    name: string;
    email: string;
  } | null;

  createdAt: string;
  updatedAt: string;
}

export interface NotificationPayload {
  title: string;
  message: string;
  audience: "all" | "requestors" | "caregivers" | "user";
  userId?: string;
  scheduledAt?: string | null;
}

export interface NotificationFilters {
  page?: number;
  limit?: number;
  status?: string;
  audience?: string;
  search?: string;
}

const BASE = "/admin/notifications";

// =====================================
// 1. SEND / SCHEDULE NOTIFICATION
// =====================================

export const sendAdminNotification = (
  data: NotificationPayload
) => {
  return api.post(BASE, data);
};

// =====================================
// 2. GET NOTIFICATION HISTORY
// =====================================

export const getAdminNotifications = (
  filters: NotificationFilters = {}
) => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, String(value));
    }
  });

  const query = params.toString();

  return api.get(
    `${BASE}${query ? `?${query}` : ""}`
  );
};

// =====================================
// 3. GET NOTIFICATION DETAILS
// =====================================

export const getAdminNotificationById = (id: string) => {
  return api.get(`${BASE}/${id}`);
};

// =====================================
// 4. UPDATE SCHEDULED NOTIFICATION
// =====================================

export const updateAdminNotification = (
  id: string,
  data: Partial<NotificationPayload>
) => {
  return api.put(`${BASE}/${id}`, data);
};

// =====================================
// 5. CANCEL SCHEDULED NOTIFICATION
// =====================================

export const cancelAdminNotification = (id: string) => {
  return api.post(`${BASE}/${id}/cancel`, {});
};

// =====================================
// 6. AUDIENCE COUNT
// =====================================

export const getNotificationAudienceCount = (
  audience: string,
  userId?: string
) => {
  const params = new URLSearchParams();

  params.append("audience", audience);

  if (userId) {
    params.append("userId", userId);
  }

  return api.get(
    `${BASE}/audience-count?${params.toString()}`
  );
};

// =====================================
// 7. SEARCH USERS
// =====================================

export const searchNotificationUsers = (
  search: string,
  role?: "requestor" | "caregiver"
) => {
  const params = new URLSearchParams();

  params.append("search", search);
  params.append("limit", "20");

  if (role) {
    params.append("role", role);
  }

  return api.get(
    `${BASE}/users?${params.toString()}`
  );
};
