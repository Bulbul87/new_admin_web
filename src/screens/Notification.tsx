
import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Send,
  Search,
  Users,
  UserRound,
  CalendarClock,
  Clock,
  Eye,
  Pencil,
  X,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Inbox,
  Filter,
  Loader2,
  Ban,
  UsersRound,
  CalendarDays,
  Radio,
  Wifi,
  BatteryFull,
  SignalHigh,
} from "lucide-react";

import { toast } from "react-toastify";
import "../css/notification.css";

import {
  sendAdminNotification,
  getAdminNotifications,
  getAdminNotificationById,
  getNotificationAudienceCount,
  searchNotificationUsers,
  updateAdminNotification,
  cancelAdminNotification,
  type AdminNotification,
  type NotificationUser,
  type NotificationPayload,
} from "../service/adminNotifications";

// =============================================
// TYPES
// =============================================

type Audience = "all" | "requestors" | "caregivers" | "user";

type AudienceCount = {
  recipients: number;
  withDevices: number;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

// =============================================
// HELPERS
// =============================================

const formatDate = (date?: string | null) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString();
};

const formatNumber = (value?: number) =>
  Number(value || 0).toLocaleString("en-US");

const isValidDate = (date: Date) => !Number.isNaN(date.getTime());

const getLocalDateTime = (date: Date) => {
  if (!isValidDate(date)) return "";

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

const getMinimumScheduleTime = () =>
  getLocalDateTime(new Date(Date.now() + 60 * 1000));

const getMaximumScheduleTime = () =>
  getLocalDateTime(
    new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
  );

const getAudienceLabel = (
  audience: string,
  targetUser?: NotificationUser | null
) => {
  switch (audience) {
    case "all":
      return "All users";
    case "requestors":
      return "All requestors";
    case "caregivers":
      return "All caregivers";
    case "user":
      return targetUser?.name || "One user";
    default:
      return audience;
  }
};

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
};

const getNotificationFromResponse = (response: any) =>
  response?.notification || response?.data?.notification || response;

const getUsersFromResponse = (response: any): NotificationUser[] =>
  response?.users || response?.data?.users || [];

// =============================================
// STATUS BADGE
// =============================================

const StatusBadge = ({ status }: { status: string }) => (
  <span className={`ntf-badge ntf-badge--${status}`}>
    {status === "sending" && (
      <Loader2 size={12} className="ntf-spin" />
    )}
    {status === "sent" && <CheckCircle2 size={12} />}
    {status === "failed" && <AlertCircle size={12} />}
    {status === "scheduled" && <Clock size={12} />}
    {status === "cancelled" && <Ban size={12} />}
    {status}
  </span>
);

// =============================================
// SUMMARY CARD
// =============================================

type SummaryCardProps = {
  label: string;
  value: string | number;
  icon: React.ElementType;
  tone: "blue" | "green" | "violet" | "amber";
  description: string;
};

const SummaryCard = ({
  label,
  value,
  icon: Icon,
  tone,
  description,
}: SummaryCardProps) => (
  <div className={`ntf-stat ntf-stat--${tone}`}>
    <div className="ntf-stat__icon">
      <Icon size={20} />
    </div>
    <div className="ntf-stat__body">
      <p className="ntf-stat__label">{label}</p>
      <h3 className="ntf-stat__value">{value}</h3>
      <p className="ntf-stat__desc">{description}</p>
    </div>
  </div>
);

// =============================================
// MAIN COMPONENT
// =============================================

const audienceOptions = [
  {
    value: "all",
    label: "All users",
    description: "Requestors and caregivers",
    icon: UsersRound,
  },
  {
    value: "requestors",
    label: "Requestors",
    description: "All service requestors",
    icon: UserRound,
  },
  {
    value: "caregivers",
    label: "Caregivers",
    description: "All care providers",
    icon: Users,
  },
  {
    value: "user",
    label: "Specific user",
    description: "Choose an individual user",
    icon: Search,
  },
];

