
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import "../css/paymentstyle.css";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Eye,
  RefreshCw,
  ReceiptText,
  CheckCircle2,
  Clock3,
  XCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  CreditCard,
  RotateCcw,
  Wallet,
  X,
  Send,
  AlertTriangle,
} from "lucide-react";
import { toast } from "react-toastify";

import {
  paymentReceiptService,
  type PaymentReceipt,
  type CaregiverPayoutReceipt,
} from "../service/paymentReceiptService";

const PAGE_SIZE = 20;

type ReceiptTab = "requester" | "caregiver" | "holds";
type ActionType = "refund" | "caregiver" | null;

const formatCurrency = (
  amount?: number,
  currency = "USD"
) => {
  const value = Number(amount ?? 0);

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(value);
};

const formatDate = (date?: string | null) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getRequesterName = (user?: PaymentReceipt["user"]) => {
  if (!user) return "—";

  if (typeof user === "string") return user;

  return (
    user.name ||
    `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
    user.email ||
    "—"
  );
};

const getTransactionId = (payment: PaymentReceipt) => {
  return (
    payment.transactionId ||
    payment.paymentGateway?.transactionId ||
    payment.paymentGateway?.paymentIntentId ||
    payment.paymentIntentId ||
    "—"
  );
};

const getAmount = (payment: PaymentReceipt) => {
  return Number(payment.totalAmount ?? payment.amount ?? 0);
};

const getCaregiverName = (receipt: CaregiverPayoutReceipt) => {
  return receipt.caregiver?.name || receipt.caregiver?.email || "—";
};

const getCaregiverReceiptNumber = (
  receipt: CaregiverPayoutReceipt
) => {
  return receipt._id
    ? `PAYOUT-${receipt._id.slice(-8).toUpperCase()}`
    : "—";
};

const getBookingId = (payment: PaymentReceipt): string => {
  const booking = payment.booking;

  if (!booking) return "";

  if (typeof booking === "string") return booking;

  return booking._id || "";
};

const getServiceId = (payment: PaymentReceipt): string => {
  const booking = payment.booking;

  if (!booking || typeof booking === "string") return "—";

  return booking.publicServiceId || booking._id || "—";
};

const isWeeklyBooking = (payment: PaymentReceipt): boolean => {
  const booking = payment.booking;

  if (!booking || typeof booking === "string") return false;

  return Boolean(
    booking.isMultiDaySeries ||
      booking.repeatDaily ||
      booking.planPayment ||
      booking.isMultiDayPlan
  );
};

const isAuthorized = (payment: PaymentReceipt): boolean => {
  return ["authorized", "held"].includes(
    String(payment.status || "").toLowerCase()
  );
};

const PaymentReceipts: React.FC = () => {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] =
    useState<ReceiptTab>("requester");

  const [payments, setPayments] = useState<PaymentReceipt[]>([]);
  const [caregiverReceipts, setCaregiverReceipts] = useState<
    CaregiverPayoutReceipt[]
  >([]);

  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Action modal state
  const [actionType, setActionType] = useState<ActionType>(null);
  const [selectedPayment, setSelectedPayment] =
    useState<PaymentReceipt | null>(null);

  const [reason, setReason] = useState("");
  const [visitId, setVisitId] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const resetActionModal = () => {
    if (actionLoading) return;

    setActionType(null);
    setSelectedPayment(null);
    setReason("");
    setVisitId("");
  };

  // Load requester receipts
  const loadRequesterReceipts = useCallback(async () => {
    try {
      setLoading(true);

      const result = await paymentReceiptService.getReceipts({
        page,
        limit: PAGE_SIZE,
        status,
        search,
        startDate,
        endDate,
      });

      setPayments(result.payments);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(result.pagination.totalPages, 1));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load requester payment receipts."
      );
    } finally {
      setLoading(false);
    }
  }, [page, status, search, startDate, endDate]);

  // Load authorized payments
  const loadPaymentsOnHold = useCallback(async () => {
    try {
      setLoading(true);

      const result = await paymentReceiptService.getPaymentsOnHold({
        page,
        limit: PAGE_SIZE,
        search,
        startDate,
        endDate,
      });

      setPayments(result.payments);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(result.pagination.totalPages, 1));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load payments on hold."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, startDate, endDate]);

  // Load caregiver payout receipts
  const loadCaregiverReceipts = useCallback(async () => {
    try {
      setLoading(true);

      const result =
        await paymentReceiptService.getCaregiverPayoutReceipts({
          page,
          limit: PAGE_SIZE,
          search,
          startDate,
          endDate,
        });

      setCaregiverReceipts(result.receipts);
      setTotal(result.pagination.totalReceipts);
      setTotalPages(Math.max(result.pagination.totalPages, 1));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load caregiver payout receipts."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, startDate, endDate]);

  // Load data according to selected tab
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (activeTab === "requester") {
        loadRequesterReceipts();
      } else if (activeTab === "caregiver") {
        loadCaregiverReceipts();
      } else {
        loadPaymentsOnHold();
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    activeTab,
    loadRequesterReceipts,
    loadCaregiverReceipts,
    loadPaymentsOnHold,
  ]);

  const pageStats = useMemo(() => {
    if (activeTab === "caregiver") {
      return {
        completed: caregiverReceipts.filter(
          (item) => String(item.status).toLowerCase() === "paid"
        ).length,
        pending: 0,
        failed: 0,
      };
    }

    return {
      completed: payments.filter((item) =>
        ["completed", "succeeded", "paid"].includes(
          String(item.status).toLowerCase()
        )
      ).length,

      pending: payments.filter((item) =>
        ["pending", "processing", "authorized", "held"].includes(
          String(item.status).toLowerCase()
        )
      ).length,

      failed: payments.filter((item) =>
        ["failed", "cancelled", "canceled"].includes(
          String(item.status).toLowerCase()
        )
      ).length,
    };
  }, [activeTab, payments, caregiverReceipts]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const handleTabChange = (tab: ReceiptTab) => {
    if (tab === activeTab) return;

    setActiveTab(tab);
    setSearch("");
    setStatus("all");
    setStartDate("");
    setEndDate("");
    setPage(1);
    setTotal(0);
    setTotalPages(1);
  };

  const openRequesterDetails = (payment: PaymentReceipt) => {
    navigate(`/payment-receipts/${payment._id}`);
  };

  const openCaregiverDetails = (
    receipt: CaregiverPayoutReceipt
  ) => {
    navigate(`/caregiver-payout-receipts/${receipt._id}`, {
      state: { receipt },
    });
  };

  const handleRefresh = () => {
    if (activeTab === "requester") {
      loadRequesterReceipts();
    } else if (activeTab === "caregiver") {
      loadCaregiverReceipts();
    } else {
      loadPaymentsOnHold();
    }
  };

  const openActionModal = (
    type: Exclude<ActionType, null>,
    payment: PaymentReceipt
  ) => {
    if (!getBookingId(payment)) {
      toast.error("Booking ID is not available for this payment.");
      return;
    }

    if (!isAuthorized(payment)) {
      toast.error("This payment is not currently on hold.");
      return;
    }

    setSelectedPayment(payment);
    setActionType(type);
    setReason("");
    setVisitId("");
  };

  const handleConfirmAction = async () => {
    if (!selectedPayment || !actionType) return;

    const bookingId = getBookingId(selectedPayment);

    if (!bookingId) {
      toast.error("Booking ID is missing.");
      return;
    }

    if (actionType === "refund" && !reason.trim()) {
      toast.error("Please enter a reason for the refund.");
      return;
    }

    if (
      actionType === "caregiver" &&
      isWeeklyBooking(selectedPayment) &&
      !visitId.trim()
    ) {
      toast.error("Please enter the Visit ID for this weekly plan.");
      return;
    }

    try {
      setActionLoading(true);

      if (actionType === "refund") {
        await paymentReceiptService.refundBooking(
          bookingId,
          reason
        );

        toast.success(
          "Full refund request has been successfully processed."
        );
      } else {
        await paymentReceiptService.sendPaymentToCaregiver(
          bookingId,
          visitId.trim() || undefined
        );

        toast.success(
          "Booking completion request has been successfully submitted."
        );
      }

      setActionType(null);
      setSelectedPayment(null);
      setReason("");
      setVisitId("");

      // Refresh authorized list after action
      await loadPaymentsOnHold();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to complete this action."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const firstRecord = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRecord = Math.min(page * PAGE_SIZE, total);

  const currentRecords =
    activeTab === "caregiver" ? caregiverReceipts : payments;

  return (
    <div
      className="payment-receipts-page"
      style={{
        marginLeft: "208px",
        marginTop: "70px",
        minHeight: "100vh",
        background: "#F3F6FB",
        padding: "8px",
      }}
    >
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* HEADER */}
        <div className="receipt-header flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-[#3975A5]">
              <CreditCard size={16} />
              Payment Management
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleTabChange("requester")}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  activeTab === "requester"
                    ? "bg-[#14344A]  shadow-md"
                    : "bg-white text-[#14344A] hover:bg-blue-50"
                }`}
              >
                <ReceiptText size={18} />
                Requester Receipts
              </button>

              <button
                type="button"
                onClick={() => handleTabChange("caregiver")}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  activeTab === "caregiver"
                    ? "bg-[#14344A]  shadow-md"
                    : "bg-white text-[#14344A] hover:bg-blue-50"
                }`}
              >
                <CreditCard size={18} />
                Caregiver Receipts
              </button>

              <button
                type="button"
                onClick={() => handleTabChange("holds")}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  activeTab === "holds"
                    ? "bg-[#14344A]  shadow-md"
                    : "bg-white text-[#14344A] hover:bg-blue-50"
                }`}
              >
                <Clock3 size={18} />
                Payments on Hold
              </button>
            </div>
          </div>

          <button
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14344A] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4D6C] disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* SUMMARY CARDS */}
        <div className="receipt-stats-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="receipt-stat-card rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
            <div className="card-div">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  {activeTab === "holds" ? "Payments on Hold" : "Total Receipts"}
                </p>
                <h2 className="mt-2 text-2xl font-bold text-[#14344A]">
                  {total}
                </h2>
              </div>
              <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <ReceiptText size={23} />
              </div>
            </div>
          </div>

          <div className="receipt-stat-card rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
            <div className="card-div">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  {activeTab === "caregiver" ? "Paid Payouts" : "Completed"}
                </p>
                <h2 className="mt-2 text-2xl font-bold text-green-700">
                  {pageStats.completed}
                </h2>
              </div>
              <div className="rounded-xl bg-green-50 p-3 text-green-700">
                <CheckCircle2 size={23} />
              </div>
            </div>
          </div>

          <div className="receipt-stat-card rounded-2xl border border-yellow-100 bg-white p-5 shadow-sm">
            <div className="card-div">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  Pending / Held
                </p>
                <h2 className="mt-2 text-2xl font-bold text-yellow-700">
                  {pageStats.pending}
                </h2>
              </div>
              <div className="rounded-xl bg-yellow-50 p-3 text-yellow-700">
                <Clock3 size={23} />
              </div>
            </div>
          </div>

          <div className="receipt-stat-card rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
            <div className="card-div">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  Failed / Cancelled
                </p>
                <h2 className="mt-2 text-2xl font-bold text-red-700">
                  {pageStats.failed}
                </h2>
              </div>
              <div className="rounded-xl bg-red-50 p-3 text-red-700">
                <XCircle size={23} />
              </div>
            </div>
          </div>
        </div>

       

        {/* FILTERS */}
        <div className="receipt-filter-card rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="receipt-filter-title mb-4 flex items-center gap-2 text-[#14344A]">
            <Filter size={18} />
            <h3 className="font-semibold">Search & Filters</h3>
          </div>

          <div
            className={`grid grid-cols-1 gap-3 d-flex  ${
              activeTab === "requester"
                ? "md:grid-cols-2 xl:grid-cols-4"
                : "md:grid-cols-2 xl:grid-cols-3"
            }`}
          >
            <div className="relative search-input">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder={
                  activeTab === "caregiver"
                    ? "Search caregiver, email, service ID, transaction ID..."
                    : "Search requester, email, transaction ID..."
                }
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#3975A5] focus:bg-white"
              />
            </div>

            {activeTab === "requester" && (
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#3975A5]"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="authorized">Authorized</option>
                <option value="held">Held</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
                <option value="cancelled">Cancelled</option>
              </select>
            )}

            <div className="relative date-input">
              <CalendarDays
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-3 text-sm outline-none focus:border-[#3975A5]"
                aria-label="Start date"
              />
            </div>

            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#3975A5]"
              aria-label="End date"
            />
          </div>

          <div className="mt-4 flex justify-end">
            <button
              onClick={resetFilters}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-[#3975A5] transition hover:bg-blue-50"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {/* TABLE */}
        <div className="receipt-table-card overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="receipt-table-heading flex flex-col justify-between gap-2 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-bold text-[#14344A]">
                {activeTab === "requester"
                  ? "Requester Receipt Records"
                  : activeTab === "caregiver"
                  ? "Caregiver Payout Receipt Records"
                  : "Authorized Payments on Hold"}
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                Showing {firstRecord}–{lastRecord} of {total} records
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead className="bg-[#F7F9FC]">
                <tr className="text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-5 py-4 font-semibold">
                    {activeTab === "caregiver"
                      ? "Payout Receipt"
                      : "Receipt Number"}
                  </th>

                  <th className="px-5 py-4 font-semibold">Service ID</th>

                  <th className="px-5 py-4 font-semibold">
                    {activeTab === "caregiver" ? "Caregiver" : "Requester"}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    Transaction ID
                  </th>

                  <th className="px-5 py-4 font-semibold">Amount</th>

                  <th className="px-5 py-4 font-semibold">
                    {activeTab === "caregiver" ? "Paid Date" : "Payment Date"}
                  </th>

                  <th className="px-5 py-4 font-semibold">Status</th>

                  <th className="px-5 py-4 text-center font-semibold">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
  {loading ? (
    <tr>
      <td colSpan={8} className="px-5 py-16 text-center">
        <RefreshCw size={25} className="mx-auto animate-spin text-[#3975A5]" />
        <p className="mt-3 text-sm text-gray-500">Loading payment records...</p>
      </td>
    </tr>
  ) : currentRecords.length === 0 ? (
    <tr>
      <td colSpan={8} className="px-5 py-16 text-center">
        <ReceiptText size={35} className="mx-auto text-gray-300" />
        <p className="mt-3 font-semibold text-gray-600">No payment records found</p>
        <p className="mt-1 text-sm text-gray-400">Try changing your search or filters.</p>
      </td>
    </tr>
  ) : activeTab === "caregiver" ? (
    caregiverReceipts.map((receipt) => (
      <tr key={receipt._id} className="transition hover:bg-blue-50/40">
        <td className="px-5 py-4">
          <p className="font-semibold text-[#14344A]">{getCaregiverReceiptNumber(receipt)}</p>
          <p className="mt-1 text-xs capitalize text-gray-400">
            {receipt.payoutType || receipt.sourceType || "Payout"}
          </p>
        </td>
        <td className="px-5 py-4">
          <p className="font-semibold text-[#14344A]">{receipt.booking?.publicServiceId || "—"}</p>
          {receipt.booking?.serviceName && (
            <p className="mt-1 text-xs text-gray-400">{receipt.booking.serviceName}</p>
          )}
        </td>
        <td className="px-5 py-4">
          <p className="font-medium text-gray-800">{getCaregiverName(receipt)}</p>
          {receipt.caregiver?.email && (
            <p className="mt-1 text-xs text-gray-400">{receipt.caregiver.email}</p>
          )}
        </td>
        <td className="px-5 py-4">
          <span className="font-mono text-xs text-gray-600">{receipt.transactionId || "—"}</span>
        </td>
        <td className="px-5 py-4 font-semibold text-[#14344A]">
          {formatCurrency(receipt.amount, "USD")}
        </td>
        <td className="px-5 py-4 text-sm text-gray-600">{formatDate(receipt.paidAt)}</td>
        <td className="px-5 py-4">
          <span className={`receipt-status-badge ${receipt.status?.toLowerCase() || "default"}`}>
            {receipt.status || "—"}
          </span>
        </td>
        <td className="px-5 py-4 text-center">
          <button
            onClick={() => openCaregiverDetails(receipt)}
            style={
              ["completed", "succeeded", "paid"].includes(String(receipt.status).toLowerCase())
                ? undefined
                : { display: "none" }
            }
            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-[#24618B] transition hover:bg-[#14344A] hover:text-white"
          >
            <Eye size={15} />
            View
          </button>
        </td>
      </tr>
    ))
  ) : (
    payments.map((payment) => (
      <tr key={payment._id} className="transition hover:bg-blue-50/40">
        <td className="px-5 py-4">
          <p className="font-semibold text-[#14344A]">
            {payment.receiptNumber ||
              (typeof payment.receipt?.receiptNumber === "string"
                ? payment.receipt.receiptNumber
                : "—")}
          </p>
        </td>
        <td className="px-5 py-4">
          <p className="font-semibold text-[#14344A]">{getServiceId(payment)}</p>
        </td>
        <td className="px-5 py-4">
          <p className="font-medium text-gray-800">{getRequesterName(payment.user)}</p>
          {typeof payment.user === "object" && payment.user?.email && (
            <p className="mt-1 text-xs text-gray-400">{payment.user.email}</p>
          )}
        </td>
        <td className="px-5 py-4">
          <span className="font-mono text-xs text-gray-600">{getTransactionId(payment)}</span>
        </td>
        <td className="px-5 py-4 font-semibold text-[#14344A]">
          {formatCurrency(getAmount(payment), payment.currency || "USD")}
        </td>
        <td className="px-5 py-4 text-sm text-gray-600">{formatDate(payment.createdAt)}</td>
        <td className="px-5 py-4">
          <span className={`receipt-status-badge ${payment.status?.toLowerCase() || "default"}`}>
            {payment.status || "—"}
          </span>
        </td>
        <td className="px-5 py-4 text-center">
          <div className="flex flex-wrap justify-center gap-2">
            <button
              onClick={() => openRequesterDetails(payment)}
              title="View payment details"
              style={
                ["completed", "succeeded", "paid"].includes(String(payment.status).toLowerCase())
                  ? undefined
                  : { display: "none" }
              }
              className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-[#24618B] transition hover:bg-[#14344A] hover:text-white"
            >
              <Eye size={15} />
              View
            </button>

            {activeTab === "holds" && isAuthorized(payment) && (
              <>
                <button
                  onClick={() => openActionModal("refund", payment)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-700 hover:text-white"
                >
                  <RotateCcw size={14} />
                  Full Refund
                </button>
                <button
                  onClick={() => openActionModal("caregiver", payment)}
                  className="inline-flex items-center gap-1 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs font-semibold text-green-700 transition hover:bg-green-700 hover:text-white"
                >
                  <Send size={14} />
                  Pay Caregiver
                </button>
              </>
            )}
          </div>
        </td>
      </tr>
    ))
  )}
</tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="receipt-pagination flex flex-col justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-gray-500">
              Page {page} of {totalPages}
            </p>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <span className="receipt-page-current rounded-lg bg-[#14344A] px-4 py-2 text-sm font-semibold text-white">
                {page}
              </span>

              <button
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ACTION CONFIRMATION MODAL */}
      {actionType && selectedPayment && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              resetActionModal();
            }
          }}
        >
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <div
                  className={`rounded-xl p-3 ${
                    actionType === "refund"
                      ? "bg-red-50 text-red-600"
                      : "bg-green-50 text-green-600"
                  }`}
                >
                  {actionType === "refund" ? (
                    <RotateCcw size={21} />
                  ) : (
                    <Wallet size={21} />
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-bold text-[#14344A]">
                    {actionType === "refund"
                      ? "Full Refund to Requestor"
                      : "Send Payment to Caregiver"}
                  </h3>
                  <p className="text-xs text-gray-500">
                    Service ID: {getServiceId(selectedPayment)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={actionLoading}
                onClick={resetActionModal}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5">
              <div className="rounded-xl bg-gray-50 p-4">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-gray-500">Requester</span>
                  <strong className="text-gray-800">
                    {getRequesterName(selectedPayment.user)}
                  </strong>
                </div>

                <div className="mt-3 flex justify-between gap-3 text-sm">
                  <span className="text-gray-500">Payment Amount</span>
                  <strong className="text-[#14344A]">
                    {formatCurrency(
                      getAmount(selectedPayment),
                      selectedPayment.currency || "USD"
                    )}
                  </strong>
                </div>

                <div className="mt-3 flex justify-between gap-3 text-sm">
                  <span className="text-gray-500">Payment Status</span>
                  <strong className="capitalize text-amber-700">
                    {selectedPayment.status}
                  </strong>
                </div>
              </div>

              {actionType === "refund" ? (
                <>
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Refund / Closure Reason
                      <span className="text-red-500"> *</span>
                    </label>

                    <textarea
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      rows={4}
                      maxLength={500}
                      placeholder="Enter the reason for issuing a full refund..."
                      className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-[#3975A5]"
                    />

                    <p className="mt-1 text-right text-xs text-gray-400">
                      {reason.length}/500
                    </p>
                  </div>

                  <div className="flex gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-800">
                    <AlertTriangle size={17} className="shrink-0" />
                    <p>
                      This action requests a full refund and closes the
                      booking. For a weekly plan, other unfinished days
                      will also be cancelled by the backend.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  {isWeeklyBooking(selectedPayment) && (
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        Weekly Visit ID
                        <span className="text-red-500"> *</span>
                      </label>

                      <input
                        type="text"
                        value={visitId}
                        onChange={(event) => setVisitId(event.target.value)}
                        placeholder="Enter the individual visit ID"
                        className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-[#3975A5]"
                      />

                      <p className="mt-1 text-xs text-gray-500">
                        Enter the exact visit ID of the weekly plan day
                        you want to mark as completed.
                      </p>
                    </div>
                  )}

                  {!isWeeklyBooking(selectedPayment) && (
                    <div className="rounded-lg bg-green-50 p-3 text-xs text-green-800">
                      This will mark the booking as completed and trigger
                      the existing backend caregiver payout flow.
                    </div>
                  )}

                  <div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                    <AlertTriangle size={17} className="shrink-0" />
                    <p>
                      Only proceed after verifying the payment is on hold
                      and the booking/visit is eligible for completion.
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-gray-100 px-6 py-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={actionLoading}
                onClick={resetActionModal}
                className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  actionLoading ||
                  (actionType === "refund" && !reason.trim()) ||
                  (actionType === "caregiver" &&
                    isWeeklyBooking(selectedPayment) &&
                    !visitId.trim())
                }
                onClick={handleConfirmAction}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                  actionType === "refund"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-green-700 hover:bg-green-800"
                }`}
              >
                {actionLoading ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : actionType === "refund" ? (
                  <RotateCcw size={16} />
                ) : (
                  <Send size={16} />
                )}

                {actionLoading
                  ? "Processing..."
                  : actionType === "refund"
                  ? "Confirm Full Refund"
                  : "Confirm & Complete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentReceipts;

