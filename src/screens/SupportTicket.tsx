
import React, { useEffect, useMemo, useState } from "react";
import {
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  Download,
  ExternalLink,
  Paperclip,
  Ticket,
} from "lucide-react";
import {
  getAllSupportTickets,
  getSupportTicketById,
  replyToSupportTicket,
  type SupportTicket as SupportTicketType,
} from "../service/supportTickets";
import "../css/support.css";
import {
  MdOutlineAirplaneTicket,
  MdOutlineCheckCircle,
  MdOutlinePendingActions,
} from "react-icons/md";
import { toast } from "react-toastify";

type TicketRole = "requestor" | "provider";

const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL ||
  "https://api.senioramerica.us/api"
).replace(/\/api\/?$/, "");

const getAttachmentUrl = (path: string) => {
  if (/^(https?:)?\/\//i.test(path)) {
    return path.startsWith("//") ? `https:${path}` : path;
  }

  return new URL(
    path.startsWith("/") ? path : `/${path}`,
    API_ORIGIN
  ).href;
};

const getAttachmentInfo = (attachment: any) => {
  const path =
    typeof attachment === "string"
      ? attachment
      : attachment?.url ||
        attachment?.path ||
        attachment?.fileUrl ||
        attachment?.location ||
        attachment?.file ||
        "";

  if (!path) return null;

  const url = getAttachmentUrl(path);

  let filename = "Attachment";

  try {
    filename =
      attachment?.originalName ||
      attachment?.filename ||
      attachment?.name ||
      decodeURIComponent(
        url.split("?")[0].split("/").pop() || "Attachment"
      );
  } catch {
    filename =
      attachment?.originalName ||
      attachment?.filename ||
      attachment?.name ||
      "Attachment";
  }

  const mime =
    attachment?.mimetype ||
    attachment?.mimeType ||
    attachment?.contentType ||
    "";

  const extension = filename.split(".").pop()?.toLowerCase() || "";

  let type = "file";

  if (
    mime.startsWith("image/") ||
    ["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg", "avif"].includes(extension)
  ) {
    type = "image";
  } else if (
    mime.startsWith("video/") ||
    ["mp4", "webm", "mov", "m4v", "ogg"].includes(extension)
  ) {
    type = "video";
  } else if (
    mime.startsWith("audio/") ||
    ["mp3", "wav", "ogg", "m4a", "aac"].includes(extension)
  ) {
    type = "audio";
  } else if (mime === "application/pdf" || extension === "pdf") {
    type = "pdf";
  }

  return { url, filename, type };
};