const Notifications = () => {
  // ===========================================
  // SEND FORM STATES
  // ===========================================

  const [audience, setAudience] = useState<Audience>("all");

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const [sendWhen, setSendWhen] = useState<"now" | "schedule">("now");

  const [scheduledAt, setScheduledAt] = useState("");

  const [selectedUser, setSelectedUser] =
    useState<NotificationUser | null>(null);

  const [userSearch, setUserSearch] = useState("");

  const [userRole, setUserRole] = useState<
    "" | "requestor" | "caregiver"
  >("");

  const [userResults, setUserResults] = useState<NotificationUser[]>([]);

  const [showUserResults, setShowUserResults] = useState(false);

  const [searchingUsers, setSearchingUsers] = useState(false);

  const [audienceCount, setAudienceCount] =
    useState<AudienceCount | null>(null);

  const [loadingCount, setLoadingCount] = useState(false);

  const [sending, setSending] = useState(false);

  // ===========================================
  // HISTORY STATES
  // ===========================================

  const [notifications, setNotifications] =
    useState<AdminNotification[]>([]);

  const [historyLoading, setHistoryLoading] = useState(true);

  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasMore: false,
  });

  const [filterStatus, setFilterStatus] = useState("");

  const [filterAudience, setFilterAudience] = useState("");

  const [historySearch, setHistorySearch] = useState("");

  const [debouncedHistorySearch, setDebouncedHistorySearch] =
    useState("");

  // ===========================================
  // DETAILS DRAWER
  // ===========================================

  const [selectedNotification, setSelectedNotification] =
    useState<AdminNotification | null>(null);

  const [showDetails, setShowDetails] = useState(false);

  const [detailsLoading, setDetailsLoading] = useState(false);

  // ===========================================
  // EDIT MODAL
  // ===========================================

  const [editingNotification, setEditingNotification] =
    useState<AdminNotification | null>(null);

  const [editTitle, setEditTitle] = useState("");

  const [editMessage, setEditMessage] = useState("");

  const [editScheduledAt, setEditScheduledAt] = useState("");

  const [savingEdit, setSavingEdit] = useState(false);

  // ===========================================
  // FILTER SEARCH DEBOUNCE
  // ===========================================

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedHistorySearch(historySearch);
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [historySearch]);

  // ===========================================
  // USER SEARCH DEBOUNCE
  // ===========================================

  useEffect(() => {
    if (audience !== "user" || selectedUser) {
      setUserResults([]);
      setSearchingUsers(false);
      return;
    }

    if (userSearch.trim().length < 2) {
      setUserResults([]);
      setSearchingUsers(false);
      return;
    }

    let active = true;

    const timer = window.setTimeout(async () => {
      try {
        setSearchingUsers(true);

        const response = await searchNotificationUsers(
          userSearch.trim(),
          userRole || undefined
        );

        if (!active) return;

        setUserResults(getUsersFromResponse(response));
        setShowUserResults(true);
      } catch (error) {
        if (active) {
          toast.error(getErrorMessage(error));
          setUserResults([]);
        }
      } finally {
        if (active) {
          setSearchingUsers(false);
        }
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [audience, userSearch, userRole, selectedUser]);

  // ===========================================
  // AUDIENCE COUNT
  // ===========================================

  useEffect(() => {
    if (audience === "user" && !selectedUser) {
      setAudienceCount(null);
      return;
    }

    let active = true;

    const loadCount = async () => {
      try {
        setLoadingCount(true);

        const response: any = await getNotificationAudienceCount(
          audience,
          audience === "user" ? selectedUser?._id : undefined
        );

        if (!active) return;

        setAudienceCount({
          recipients: Number(response?.recipients || 0),
          withDevices: Number(response?.withDevices || 0),
        });
      } catch (error) {
        if (active) {
          setAudienceCount(null);
          console.error("Audience count error:", error);
        }
      } finally {
        if (active) setLoadingCount(false);
      }
    };

    loadCount();

    return () => {
      active = false;
    };
  }, [audience, selectedUser]);

  // ===========================================
  // LOAD HISTORY
  // ===========================================

  const loadHistory = async () => {
    try {
      setHistoryLoading(true);

      const response: any = await getAdminNotifications({
        page,
        limit: 20,
        status: filterStatus || undefined,
        audience: filterAudience || undefined,
        search: debouncedHistorySearch || undefined,
      });

      setNotifications(response?.notifications || []);

      setPagination(
        response?.pagination || {
          page,
          limit: 20,
          total: 0,
          totalPages: 0,
          hasMore: false,
        }
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [page, filterStatus, filterAudience, debouncedHistorySearch]);

  // ===========================================
  // POLL GROUP NOTIFICATION
  // ===========================================

  const pollNotification = async (id: string) => {
    let attempts = 0;
    const maxAttempts = 120;

    while (attempts < maxAttempts) {
      await new Promise((resolve) =>
        window.setTimeout(resolve, 2500)
      );

      attempts++;

      try {
        const response: any = await getAdminNotificationById(id);

        const notification = getNotificationFromResponse(response);

        if (!notification?._id) continue;

        setNotifications((previous) =>
          previous.map((item) =>
            item._id === id ? notification : item
          )
        );

        if (
          notification.status === "sent" ||
          notification.status === "failed" ||
          notification.status === "cancelled"
        ) {
          if (notification.status === "sent") {
            toast.success(
              `Sent to ${formatNumber(
                notification.stats?.recipients
              )} users`
            );
          } else if (notification.status === "failed") {
            toast.error(
              notification.lastError || "Notification sending failed"
            );
          }

          loadHistory();
          return;
        }
      } catch (error) {
        console.error("Notification polling error:", error);
      }
    }

    toast.warning(
      "Sending is taking longer than expected. Check notification history."
    );

    loadHistory();
  };

  // ===========================================
  // SEND NOTIFICATION
  // ===========================================

  const handleSend = async () => {
    if (!title.trim()) {
      toast.error("Please enter notification title");
      return;
    }

    if (title.trim().length > 100) {
      toast.error("Title cannot exceed 100 characters");
      return;
    }

    if (!message.trim()) {
      toast.error("Please enter notification message");
      return;
    }

    if (message.trim().length > 1000) {
      toast.error("Message cannot exceed 1000 characters");
      return;
    }

    if (audience === "user" && !selectedUser) {
      toast.error("Please select a user");
      return;
    }

    if (sendWhen === "schedule") {
      if (!scheduledAt) {
        toast.error("Please select scheduled date and time");
        return;
      }

      const selectedDate = new Date(scheduledAt);

      if (!isValidDate(selectedDate)) {
        toast.error("Please select a valid date and time");
        return;
      }

      const minimumDate = new Date(Date.now() + 60 * 1000);
      const maximumDate = new Date(
        Date.now() + 90 * 24 * 60 * 60 * 1000
      );

      if (selectedDate < minimumDate) {
        toast.error(
          "Schedule must be at least 1 minute in the future"
        );
        return;
      }

      if (selectedDate > maximumDate) {
        toast.error(
          "Schedule cannot be more than 90 days ahead"
        );
        return;
      }
    }

    if (audience !== "user") {
      const count = formatNumber(
        audienceCount?.recipients
      );

      const confirmed = window.confirm(
        `Send "${title.trim()}" to ${count} users? This can't be undone.`
      );

      if (!confirmed) return;
    }

    const payload: NotificationPayload = {
      title: title.trim(),
      message: message.trim(),
      audience,
      ...(audience === "user" && selectedUser
        ? { userId: selectedUser._id }
        : {}),
      ...(sendWhen === "schedule"
        ? { scheduledAt: new Date(scheduledAt).toISOString() }
        : {}),
    };

    try {
      setSending(true);

      const response: any = await sendAdminNotification(payload);

      const notification = getNotificationFromResponse(response);

      if (sendWhen === "schedule") {
        toast.success("Notification scheduled successfully");
      } else if (audience === "user") {
        toast.success("Notification sent successfully");
      } else {
        toast.info("Sending notification in background...");
      }

      setTitle("");
      setMessage("");
      setScheduledAt("");
      setAudience("all");
      setSelectedUser(null);
      setUserSearch("");
      setSendWhen("now");
      setAudienceCount(null);

      loadHistory();

      if (
        response?.notification?.status === "sending" ||
        notification?.status === "sending"
      ) {
        if (notification?._id) {
          pollNotification(notification._id);
        }
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  };

  // ===========================================
  // OPEN DETAILS
  // ===========================================

  const openDetails = async (notification: AdminNotification) => {
    setShowDetails(true);
    setDetailsLoading(true);
    setSelectedNotification(notification);

    try {
      const response: any = await getAdminNotificationById(
        notification._id
      );

      const detail = getNotificationFromResponse(response);

      setSelectedNotification(detail);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDetailsLoading(false);
    }
  };

  // ===========================================
  // EDIT SCHEDULED NOTIFICATION
  // ===========================================

  const openEdit = (notification: AdminNotification) => {
    if (notification.status !== "scheduled") {
      toast.error("Only scheduled notifications can be edited");
      return;
    }

    setEditingNotification(notification);
    setEditTitle(notification.title);
    setEditMessage(notification.message);

    setEditScheduledAt(
      notification.scheduledAt
        ? getLocalDateTime(new Date(notification.scheduledAt))
        : ""
    );
  };

  const handleEditSave = async () => {
    if (!editingNotification) return;

    if (!editTitle.trim() || !editMessage.trim()) {
      toast.error("Title and message are required");
      return;
    }

    if (editTitle.trim().length > 100) {
      toast.error("Title cannot exceed 100 characters");
      return;
    }

    if (editMessage.trim().length > 1000) {
      toast.error("Message cannot exceed 1000 characters");
      return;
    }

    if (!editScheduledAt) {
      toast.error("Please select scheduled date and time");
      return;
    }

    const date = new Date(editScheduledAt);

    if (!isValidDate(date)) {
      toast.error("Please select a valid date and time");
      return;
    }

    if (date.getTime() < Date.now() + 60 * 1000) {
      toast.error("Schedule must be at least 1 minute in the future");
      return;
    }

    if (
      date.getTime() >
      Date.now() + 90 * 24 * 60 * 60 * 1000
    ) {
      toast.error("Schedule cannot exceed 90 days");
      return;
    }

    try {
      setSavingEdit(true);

      await updateAdminNotification(editingNotification._id, {
        title: editTitle.trim(),
        message: editMessage.trim(),
        scheduledAt: date.toISOString(),
      });

      toast.success("Scheduled notification updated");
      setEditingNotification(null);
      loadHistory();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingEdit(false);
    }
  };

  // ===========================================
  // CANCEL NOTIFICATION
  // ===========================================

  const handleCancel = async (notification: AdminNotification) => {
    if (notification.status !== "scheduled") return;

    const confirmed = window.confirm("Cancel this message?");

    if (!confirmed) return;

    try {
      await cancelAdminNotification(notification._id);

      toast.success("Notification cancelled");

      if (selectedNotification?._id === notification._id) {
        setShowDetails(false);
        setSelectedNotification(null);
      }

      loadHistory();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  // ===========================================
  // SELECT USER
  // ===========================================

  const handleSelectUser = (user: NotificationUser) => {
    setSelectedUser(user);
    setUserSearch("");
    setUserResults([]);
    setShowUserResults(false);
  };

  const handleAudienceChange = (value: Audience) => {
    setAudience(value);
    setSelectedUser(null);
    setUserSearch("");
    setUserResults([]);
    setShowUserResults(false);
  };

  // ===========================================
  // PAGINATION
  // ===========================================

  const canGoPrevious = page > 1;
  const canGoNext = pagination.hasMore;

  // ===========================================
  // SUMMARY
  // ===========================================

  const totalSent = useMemo(
    () => notifications.filter((item) => item.status === "sent").length,
    [notifications]
  );

  const totalScheduled = useMemo(
    () =>
      notifications.filter((item) => item.status === "scheduled").length,
    [notifications]
  );

  const totalSending = useMemo(
    () =>
      notifications.filter((item) => item.status === "sending").length,
    [notifications]
  );

  const previewDate = scheduledAt ? new Date(scheduledAt) : null;

  const previewTime =
    sendWhen === "schedule"
      ? previewDate && isValidDate(previewDate)
        ? previewDate.toLocaleString()
        : "Scheduled"
      : "now";

  // ===========================================
  // RENDER
  // ===========================================

  return (
    <div
      className="ntf-page"
      style={{
        marginLeft: "260px",
        marginTop: "70px",
        minHeight: "100vh",
        padding: "30px",
      }}
    >
      {/* PAGE HEADER */}

      <header className="ntf-header">
        <div className="ntf-header__main">
          <div className="ntf-header__icon">
            <Bell size={24} />
          </div>

          <div className="ntf-header__text">
            <h1 className="ntf-header__title">Notifications</h1>
            <p className="ntf-header__subtitle">
              Write, schedule and track every message sent across Senior
              America.
            </p>
          </div>
        </div>

        <div className="ntf-header__actions">
          <span className="ntf-live">
            <span className="ntf-live__dot" />
            Service online
          </span>

          <button
            type="button"
            onClick={loadHistory}
            disabled={historyLoading}
            className="ntf-btn ntf-btn--light"
          >
            <RefreshCw
              size={16}
              className={historyLoading ? "ntf-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </header>

      {/* SUMMARY CARDS */}

      <section className="ntf-stats">
        <SummaryCard
          label="Total notifications"
          value={formatNumber(pagination.total)}
          icon={Bell}
          tone="blue"
          description="All matching records"
        />

        <SummaryCard
          label="Sent on this page"
          value={formatNumber(totalSent)}
          icon={CheckCircle2}
          tone="green"
          description="Successfully delivered"
        />

        <SummaryCard
          label="Scheduled on this page"
          value={formatNumber(totalScheduled)}
          icon={CalendarClock}
          tone="violet"
          description="Waiting to be sent"
        />

        <SummaryCard
          label="Sending now"
          value={formatNumber(totalSending)}
          icon={Radio}
          tone="amber"
          description="Active deliveries"
        />
      </section>

      {/* COMPOSER */}

      <section className="ntf-composer">
        <div className="ntf-composer__head">
          <div className="ntf-composer__head-left">
            <div className="ntf-composer__head-icon">
              <Send size={19} />
            </div>

            <div>
              <h2 className="ntf-section-title">New notification</h2>
              <p className="ntf-section-sub">
                Delivered as a push message and saved to the in-app inbox.
              </p>
            </div>
          </div>
        </div>

        <div className="ntf-composer__body">
          {/* FORM */}

          <div className="ntf-form">
            {/* STEP 1 : AUDIENCE */}

            <div className="ntf-step">
              <div className="ntf-step__head">
                <span className="ntf-step__num">1</span>
                <h3 className="ntf-step__title">Who should receive it?</h3>
              </div>

              <div className="ntf-audience-grid">
                {audienceOptions.map((option) => {
                  const Icon = option.icon;
                  const active = audience === option.value;

                  return (
                    <button
                      type="button"
                      key={option.value}
                      onClick={() =>
                        handleAudienceChange(option.value as Audience)
                      }
                      className={`ntf-audience ${
                        active ? "is-active" : ""
                      }`}
                    >
                      <span className="ntf-audience__icon">
                        <Icon size={18} />
                      </span>

                      <span className="ntf-audience__text">
                        <span className="ntf-audience__label">
                          {option.label}
                        </span>
                        <span className="ntf-audience__desc">
                          {option.description}
                        </span>
                      </span>

                      <span className="ntf-audience__check">
                        {active && <CheckCircle2 size={18} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* USER SEARCH */}

              {audience === "user" && (
                <div className="ntf-user-search">
                  <label className="ntf-label">Find a user</label>

                  {selectedUser ? (
                    <div className="ntf-user-card">
                      <div className="ntf-user-card__avatar">
                        <UserRound size={20} />
                      </div>

                      <div className="ntf-user-card__info">
                        <p className="ntf-user-card__name">
                          {selectedUser.name}
                        </p>
                        <p className="ntf-user-card__meta">
                          {selectedUser.role} · {selectedUser.publicId}
                        </p>
                        <p className="ntf-user-card__meta">
                          {selectedUser.email}
                        </p>

                        {!selectedUser.hasDevice && (
                          <p className="ntf-user-card__warn">
                            No phone registered. In-app inbox only.
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUser(null);
                          setUserSearch("");
                        }}
                        className="ntf-icon-btn ntf-icon-btn--danger"
                        aria-label="Remove selected user"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="ntf-user-search__row">
                        <div className="ntf-input-wrap">
                          <Search size={17} className="ntf-input-wrap__icon" />

                          <input
                            type="text"
                            value={userSearch}
                            onChange={(e) => {
                              setUserSearch(e.target.value);
                              setShowUserResults(true);
                            }}
                            onFocus={() => setShowUserResults(true)}
                            placeholder="Search name, email, phone or ID..."
                            className="ntf-input ntf-input--icon"
                          />

                          {searchingUsers && (
                            <Loader2
                              size={16}
                              className="ntf-input-wrap__spinner ntf-spin"
                            />
                          )}
                        </div>

                        <select
                          value={userRole}
                          onChange={(e) =>
                            setUserRole(
                              e.target.value as
                                | ""
                                | "requestor"
                                | "caregiver"
                            )
                          }
                          className="ntf-select ntf-select--role"
                        >
                          <option value="">All roles</option>
                          <option value="requestor">Requestor</option>
                          <option value="caregiver">Caregiver</option>
                        </select>
                      </div>

                      {showUserResults && userSearch.trim().length >= 2 && (
                        <div className="ntf-dropdown">
                          {searchingUsers ? (
                            <div className="ntf-dropdown__state">
                              <Loader2 size={16} className="ntf-spin" />
                              Searching users...
                            </div>
                          ) : userResults.length > 0 ? (
                            userResults.map((user) => (
                              <button
                                key={user._id}
                                type="button"
                                onClick={() => handleSelectUser(user)}
                                className="ntf-dropdown__item"
                              >
                                <span className="ntf-dropdown__avatar">
                                  <UserRound size={17} />
                                </span>

                                <span className="ntf-dropdown__text">
                                  <span className="ntf-dropdown__name">
                                    {user.name}
                                  </span>
                                  <span className="ntf-dropdown__meta">
                                    {user.role} · {user.publicId} · {user.email}
                                  </span>

                                  {!user.hasDevice && (
                                    <span className="ntf-dropdown__warn">
                                      No phone registered. In-app inbox only.
                                    </span>
                                  )}
                                </span>

                                <ChevronRight
                                  size={16}
                                  className="ntf-dropdown__chevron"
                                />
                              </button>
                            ))
                          ) : (
                            <div className="ntf-dropdown__state">
                              No users found
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  <p className="ntf-hint">
                    Search by name, email, phone, public ID or user ID.
                  </p>
                </div>
              )}
            </div>

            {/* STEP 2 : CONTENT */}

            <div className="ntf-step">
              <div className="ntf-step__head">
                <span className="ntf-step__num">2</span>
                <h3 className="ntf-step__title">What do you want to say?</h3>
              </div>

              <div className="ntf-field">
                <div className="ntf-field__head">
                  <label className="ntf-label">Title</label>
                  <span
                    className={`ntf-counter ${
                      title.length >= 100 ? "is-limit" : ""
                    }`}
                  >
                    {title.length}/100
                  </span>
                </div>

                <input
                  type="text"
                  value={title}
                  maxLength={100}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Important service update"
                  className="ntf-input"
                />
              </div>

              <div className="ntf-field">
                <div className="ntf-field__head">
                  <label className="ntf-label">Message</label>
                  <span
                    className={`ntf-counter ${
                      message.length >= 1000 ? "is-limit" : ""
                    }`}
                  >
                    {message.length}/1000
                  </span>
                </div>

                <textarea
                  value={message}
                  maxLength={1000}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={5}
                  placeholder="Write a clear and helpful message..."
                  className="ntf-input ntf-textarea"
                />
              </div>
            </div>

            {/* STEP 3 : TIMING */}

            <div className="ntf-step">
              <div className="ntf-step__head">
                <span className="ntf-step__num">3</span>
                <h3 className="ntf-step__title">When should it go out?</h3>
              </div>

              <div className="ntf-segment">
                <button
                  type="button"
                  onClick={() => setSendWhen("now")}
                  className={`ntf-segment__btn ${
                    sendWhen === "now" ? "is-active" : ""
                  }`}
                >
                  <Send size={16} />
                  Send now
                </button>

                <button
                  type="button"
                  onClick={() => setSendWhen("schedule")}
                  className={`ntf-segment__btn ${
                    sendWhen === "schedule" ? "is-active" : ""
                  }`}
                >
                  <CalendarClock size={16} />
                  Schedule
                </button>
              </div>

              {sendWhen === "schedule" && (
                <div className="ntf-schedule-box">
                  <label className="ntf-label">Date and time</label>

                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    min={getMinimumScheduleTime()}
                    max={getMaximumScheduleTime()}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="ntf-input"
                  />

                  <p className="ntf-hint">
                    Time will be converted to UTC before sending. Scheduled
                    notifications may be sent up to approximately 1 minute
                    after the selected time.
                  </p>
                </div>
              )}
            </div>

            {/* AUDIENCE COUNT */}

            <div className="ntf-reach">
              <div className="ntf-reach__icon">
                <Users size={20} />
              </div>

              <div className="ntf-reach__body">
                <p className="ntf-reach__title">Audience reach</p>

                {loadingCount ? (
                  <div className="ntf-reach__loading">
                    <Loader2 size={15} className="ntf-spin" />
                    Calculating audience...
                  </div>
                ) : audience === "user" && !selectedUser ? (
                  <p className="ntf-reach__text">
                    Select a user to see the audience count.
                  </p>
                ) : audienceCount ? (
                  <>
                    <p className="ntf-reach__text">
                      Expected reach:{" "}
                      <strong className="ntf-reach__strong">
                        {formatNumber(audienceCount.recipients)} users
                      </strong>
                    </p>

                    <p className="ntf-reach__sub">
                      {formatNumber(audienceCount.withDevices)} users have
                      registered push-enabled devices.
                    </p>
                  </>
                ) : (
                  <p className="ntf-reach__text">
                    Audience count unavailable. Please refresh or try again.
                  </p>
                )}
              </div>
            </div>

            {/* SEND BUTTON */}

            <button
              type="button"
              onClick={handleSend}
              disabled={
                sending ||
                loadingCount ||
                (audience === "user" && !selectedUser) ||
                (audience === "user" && audienceCount?.recipients === 0)
              }
              className="ntf-btn ntf-btn--primary ntf-btn--block"
            >
              {sending ? (
                <>
                  <Loader2 size={18} className="ntf-spin" />
                  Processing...
                </>
              ) : sendWhen === "schedule" ? (
                <>
                  <CalendarClock size={18} />
                  Schedule notification
                </>
              ) : (
                <>
                  <Send size={18} />
                  Send notification
                </>
              )}
            </button>
          </div>

          {/* PREVIEW PANEL */}

          <aside className="ntf-preview">
            <div className="ntf-preview__head">
              <h3 className="ntf-preview__title">Live preview</h3>
              <p className="ntf-preview__sub">
                How it will look on a user's phone.
              </p>
            </div>

            <div className="ntf-phone">
              <div className="ntf-phone__notch" />

              <div className="ntf-phone__status">
                <span className="ntf-phone__clock">9:41</span>
                <span className="ntf-phone__icons">
                  <SignalHigh size={13} />
                  <Wifi size={13} />
                  <BatteryFull size={15} />
                </span>
              </div>

              <div className="ntf-phone__lock">
                <p className="ntf-phone__date">Lock screen</p>
              </div>

              <div className="ntf-push">
                <div className="ntf-push__top">
                  <span className="ntf-push__app">
                    <span className="ntf-push__logo">
                      <Bell size={11} />
                    </span>
                    Senior America
                  </span>
                  <span className="ntf-push__time">{previewTime}</span>
                </div>

                <h4 className="ntf-push__title">
                  {title || "Your notification title"}
                </h4>

                <p className="ntf-push__message">
                  {message ||
                    "Your message will appear here. Type a title and message to see the preview."}
                </p>
              </div>

              <div className="ntf-push ntf-push--ghost" />
            </div>

            <div className="ntf-channels">
              <div className="ntf-channel">
                <div className="ntf-channel__icon ntf-channel__icon--green">
                  <Smartphone size={18} />
                </div>
                <div className="ntf-channel__text">
                  <p className="ntf-channel__title">Push notification</p>
                  <p className="ntf-channel__desc">
                    Delivered to users with registered devices.
                  </p>
                </div>
              </div>

              <div className="ntf-channel">
                <div className="ntf-channel__icon ntf-channel__icon--blue">
                  <Inbox size={18} />
                </div>
                <div className="ntf-channel__text">
                  <p className="ntf-channel__title">In-app inbox</p>
                  <p className="ntf-channel__desc">
                    Also saved in the app notification inbox.
                  </p>
                </div>
              </div>
            </div>

            <div className="ntf-notice">
              <AlertCircle size={18} className="ntf-notice__icon" />
              <p className="ntf-notice__text">
                Group notifications cannot be undone after sending. Scheduled
                notifications can be edited or cancelled before sending
                starts.
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* NOTIFICATION HISTORY */}

      <section className="ntf-history">
        <div className="ntf-history__head">
          <div className="ntf-history__head-left">
            <div className="ntf-history__head-icon">
              <Inbox size={20} />
            </div>

            <div>
              <h2 className="ntf-section-title">History</h2>
              <p className="ntf-section-sub">
                View, track and manage previously created notifications.
              </p>
            </div>
          </div>

          <div className="ntf-records">
            {formatNumber(pagination.total)} records
          </div>
        </div>

        {/* FILTERS */}

        <div className="ntf-filters">
          <div className="ntf-input-wrap">
            <Search size={16} className="ntf-input-wrap__icon" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search title or message..."
              className="ntf-input ntf-input--icon"
            />
          </div>

          <div className="ntf-input-wrap">
            <Filter size={15} className="ntf-input-wrap__icon" />
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="ntf-select ntf-select--icon"
            >
              <option value="">All statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="sending">Sending</option>
              <option value="sent">Sent</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <select
            value={filterAudience}
            onChange={(e) => {
              setFilterAudience(e.target.value);
              setPage(1);
            }}
            className="ntf-select"
          >
            <option value="">All audiences</option>
            <option value="all">All users</option>
            <option value="requestors">All requestors</option>
            <option value="caregivers">All caregivers</option>
            <option value="user">One user</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setFilterStatus("");
              setFilterAudience("");
              setHistorySearch("");
              setPage(1);
            }}
            className="ntf-btn ntf-btn--ghost"
          >
            Clear filters
          </button>
        </div>

        {/* TABLE */}

        <div className="ntf-table-wrap">
          <table className="ntf-table">
            <thead className="ntf-table__head">
              <tr>
                <th>Notification</th>
                <th>Message</th>
                <th>Sent to</th>
                <th>Status</th>
                <th>When</th>
                <th>Delivered</th>
                <th>Push</th>
                <th>Created by</th>
                <th className="ntf-th--center">Actions</th>
              </tr>
            </thead>

            <tbody className="ntf-table__body">
              {historyLoading ? (
                <tr>
                  <td colSpan={9} className="ntf-table__state">
                    <Loader2 size={28} className="ntf-spin ntf-state__icon" />
                    <p className="ntf-state__text">
                      Loading notification history...
                    </p>
                  </td>
                </tr>
              ) : notifications.length === 0 ? (
                <tr>
                  <td colSpan={9} className="ntf-table__state">
                    <div className="ntf-empty__icon">
                      <Bell size={24} />
                    </div>
                    <p className="ntf-empty__title">No notifications found</p>
                    <p className="ntf-empty__text">
                      Change your filters or create a new notification above.
                    </p>
                  </td>
                </tr>
              ) : (
                notifications.map((item) => {
                  const when =
                    item.status === "sent" ? item.sentAt : item.scheduledAt;

                  return (
                    <tr key={item._id} className="ntf-row">
                      <td className="ntf-cell ntf-cell--title">
                        <button
                          type="button"
                          onClick={() => openDetails(item)}
                          className="ntf-link"
                        >
                          {item.title}
                        </button>
                      </td>

                      <td className="ntf-cell ntf-cell--message">
                        <p className="ntf-cell__clamp">{item.message}</p>
                      </td>

                      <td className="ntf-cell">
                        <span className="ntf-audience-chip">
                          {getAudienceLabel(item.audience, item.targetUser)}
                        </span>
                      </td>

                      <td className="ntf-cell">
                        <StatusBadge status={item.status} />
                      </td>

                      <td className="ntf-cell ntf-cell--muted">
                        {formatDate(when)}
                      </td>

                      <td className="ntf-cell">
                        <p className="ntf-delivered">
                          {formatNumber(item.stats?.inboxDelivered)}
                          <span className="ntf-delivered__sep">/</span>
                          {formatNumber(item.stats?.recipients)}
                        </p>
                      </td>

                      <td className="ntf-cell">
                        <div className="ntf-push-stat">
                          <span className="ntf-push-stat__ok">
                            {formatNumber(item.stats?.pushSuccess)} ok
                          </span>
                          <span className="ntf-push-stat__sep">|</span>
                          <span className="ntf-push-stat__fail">
                            {formatNumber(item.stats?.pushFailed)} failed
                          </span>
                        </div>
                      </td>

                      <td className="ntf-cell ntf-cell--muted">
                        {item.createdBy?.name || "—"}
                      </td>

                      <td className="ntf-cell">
                        <div className="ntf-actions">
                          <button
                            type="button"
                            title="View details"
                            aria-label="View notification details"
                            onClick={() => openDetails(item)}
                            className="ntf-icon-btn ntf-icon-btn--view"
                          >
                            <Eye size={16} />
                          </button>

                          {item.status === "scheduled" && (
                            <>
                              <button
                                type="button"
                                title="Edit"
                                aria-label="Edit scheduled notification"
                                onClick={() => openEdit(item)}
                                className="ntf-icon-btn ntf-icon-btn--edit"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                title="Cancel"
                                aria-label="Cancel scheduled notification"
                                onClick={() => handleCancel(item)}
                                className="ntf-icon-btn ntf-icon-btn--danger"
                              >
                                <X size={16} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}

        <div className="ntf-pagination">
          <p className="ntf-pagination__info">
            Showing{" "}
            <strong className="ntf-pagination__strong">
              {pagination.total === 0
                ? 0
                : (page - 1) * pagination.limit + 1}
            </strong>
            {" - "}
            <strong className="ntf-pagination__strong">
              {Math.min(page * pagination.limit, pagination.total)}
            </strong>
            {" of "}
            <strong className="ntf-pagination__strong">
              {formatNumber(pagination.total)}
            </strong>
          </p>

          <div className="ntf-pagination__controls">
            <button
              type="button"
              disabled={!canGoPrevious || historyLoading}
              onClick={() => setPage((previous) => previous - 1)}
              className="ntf-btn ntf-btn--ghost ntf-btn--sm"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <span className="ntf-pagination__page">{page}</span>

            <button
              type="button"
              disabled={!canGoNext || historyLoading}
              onClick={() => setPage((previous) => previous + 1)}
              className="ntf-btn ntf-btn--ghost ntf-btn--sm"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* DETAILS DRAWER */}

      {showDetails && (
        <div className="ntf-overlay ntf-overlay--drawer">
          <button
            type="button"
            aria-label="Close notification details"
            className="ntf-overlay__backdrop"
            onClick={() => setShowDetails(false)}
          />

          <div className="ntf-drawer">
            {/* HEADER */}

            <div className="ntf-drawer__head">
              <div>
                <h2 className="ntf-drawer__title">Notification details</h2>
                <p className="ntf-drawer__sub">
                  Complete notification information
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className="ntf-icon-btn"
                aria-label="Close details"
              >
                <X size={19} />
              </button>
            </div>

            {/* BODY */}

            <div className="ntf-drawer__body">
              {detailsLoading ? (
                <div className="ntf-drawer__state">
                  <Loader2 size={28} className="ntf-spin ntf-state__icon" />
                  <p className="ntf-state__text">Loading details...</p>
                </div>
              ) : selectedNotification ? (
                <>
                  {/* TITLE AND MESSAGE */}

                  <div className="ntf-detail-message">
                    <div className="ntf-detail-message__top">
                      <span className="ntf-detail-message__tag">Message</span>
                      <StatusBadge status={selectedNotification.status} />
                    </div>

                    <h3 className="ntf-detail-message__title">
                      {selectedNotification.title}
                    </h3>

                    <p className="ntf-detail-message__text">
                      {selectedNotification.message}
                    </p>
                  </div>

                  {/* AUDIENCE */}

                  <div className="ntf-detail-block">
                    <h3 className="ntf-detail-block__title">
                      <Users size={16} />
                      Audience
                    </h3>

                    <div className="ntf-detail-box">
                      <p className="ntf-detail-box__label">Sent to</p>

                      <p className="ntf-detail-box__value">
                        {getAudienceLabel(
                          selectedNotification.audience,
                          selectedNotification.targetUser
                        )}
                      </p>

                      {selectedNotification.targetUser && (
                        <div className="ntf-detail-box__list">
                          <p className="ntf-detail-box__row">
                            <strong>Name:</strong>{" "}
                            {selectedNotification.targetUser.name}
                          </p>
                          <p className="ntf-detail-box__row">
                            <strong>Email:</strong>{" "}
                            {selectedNotification.targetUser.email || "—"}
                          </p>
                          <p className="ntf-detail-box__row">
                            <strong>Phone:</strong>{" "}
                            {selectedNotification.targetUser.phone || "—"}
                          </p>
                          <p className="ntf-detail-box__row">
                            <strong>Public ID:</strong>{" "}
                            {selectedNotification.targetUser.publicId || "—"}
                          </p>
                          <p className="ntf-detail-box__row">
                            <strong>Role:</strong>{" "}
                            {selectedNotification.targetUser.role || "—"}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* DELIVERY STATS */}

                  <div className="ntf-detail-block">
                    <h3 className="ntf-detail-block__title">
                      <Radio size={16} />
                      Delivery statistics
                    </h3>

                    <div className="ntf-detail-stats">
                      {[
                        {
                          label: "Recipients",
                          value: selectedNotification.stats?.recipients,
                          icon: Users,
                          tone: "blue",
                        },
                        {
                          label: "Inbox delivered",
                          value: selectedNotification.stats?.inboxDelivered,
                          icon: Inbox,
                          tone: "green",
                        },
                        {
                          label: "Push users",
                          value: selectedNotification.stats?.pushUsers,
                          icon: Smartphone,
                          tone: "violet",
                        },
                        {
                          label: "Push success",
                          value: selectedNotification.stats?.pushSuccess,
                          icon: CheckCircle2,
                          tone: "green",
                        },
                        {
                          label: "Push failed",
                          value: selectedNotification.stats?.pushFailed,
                          icon: AlertCircle,
                          tone: "red",
                        },
                      ].map((stat) => {
                        const Icon = stat.icon;

                        return (
                          <div
                            key={stat.label}
                            className="ntf-detail-stat"
                          >
                            <div className="ntf-detail-stat__top">
                              <p className="ntf-detail-stat__label">
                                {stat.label}
                              </p>
                              <span
                                className={`ntf-detail-stat__icon ntf-detail-stat__icon--${stat.tone}`}
                              >
                                <Icon size={15} />
                              </span>
                            </div>

                            <p className="ntf-detail-stat__value">
                              {formatNumber(stat.value)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ERROR */}

                  {selectedNotification.lastError && (
                    <div className="ntf-error-box">
                      <div className="ntf-error-box__title">
                        <AlertCircle size={17} />
                        Last error
                      </div>
                      <p className="ntf-error-box__text">
                        {selectedNotification.lastError}
                      </p>
                    </div>
                  )}

                  {/* CREATED BY */}

                  <div className="ntf-detail-block">
                    <h3 className="ntf-detail-block__title">
                      <UserRound size={16} />
                      Created by
                    </h3>

                    <div className="ntf-detail-box">
                      <p className="ntf-detail-box__value">
                        {selectedNotification.createdBy?.name || "—"}
                      </p>
                      <p className="ntf-detail-box__label">
                        {selectedNotification.createdBy?.email || "—"}
                      </p>
                    </div>
                  </div>

                  {/* TIMELINE */}

                  <div className="ntf-detail-block">
                    <h3 className="ntf-detail-block__title">
                      <CalendarDays size={16} />
                      Timeline
                    </h3>

                    <div className="ntf-timeline">
                      {[
                        {
                          label: "Created",
                          value: selectedNotification.createdAt,
                        },
                        {
                          label: "Scheduled for",
                          value: selectedNotification.scheduledAt,
                        },
                        {
                          label: "Sending started",
                          value: selectedNotification.sendStartedAt,
                        },
                        {
                          label: "Sent",
                          value: selectedNotification.sentAt,
                        },
                        {
                          label: "Cancelled",
                          value: selectedNotification.cancelledAt,
                        },
                        {
                          label: "Last updated",
                          value: selectedNotification.updatedAt,
                        },
                      ].map((time) => (
                        <div
                          key={time.label}
                          className={`ntf-timeline__item ${
                            time.value ? "is-done" : ""
                          }`}
                        >
                          <span className="ntf-timeline__dot" />
                          <span className="ntf-timeline__label">
                            {time.label}
                          </span>
                          <span className="ntf-timeline__value">
                            {formatDate(time.value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="ntf-drawer__state">
                  Notification details unavailable.
                </p>
              )}
            </div>

            {/* FOOTER */}

            {selectedNotification?.status === "scheduled" && (
              <div className="ntf-drawer__foot">
                <button
                  type="button"
                  onClick={() => {
                    setShowDetails(false);
                    openEdit(selectedNotification);
                  }}
                  className="ntf-btn ntf-btn--primary ntf-btn--flex"
                >
                  <Pencil size={16} />
                  Edit notification
                </button>

                <button
                  type="button"
                  onClick={() => handleCancel(selectedNotification)}
                  className="ntf-btn ntf-btn--danger ntf-btn--flex"
                >
                  <X size={16} />
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* EDIT MODAL */}

      {editingNotification && (
        <div className="ntf-overlay ntf-overlay--modal">
          <div className="ntf-modal">
            <div className="ntf-modal__head">
              <div>
                <h2 className="ntf-modal__title">Edit notification</h2>
                <p className="ntf-modal__sub">
                  Update this message before sending starts.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingNotification(null)}
                className="ntf-icon-btn"
                aria-label="Close edit modal"
              >
                <X size={19} />
              </button>
            </div>

            <div className="ntf-modal__body">
              <div className="ntf-field">
                <div className="ntf-field__head">
                  <label className="ntf-label">Title</label>
                  <span className="ntf-counter">{editTitle.length}/100</span>
                </div>

                <input
                  type="text"
                  maxLength={100}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="ntf-input"
                />
              </div>

              <div className="ntf-field">
                <div className="ntf-field__head">
                  <label className="ntf-label">Message</label>
                  <span className="ntf-counter">
                    {editMessage.length}/1000
                  </span>
                </div>

                <textarea
                  rows={5}
                  maxLength={1000}
                  value={editMessage}
                  onChange={(e) => setEditMessage(e.target.value)}
                  className="ntf-input ntf-textarea"
                />
              </div>

              <div className="ntf-field">
                <label className="ntf-label">Scheduled date and time</label>

                <input
                  type="datetime-local"
                  value={editScheduledAt}
                  min={getMinimumScheduleTime()}
                  max={getMaximumScheduleTime()}
                  onChange={(e) => setEditScheduledAt(e.target.value)}
                  className="ntf-input"
                />

                <p className="ntf-hint">
                  Local time will be converted to UTC before updating.
                </p>
              </div>

              <div className="ntf-info-box">
                Audience cannot be changed here. To change the audience,
                cancel this scheduled notification and create a new one.
              </div>

              <div className="ntf-modal__foot">
                <button
                  type="button"
                  onClick={() => setEditingNotification(null)}
                  disabled={savingEdit}
                  className="ntf-btn ntf-btn--ghost ntf-btn--flex"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={handleEditSave}
                  disabled={savingEdit}
                  className="ntf-btn ntf-btn--primary ntf-btn--flex"
                >
                  {savingEdit ? (
                    <>
                      <Loader2 size={16} className="ntf-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      Save changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notifications;