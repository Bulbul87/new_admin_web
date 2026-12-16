
import { api } from "../service/api";

// ==============================
// TYPES
// ==============================

export interface SupportAttachment {
  url?: string;
  path?: string;
  filename?: string;
  originalName?: string;
  mimetype?: string;
  contentType?: string;
  [key: string]: any;
}

export interface SupportTicket {
  _id: string;
  caseId?: string;
  publicTicketId?: string;

  user?: {
    _id?: string;
    email?: string;
    role?: string;
    firstName?: string;
    lastName?: string;
    name?: string;
  };

  category?: string;
  comment?: string;
  description?: string;
  message?: string;
  subject?: string;
  title?: string;
  status?: string;
  priority?: string;

  // Uploaded ticket attachments
  attachments?: (string | SupportAttachment)[];

  createdAt?: string;
  updatedAt?: string;
  replies?: SupportReply[];

  [key: string]: any;
}

export interface SupportReply {
  userId?: string;
  sender?: string;
  senderRole?: string;
  senderType?: string;
  isAdmin?: boolean;
  message: string;

  attachment?: string | SupportAttachment | SupportAttachment[];

  createdAt?: string;
  _id?: string;
}

// ==============================
// ADMIN SUPPORT TICKET APIs
// ==============================

export const getAllSupportTickets = async (): Promise<SupportTicket[]> => {
  const res = await api.get<SupportTicket[]>("/admin/tickets");

  console.log("Support API Response:", res);

  return Array.isArray(res) ? res : [];
};

// ==============================
// GET TICKET BY ID
// ==============================

export const getSupportTicketById = async (
  id: string
): Promise<SupportTicket> => {
  const res = await api.get<SupportTicket>(`/admin/tickets/${id}`);

  console.log("Support Ticket Detail Response:", res);

  return res;
};

// ==============================
// POST REPLY
// ==============================

export const replyToSupportTicket = async (
  id: string,
  message: string
) => {
  return api.post(`/admin/tickets/${id}/replies`, {
    message,
  });
};
