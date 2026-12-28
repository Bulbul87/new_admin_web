import { api } from "./api";

export const US_TIME_ZONES = [
  { value: "America/New_York", label: "Eastern" },
  { value: "America/Chicago", label: "Central" },
  { value: "America/Denver", label: "Mountain" },
  { value: "America/Phoenix", label: "Arizona" },
  { value: "America/Los_Angeles", label: "Pacific" },
  { value: "America/Anchorage", label: "Alaska" },
  { value: "Pacific/Honolulu", label: "Hawaii" },
];

export interface AdminBroadcastPayload {
  requesterId: string;
  serviceId: string; // categoryId, servId or Mongo id
  scheduledDate: string;
  scheduledTime: { start: string; end: string };
  schedulingTimeZone: string;
  duration: number; // minutes
  location: {
    address: string; // street only
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    coordinates: [number, number]; // [lng, lat]
    notes?: string;
  };
  tasks?: string[];
  pricingLines?: { serviceId: string; hours: number; categoryId?: string }[];
  specialInstructions?: string;
  radius?: number;
  careNeedsAssessment?: Record<
  string,
  {
    multi?: Record<string, string[]>;
    single?: Record<string, string>;
    text?: Record<string, string>;
    uploadLabel?: string;
  }
>;
}

export interface AdminBroadcastResponse {
  success: boolean;
  message: string;
  code?: string;
  data?: {
    broadcastRequest?: { _id: string; publicServiceId?: string };
    notifiedCount?: number;
  };
}

export const createAdminBroadcast = async (
  payload: AdminBroadcastPayload
): Promise<AdminBroadcastResponse> => {
  if (!payload.requesterId) throw new Error("Requester ID is required.");
  if (!payload.serviceId) throw new Error("Please select a service.");
  if (!payload.scheduledDate) throw new Error("Please select a scheduled date.");
  if (!payload.scheduledTime?.start || !payload.scheduledTime?.end) {
    throw new Error("Please select start and end time.");
  }
  if (!payload.schedulingTimeZone) throw new Error("Please select a time zone.");
  if (!(payload.duration > 0)) throw new Error("Please enter a valid duration.");
  if (payload.location?.coordinates?.length !== 2) {
    throw new Error("Requester map location is missing.");
  }

  return api.post<AdminBroadcastResponse>("/admin/broadcasts/create", payload);
};