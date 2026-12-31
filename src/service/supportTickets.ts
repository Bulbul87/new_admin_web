
import { api } from "../service/api";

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
  careId?: string;

  user?: {
    _id?: string;
    email?: string;
    role?: string;
    firstName?: string;
    lastName?: string;
    name?: string;
    requestorInfo?: {
      publicRequesterId?: string;
    };
    providerInfo?: {
      publicProviderId?: string;
    };
  };

  category?: string;
  comment?: string;
  description?: string;
  message?: string;
  subject?: string;
  title?: string;
  status?: string;
  priority?: string;

  raisedByRole?: string;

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
  attachments?: (string | SupportAttachment)[];
  createdAt?: string;
  _id?: string;
}

interface TicketPagination {
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

interface TicketApiResponse {
  success?: boolean;
  data?: SupportTicket[];
  tickets?: SupportTicket[];
  pagination?: TicketPagination;
}

// ======================================================
// GET ALL SUPPORT TICKETS
// Fetch all backend pages
// ======================================================

export const getAllSupportTickets = async (): Promise<SupportTicket[]> => {
  const allTickets: SupportTicket[] = [];

  const limit = 100;
  let page = 1;
  let totalPages = 1;

  do {
    const res = await api.get<TicketApiResponse>(
      `/admin/tickets?page=${page}&limit=${limit}`
    );

    const response: any = res;

    let pageTickets: SupportTicket[] = [];

    if (Array.isArray(response)) {
      pageTickets = response;
    } else if (Array.isArray(response?.data)) {
      pageTickets = response.data;
    } else if (Array.isArray(response?.data?.data)) {
      pageTickets = response.data.data;
    } else if (Array.isArray(response?.tickets)) {
      pageTickets = response.tickets;
    }

    allTickets.push(...pageTickets);

    const pagination =
      response?.pagination ||
      response?.data?.pagination;

    if (pagination?.totalPages !== undefined) {
      totalPages = Number(pagination.totalPages) || 1;
    } else {
      totalPages =
        pageTickets.length === limit
          ? page + 1
          : page;
    }

    page++;
  } while (page <= totalPages);

  console.log(
    "Total support tickets fetched:",
    allTickets.length
  );

  return allTickets;
};

// ======================================================
// GET TICKET DETAILS
// ======================================================

export const getSupportTicketById = async (
  id: string
): Promise<SupportTicket> => {
  const res = await api.get<any>(`/admin/tickets/${id}`);

  console.log("Support Ticket Detail Response:", res);

  return res?.data || res;
};

// ======================================================
// REPLY TO TICKET
// ======================================================

export const replyToSupportTicket = async (
  id: string,
  message: string
) => {
  return api.post(`/admin/tickets/${id}/replies`, {
    message,
  });
};
