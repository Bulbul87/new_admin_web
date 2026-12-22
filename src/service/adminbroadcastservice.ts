
import { api } from "./api";

export interface AdminBroadcastPayload {
  requesterId: string;
  serviceId: string;
  scheduledDate: string;

  scheduledTime: {
    start: string;
    end: string;
  };

  duration: number;

  location: {
    address: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    coordinates?: [number, number];
    notes?: string;
  };

  tasks?: string[];
  pricingLines?: {
    serviceId: string;
    hours: number;
    categoryId?: string;
  }[];

  specialInstructions?: string;
  radius?: number;
}

export interface AdminBroadcastResponse {
  success: boolean;
  message: string;
  data?: any;
}

export const createAdminBroadcast = async (
  payload: AdminBroadcastPayload
): Promise<AdminBroadcastResponse> => {
  if (!payload.requesterId) {
    throw new Error("Requester ID is required.");
  }

  if (!payload.serviceId) {
    throw new Error("Please select a service.");
  }

  if (!payload.scheduledDate) {
    throw new Error("Please select a scheduled date.");
  }

  if (!payload.scheduledTime?.start || !payload.scheduledTime?.end) {
    throw new Error("Please select start and end time.");
  }

  if (!payload.duration || payload.duration <= 0) {
    throw new Error("Please enter a valid duration.");
  }

  return api.post<AdminBroadcastResponse>(
    "/admin/broadcasts/create",
    payload
  );
};