const AttachmentList: React.FC<{ attachments: any }> = ({
  attachments,
}) => {
  const items = Array.isArray(attachments)
    ? attachments
    : attachments
      ? [attachments]
      : [];

  const validItems = items
    .map(getAttachmentInfo)
    .filter(Boolean) as {
      url: string;
      filename: string;
      type: string;
    }[];

  if (!validItems.length) return null;

  return (
    <div
      style={{
        marginTop: 12,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        width: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 7,
          fontSize: 13,
          fontWeight: 700,
          color: "#14344A",
        }}
      >
        <Paperclip size={16} />
        Attachments ({validItems.length})
      </div>

      {validItems.map((file, index) => (
        <div
          key={`${file.url}-${index}`}
          style={{
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: 12,
            background: "#fff",
            width: "100%",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              marginBottom: 10,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                minWidth: 0,
                fontSize: 13,
                fontWeight: 600,
                color: "#14344A",
              }}
            >
              {file.type === "image" ? (
                <FileImage size={18} />
              ) : file.type === "video" ? (
                <FileVideo size={18} />
              ) : file.type === "audio" ? (
                <FileAudio size={18} />
              ) : (
                <FileText size={18} />
              )}

              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {file.filename}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                gap: 10,
                flexShrink: 0,
              }}
            >
              <a
                href={file.url}
                target="_blank"
                rel="noopener noreferrer"
                title="Open attachment"
                style={{ color: "#2563eb" }}
              >
                <ExternalLink size={17} />
              </a>

              <a
                href={file.url}
                download={file.filename}
                title="Download attachment"
                style={{ color: "#14344A" }}
              >
                <Download size={17} />
              </a>
            </div>
          </div>

          {file.type === "image" && (
            <a
              href={file.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src={file.url}
                alt={file.filename}
                loading="lazy"
                crossOrigin="anonymous"
                style={{
                  display: "block",
                  maxWidth: "100%",
                  maxHeight: 280,
                  objectFit: "contain",
                  borderRadius: 8,
                  background: "#f1f5f9",
                }}
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </a>
          )}

          {file.type === "video" && (
            <video
              src={file.url}
              controls
              preload="metadata"
              style={{
                width: "100%",
                maxHeight: 300,
                borderRadius: 8,
                background: "#000",
              }}
            >
              Your browser does not support video playback.
            </video>
          )}

          {file.type === "audio" && (
            <audio
              src={file.url}
              controls
              style={{ width: "100%" }}
            />
          )}

          {file.type === "pdf" && (
            <iframe
              src={file.url}
              title={file.filename}
              style={{
                width: "100%",
                height: 350,
                border: "1px solid #e2e8f0",
                borderRadius: 8,
              }}
            />
          )}

          {file.type === "file" && (
            <div
              style={{
                padding: 12,
                background: "#f8fafc",
                borderRadius: 8,
                fontSize: 12,
                color: "#64748b",
              }}
            >
              Document / File attachment. Click the open or download icon to access it.
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const SupportTicket: React.FC = () => {
  const [tickets, setTickets] = useState<SupportTicketType[]>([]);
  const [selectedTicket, setSelectedTicket] =
    useState<SupportTicketType | null>(null);

  const [activeRole, setActiveRole] =
    useState<TicketRole>("requestor");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [replyLoading, setReplyLoading] = useState(false);

  const [replyMessage, setReplyMessage] = useState("");
  const [error, setError] = useState("");

  // ==============================
  // HELPERS
  // ==============================

  const getRaisedByRole = (ticket: any): string => {
    return String(ticket?.raisedByRole || "")
      .toLowerCase()
      .trim();
  };

  const getTicketUser = (ticket: any) => {
    return (
      ticket?.user ||
      ticket?.requester ||
      ticket?.provider ||
      {}
    );
  };

  const getPublicId = (ticket: any): string => {
    const user = getTicketUser(ticket);
    const role = getRaisedByRole(ticket);

    if (role === "provider") {
      return user?.providerInfo?.publicProviderId || "-";
    }

    if (role === "requestor") {
      return user?.requestorInfo?.publicRequesterId || "-";
    }

    return "-";
  };

  const getPublicIdLabel = (ticket: any): string => {
    return getRaisedByRole(ticket) === "provider"
      ? "Caregiver ID"
      : "Requester ID";
  };

  const getUserName = (ticket: any) => {
    const user = getTicketUser(ticket);

    const fullName = [
      user?.firstName,
      user?.lastName,
    ]
      .filter(Boolean)
      .join(" ");

    return fullName || user?.name || user?.email || "Unknown User";
  };

  const getUserEmail = (ticket: any) => {
    const user = getTicketUser(ticket);

    return (
      user?.email ||
      ticket?.email ||
      "No email"
    );
  };

  const getSubject = (ticket: any) => {
    return (
      ticket?.subject ||
      ticket?.title ||
      ticket?.issue ||
      "Support Request"
    );
  };

  const getDescription = (ticket: any) => {
    return ticket?.comment || "";
  };

  const getStatus = (ticket: any) => {
    return String(ticket?.status || "open").toLowerCase();
  };

  const getPriority = (ticket: any) => {
    return String(ticket?.priority || "medium").toLowerCase();
  };

  const formatDate = (date?: string) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getInitials = (ticket: any) => {
    const name = getUserName(ticket);
    const words = name.split(" ").filter(Boolean);

    if (words.length >= 2) {
      return `${words[0][0]}${words[1][0]}`.toUpperCase();
    }

    return name.substring(0, 2).toUpperCase();
  };

  // ==============================
  // LOAD ALL TICKETS
  // ==============================

  const loadTickets = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllSupportTickets();

      let ticketList: SupportTicketType[] = [];

      if (Array.isArray(data)) {
        ticketList = data;
      } else if (Array.isArray((data as any)?.tickets)) {
        ticketList = (data as any).tickets;
      } else if (Array.isArray((data as any)?.data)) {
        ticketList = (data as any).data;
      } else if (Array.isArray((data as any)?.data?.tickets)) {
        ticketList = (data as any).data.tickets;
      }

      console.log("Support tickets received:", data);
      console.log("Normalized ticket list:", ticketList);

      setTickets(ticketList);

      // Keep selected ticket synchronized after refresh.
      if (selectedTicket?._id) {
        const updatedSelected = ticketList.find(
          (ticket: any) => ticket?._id === selectedTicket._id
        );

        if (updatedSelected) {
          setSelectedTicket((previous) =>
            previous
              ? { ...previous, ...updatedSelected }
              : updatedSelected
          );
        }
      }
    } catch (err: any) {
      console.error("Failed to load support tickets:", err);

      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load support tickets."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ==============================
  // ROLE TAB CHANGE
  // ==============================

  const handleRoleChange = (role: TicketRole) => {
    setActiveRole(role);
    setSelectedTicket(null);
    setReplyMessage("");
    setError("");
    setSearch("");
    setStatusFilter("all");
    setPriorityFilter("all");
  };

  // ==============================
  // OPEN TICKET DETAILS
  // ==============================

  const handleTicketClick = async (ticket: SupportTicketType) => {
    try {
      setDetailLoading(true);
      setError("");
      setReplyMessage("");

      setSelectedTicket(ticket);

      const id = ticket._id || (ticket as any).ticketId;

      if (!id) {
        setError("Ticket ID is missing.");
        return;
      }

      const data = await getSupportTicketById(String(id));

      // Preserve role/list fields if detail API omits them.
      setSelectedTicket({
        ...ticket,
        ...data,
        user: (data as any)?.user || (ticket as any)?.user,
        raisedByRole:
          (data as any)?.raisedByRole ||
          (ticket as any)?.raisedByRole,
      } as SupportTicketType);
    } catch (err: any) {
      console.error("Failed to load ticket:", err);

      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load ticket details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  // ==============================
  // SEND REPLY
  // ==============================

  const handleSendReply = async () => {
    if (!selectedTicket?._id) return;

    const message = replyMessage.trim();

    if (!message) return;

    try {
      setReplyLoading(true);
      setError("");

      await replyToSupportTicket(
        selectedTicket._id,
        message
      );

      setReplyMessage("");

      const updatedTicket = await getSupportTicketById(
        selectedTicket._id
      );

      setSelectedTicket((previous) => ({
        ...(previous as any),
        ...(updatedTicket as any),
        user:
          (updatedTicket as any)?.user ||
          (previous as any)?.user,
        raisedByRole:
          (updatedTicket as any)?.raisedByRole ||
          (previous as any)?.raisedByRole,
      } as SupportTicketType));

      await loadTickets();

      toast.success("Reply sent successfully.");
    } catch (err: any) {
      console.error("Failed to send reply:", err);

      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to send reply."
      );
    } finally {
      setReplyLoading(false);
    }
  };

  // ==============================
  // FILTER TICKETS
  // ==============================

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const searchText = search.toLowerCase().trim();

      const matchesRole =
        getRaisedByRole(ticket) === activeRole;

      const matchesSearch =
        !searchText ||
        getSubject(ticket).toLowerCase().includes(searchText) ||
        getUserName(ticket).toLowerCase().includes(searchText) ||
        getUserEmail(ticket).toLowerCase().includes(searchText) ||
        getPublicId(ticket).toLowerCase().includes(searchText) ||
        String(ticket?._id || "").toLowerCase().includes(searchText) ||
        String((ticket as any)?.ticketId || "")
          .toLowerCase()
          .includes(searchText) ||
        String((ticket as any)?.publicTicketId || "")
          .toLowerCase()
          .includes(searchText);

      const matchesStatus =
        statusFilter === "all" ||
        getStatus(ticket) === statusFilter;

      const matchesPriority =
        priorityFilter === "all" ||
        getPriority(ticket) === priorityFilter;

      return (
        matchesRole &&
        matchesSearch &&
        matchesStatus &&
        matchesPriority
      );
    });
  }, [
    tickets,
    search,
    statusFilter,
    priorityFilter,
    activeRole,
  ]);

  // ==============================
  // ROLE-WISE STATS
  // ==============================

  const stats = useMemo(() => {
    const roleTickets = tickets.filter(
      (ticket) => getRaisedByRole(ticket) === activeRole
    );

    const total = roleTickets.length;

    const open = roleTickets.filter(
      (ticket) => getStatus(ticket) === "open"
    ).length;

    const pending = roleTickets.filter(
      (ticket) => getStatus(ticket) === "pending"
    ).length;

    const resolved = roleTickets.filter(
      (ticket) =>
        getStatus(ticket) === "resolved" ||
        getStatus(ticket) === "closed"
    ).length;

    return {
      total,
      open,
      pending,
      resolved,
    };
  }, [tickets, activeRole]);

  const requesterCount = tickets.filter(
    (ticket) => getRaisedByRole(ticket) === "requestor"
  ).length;

  const providerCount = tickets.filter(
    (ticket) => getRaisedByRole(ticket) === "provider"
  ).length;

  // ==============================
  // RENDER
  // ==============================

  return (
    <div className="support-page">

      {/* HEADER */}

      <div className="support-header">
        <div>
          <h1>Support Tickets</h1>
          <p>
            Manage customer support requests and conversations
          </p>
        </div>

        <button
          className="support-refresh-btn"
          onClick={loadTickets}
          style={{
            border: "none",
            background: "linear-gradient(to right, #FFFF6D, #8FDAFA)",
            color: "#14344A",
            fontWeight: 700,
            padding: "14px 24px",
            borderRadius: 14,
            boxShadow: "0 6px 20px rgba(0,0,0,0.08)",
            transition: "0.3s",
            cursor: "pointer",
          }}
          disabled={loading}
        >
          <span className={loading ? "spin" : ""}>↻</span>
          Refresh
        </button>
      </div>

      {/* REQUESTER / PROVIDER TABS */}

      <div className="support-role-tabs">
        <button
          type="button"
          className={`support-role-tab ${
            activeRole === "requestor" ? "active" : ""
          }`}
          onClick={() => handleRoleChange("requestor")}
        >
          <span>Requester Tickets</span>
          <strong>{requesterCount}</strong>
        </button>

        <button
          type="button"
          className={`support-role-tab ${
            activeRole === "provider" ? "active" : ""
          }`}
          onClick={() => handleRoleChange("provider")}
        >
          <span>Caregiver Tickets</span>
          <strong>{providerCount}</strong>
        </button>
      </div>

      {/* STATS */}

      <div className="support-stats">
        <div className="support-stat-card">
          <div className="stat-icon total-icon">
            <span>
              <Ticket size={20} color="#14344A" />
            </span>
          </div>

          <div>
            <span>Total Tickets</span>
            <strong>{stats.total}</strong>
          </div>
        </div>

        <div className="support-stat-card">
          <div className="stat-icon open-icon">
            <span>
              <MdOutlineAirplaneTicket size={20} color="#14344A" />
            </span>
          </div>

          <div>
            <span>Open</span>
            <strong>{stats.open}</strong>
          </div>
        </div>

        <div className="support-stat-card">
          <div className="stat-icon pending-icon">
            <span>
              <MdOutlinePendingActions size={20} color="#14344A" />
            </span>
          </div>

          <div>
            <span>Pending</span>
            <strong>{stats.pending}</strong>
          </div>
        </div>

        <div className="support-stat-card">
          <div className="stat-icon resolved-icon">
            <span>
              <MdOutlineCheckCircle size={20} color="#14344A" />
            </span>
          </div>

          <div>
            <span>Resolved</span>
            <strong>{stats.resolved}</strong>
          </div>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="support-error">
          <span>!</span>
          {error}

          <button onClick={() => setError("")}>
            ×
          </button>
        </div>
      )}

      {/* MAIN CONTENT */}

      <div className="support-layout">

        {/* LEFT - TICKET LIST */}

        <div className="ticket-list-card">
          <div className="ticket-list-header">
            <div>
              <h2>
                {activeRole === "requestor"
                  ? "Requester Tickets"
                  : "Caregiver Tickets"}
              </h2>

              <span>
                {filteredTickets.length} tickets
              </span>
            </div>
          </div>

          {/* FILTERS */}

          <div className="ticket-filters">
            <div className="ticket-search">
              <span>⌕</span>

              <input
                type="text"
                placeholder="Search tickets, name, public ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              {search && (
                <button onClick={() => setSearch("")}>
                  ×
                </button>
              )}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="all">All Priority</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* TICKETS */}

          <div className="tickets-container">
            {loading ? (
              <div className="ticket-loading">
                <div className="loader"></div>
                <p>Loading tickets...</p>
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="ticket-empty">
                <div className="empty-icon">♧</div>

                <h3>No tickets found</h3>

                <p>
                  There are no{" "}
                  {activeRole === "requestor" ? "requester" : "caregiver"}{" "}
                  support tickets matching your current filters.
                </p>
              </div>
            ) : (
              filteredTickets.map((ticket) => {
                const isSelected =
                  selectedTicket?._id === ticket._id;

                return (
                  <div
                    key={ticket._id || (ticket as any).ticketId}
                    className={`ticket-item ${
                      isSelected ? "selected" : ""
                    }`}
                    onClick={() => handleTicketClick(ticket)}
                  >
                    <div className="ticket-avatar">
                      {getInitials(ticket)}
                    </div>

                    <div className="ticket-main">
                      <div className="ticket-top-row">
                        <h3>{getSubject(ticket)}</h3>

                        <span
                          className={`priority-badge priority-${getPriority(
                            ticket
                          )}`}
                        >
                          {getPriority(ticket)}
                        </span>
                      </div>

                      <div className="ticket-user">
                        <span>{getUserName(ticket)}</span>
                        <span>•</span>

                        <strong className="ticket-public-id">
                          {getPublicIdLabel(ticket)}: {getPublicId(ticket)}
                        </strong>

                        <span>•</span>
                        <span>{getUserEmail(ticket)}</span>
                      </div>

                      <div className="ticket-bottom-row">
                        <span
                          className={`status-badge status-${getStatus(
                            ticket
                          )}`}
                        >
                          {getStatus(ticket).replace("_", " ")}
                        </span>

                        <span className="ticket-date">
                          {formatDate(ticket.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT - DETAIL */}

        <div className="ticket-detail-card">
          {!selectedTicket ? (
            <div className="no-ticket-selected">
              <div className="detail-empty-icon">💬</div>

              <h2>Select a ticket</h2>

              <p>
                Select a support ticket from the list to view its details
                and conversation.
              </p>
            </div>
          ) : detailLoading ? (
            <div className="ticket-loading">
              <div className="loader"></div>
              <p>Loading ticket details...</p>
            </div>
          ) : (
            <>
              {/* DETAIL HEADER */}

              <div className="detail-header">
                <div className="detail-title">
                  <div className="detail-avatar">
                    {getInitials(selectedTicket)}
                  </div>

                  <div>
                    <h2>{getSubject(selectedTicket)}</h2>

                    <p>
                      Care ID:{" "}
                      {selectedTicket.careId ||
                        selectedTicket._id ||
                        "-"}
                    </p>

                    <p>
                      Public Ticket ID:{" "}
                      {(selectedTicket as any).publicTicketId || "-"}
                    </p>
                  </div>
                </div>

                <div className="detail-actions">
                  <span
                    className={`status-badge status-${getStatus(
                      selectedTicket
                    )}`}
                  >
                    {getStatus(selectedTicket).replace("_", " ")}
                  </span>

                  <span
                    className={`priority-badge priority-${getPriority(
                      selectedTicket
                    )}`}
                  >
                    {getPriority(selectedTicket)}
                  </span>
                </div>
              </div>

              {/* USER INFO */}

              <div className="customer-info">
                <div>
                  <span>Name</span>
                  <strong>{getUserName(selectedTicket)}</strong>
                </div>

                <div>
                  <span>{getPublicIdLabel(selectedTicket)}</span>
                  <strong>
                    {getPublicId(selectedTicket)}
                  </strong>
                </div>

                <div>
                  <span>Email</span>
                  <strong>{getUserEmail(selectedTicket)}</strong>
                </div>

                <div>
                  <span>Category</span>
                  <strong>
                    {(selectedTicket as any).category || "-"}
                  </strong>
                </div>

                <div>
                  <span>Created</span>
                  <strong>{formatDate(selectedTicket.createdAt)}</strong>
                </div>
              </div>

              {/* CONVERSATION */}

              <div className="conversation">
                <div className="conversation-title">
                  <h3>Conversation</h3>
                </div>

                {/* INITIAL MESSAGE */}

                {getDescription(selectedTicket) && (
                  <div className="message-row customer-message">
                    <div className="message-avatar">
                      {getInitials(selectedTicket)}
                    </div>

                    <div className="message-content">
                      <div className="message-meta">
                        <strong>
                          {getUserName(selectedTicket)}
                        </strong>

                        <span>
                          {formatDate(selectedTicket.createdAt)}
                        </span>
                      </div>

                      <div className="message-bubble">
                        {getDescription(selectedTicket)}
                      </div>

                      <AttachmentList
                        attachments={(selectedTicket as any).attachments}
                      />
                    </div>
                  </div>
                )}

                {/* REPLIES */}

                {Array.isArray(
                  (selectedTicket as any).replies
                ) &&
                  (selectedTicket as any).replies.map(
                    (reply: any, index: number) => {
                      const isAdmin =
                        String(reply?.senderRole || "").toLowerCase() ===
                        "admin";

                      return (
                        <div
                          key={reply?._id || index}
                          className={`message-row ${
                            isAdmin
                              ? "admin-message"
                              : "customer-message"
                          }`}
                        >
                          <div className="message-avatar">
                            {isAdmin
                              ? "AD"
                              : getInitials(selectedTicket)}
                          </div>

                          <div className="message-content">
                            <div className="message-meta">
                              <strong>
                                {isAdmin
                                  ? "Admin"
                                  : getUserName(selectedTicket)}
                              </strong>

                              <span>
                                {formatDate(reply?.createdAt)}
                              </span>
                            </div>

                            <div className="message-bubble">
                              {reply?.message || reply?.text || ""}
                            </div>

                            <AttachmentList
                              attachments={
                                reply?.attachments || reply?.attachment
                              }
                            />
                          </div>
                        </div>
                      );
                    }
                  )}

                {getDescription(selectedTicket) === "" &&
                  (!Array.isArray(
                    (selectedTicket as any).replies
                  ) ||
                    (selectedTicket as any).replies.length === 0) && (
                    <div className="no-messages">
                      No conversation messages yet.
                    </div>
                  )}
              </div>

              {/* REPLY BOX */}

              <div className="reply-section">
                <label>Reply to customer</label>

                <textarea
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Type your reply here..."
                  rows={4}
                  disabled={replyLoading}
                />

                <div className="reply-footer">
                  <span>
                    {replyMessage.length} characters
                  </span>

                  <button
                    className="send-reply-btn"
                    onClick={handleSendReply}
                    disabled={
                      replyLoading || !replyMessage.trim()
                    }
                  >
                    {replyLoading ? (
                      <>
                        <span className="small-loader"></span>
                        Sending...
                      </>
                    ) : (
                      <>
                        <span>➤</span>
                        Send Reply
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupportTicket;
