
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ReceiptText,
  UserRound,
  CalendarDays,
  CreditCard,
  CheckCircle2,
  Wallet,
  Copy,
  BriefcaseBusiness,
  BadgeCheck,
  ShieldCheck,
} from "lucide-react";
import { toast } from "react-toastify";

import type { CaregiverPayoutReceipt } from "../service/paymentReceiptService";
import "../css/caregiverreceipt.css";

const formatCurrency = (amount?: number, currency = "USD") => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(Number(amount ?? 0));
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

const safeDisplayValue = (value?: string | null) => {
  return value?.trim() || "—";
};

const getInitials = (name?: string | null) => {
  if (!name) return "CG";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

const formatLabel = (value?: string | null) => {
  if (!value) return "—";

  return value
    .replace(/_/g, " ")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const SectionHeader: React.FC<{
  icon: React.ReactNode;
  title: string;
  description?: string;
}> = ({ icon, title, description }) => (
  <div className="caregiver-payment-section-header">
    <div className="caregiver-payment-section-header-icon">
      {icon}
    </div>

    <div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
    </div>
  </div>
);

const DetailItem: React.FC<{
  label: string;
  value?: string | null;
  copyable?: boolean;
  mono?: boolean;
}> = ({ label, value, copyable = false, mono = false }) => {
  const displayValue = safeDisplayValue(value);

  const handleCopy = async () => {
    if (!value || value === "—") return;

    try {
      await navigator.clipboard.writeText(value);
      toast.success("Copied successfully");
    } catch {
      toast.error("Unable to copy value");
    }
  };

  return (
    <div className="caregiver-payment-detail-item">
      <span className="caregiver-payment-detail-label">
        {label}
      </span>

      <div className="caregiver-payment-detail-value">
        <span
          className={mono ? "caregiver-payment-mono" : ""}
        >
          {displayValue}
        </span>

        {copyable && value && value !== "—" && (
          <button
            type="button"
            className="caregiver-payment-copy-btn"
            onClick={handleCopy}
            title={`Copy ${label}`}
          >
            <Copy size={13} />
          </button>
        )}
      </div>
    </div>
  );
};

const CaregiverPayoutReceiptDetails: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const receipt = location.state?.receipt as
    | CaregiverPayoutReceipt
    | undefined;

  const handleBack = () => {
    navigate("/payment-receipts");
  };

  if (!receipt) {
    return (
      <div className="caregiver-payment-detail-page">
        <div className="caregiver-payment-detail-container">
          <div className="caregiver-payment-not-found">
            <ReceiptText size={42} color="#A0AEC0" />

            <h3>Receipt Details Not Available</h3>

            <p>
              This receipt information is not available.
              Please return to the receipts listing and open it again.
            </p>

            <button
              type="button"
              className="caregiver-payment-btn"
              onClick={handleBack}
            >
              <ArrowLeft size={16} />
              Back to Payment Receipts
            </button>
          </div>
        </div>
      </div>
    );
  }

  const receiptNumber = receipt._id
    ? `PAYOUT-${receipt._id.slice(-8).toUpperCase()}`
    : "—";

  const caregiverName = safeDisplayValue(
    receipt.caregiver?.name
  );

  const status = receipt.status || "paid";

  const serviceName = safeDisplayValue(
    receipt.booking?.serviceName
  );

  const serviceId = safeDisplayValue(
    receipt.booking?.publicServiceId
  );

  const amount = Number(receipt.amount || 0);

  return (
    <div className="caregiver-payment-detail-page">
      <div className="caregiver-payment-detail-container">

        {/* HEADER */}
        <div className="caregiver-payment-detail-header">
          <div className="caregiver-payment-heading-row">
            <div className="caregiver-payment-heading-icon">
              <ReceiptText size={25} />
            </div>

            <div>
              <h1>Caregiver Payout Receipt</h1>
              <p>
                View complete caregiver payout and transaction information.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="caregiver-payment-btn"
            onClick={handleBack}
          >
            <ArrowLeft size={16} />
            Back to Receipts
          </button>
        </div>

        {/* RECEIPT HERO */}
        <div className="caregiver-payment-receipt-hero">
          <div className="caregiver-payment-hero-content">
            <div className="caregiver-payment-brand-tag">
              <ShieldCheck size={14} />
              SeniorAmerica Payout Receipt
            </div>

            <h2>Total Payout Amount</h2>

            <h1 className="caregiver-payment-hero-amount">
              {formatCurrency(amount)}
            </h1>

            <p className="caregiver-payment-hero-reference">
              Receipt Number: {receiptNumber}
            </p>
          </div>

          <div className="caregiver-payment-hero-status">
            <CheckCircle2 size={17} />
            {formatLabel(status)}
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div className="caregiver-payment-main-grid">

          {/* LEFT COLUMN */}
          <div className="caregiver-payment-left-column">

            {/* CAREGIVER INFORMATION */}
            <div className="caregiver-payment-section-card">
              <SectionHeader
                icon={<UserRound size={19} />}
                title="Caregiver Information"
                description="Caregiver associated with this payout."
              />

              <div className="caregiver-payment-profile-strip">
                <div className="caregiver-payment-profile-avatar">
                  {getInitials(receipt.caregiver?.name)}
                </div>

                <div className="caregiver-payment-profile-info">
                  <h4>{caregiverName}</h4>

                  <p>
                    {safeDisplayValue(receipt.caregiver?.email)}
                  </p>

                  <span className="caregiver-payment-profile-tag">
                    <BadgeCheck size={12} />
                    Caregiver
                  </span>
                </div>
              </div>

              <div className="caregiver-payment-divider" />

              <div className="caregiver-payment-detail-grid">
                <DetailItem
                  label="Caregiver Name"
                  value={receipt.caregiver?.name}
                />

                <DetailItem
                  label="Email Address"
                  value={receipt.caregiver?.email}
                  copyable
                />

                <DetailItem
                  label="Phone Number"
                  value={receipt.caregiver?.phone}
                  copyable
                />

               
              </div>
            </div>

            {/* SERVICE INFORMATION */}
            <div className="caregiver-payment-section-card">
              <SectionHeader
                icon={<BriefcaseBusiness size={19} />}
                title="Booking & Service Information"
                description="Service associated with the caregiver payout."
              />

              <div className="caregiver-payment-service-highlight">
                <div className="caregiver-payment-service-icon">
                  <BriefcaseBusiness size={21} />
                </div>

                <div className="caregiver-payment-service-info">
                  <h4>{serviceName}</h4>
                  <p>Service ID: {serviceId}</p>
                </div>
              </div>

              <div className="caregiver-payment-divider" />

              <div className="caregiver-payment-detail-grid">
                <DetailItem
                  label="Public Service ID"
                  value={receipt.booking?.publicServiceId}
                  copyable
                
                />

                <DetailItem
                  label="Service Name"
                  value={receipt.booking?.serviceName}
                />

               

                <DetailItem
                  label="Payout Source"
                  value={formatLabel(receipt.sourceType)}
                />

                <DetailItem
                  label="Payout Type"
                  value={formatLabel(receipt.payoutType)}
                />
              </div>
            </div>

            {/* TRANSACTION INFORMATION */}
            <div className="caregiver-payment-section-card">
              <SectionHeader
                icon={<CreditCard size={19} />}
                title="Transaction Information"
                description="Payment transaction and withdrawal details."
              />

              <div className="caregiver-payment-detail-grid">
                <DetailItem
                  label="Transaction ID"
                  value={receipt.transactionId}
                  copyable
                 
                />

               

                <DetailItem
                  label="Payment Method"
                  value={formatLabel(receipt.paymentMethod)}
                />

                <DetailItem
                  label="Destination"
                  value={receipt.destinationLabel}
                />

                <DetailItem
                  label="Payment Status"
                  value={formatLabel(receipt.status)}
                />

                <DetailItem
                  label="Payout Date"
                  value={formatDate(receipt.paidAt)}
                />
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="caregiver-payment-right-column">

            {/* PAYMENT SUMMARY */}
            <div className="caregiver-payment-side-summary">
              <div className="caregiver-payment-side-summary-header">
                <h3>Payout Summary</h3>
                <p>Caregiver payment breakdown</p>
              </div>

              <div className="caregiver-payment-side-summary-body">
                <div className="caregiver-payment-side-row">
                  <span>Receipt Number</span>
                  <strong>{receiptNumber}</strong>
                </div>

                <div className="caregiver-payment-side-row">
                  <span>Payout Type</span>
                  <strong>
                    {formatLabel(receipt.payoutType)}
                  </strong>
                </div>

                <div className="caregiver-payment-side-row">
                  <span>Payment Method</span>
                  <strong>
                    {formatLabel(receipt.paymentMethod)}
                  </strong>
                </div>

                <div className="caregiver-payment-side-row">
                  <span>Status</span>
                  <strong>
                    {formatLabel(receipt.status)}
                  </strong>
                </div>

                <div className="caregiver-payment-side-row">
                  <span>Paid Date</span>
                  <strong>
                    {formatDate(receipt.paidAt)}
                  </strong>
                </div>

                <div className="caregiver-payment-side-total">
                  <span>Total Payout</span>
                  <strong>{formatCurrency(amount)}</strong>
                </div>
              </div>
            </div>

            {/* PAYOUT DESTINATION */}
            <div className="caregiver-payment-section-card">
              <SectionHeader
                icon={<Wallet size={19} />}
                title="Payout Destination"
                description="Payment destination information."
              />

              <div className="caregiver-payment-detail-grid">
                <DetailItem
                  label="Destination"
                  value={receipt.destinationLabel}
                />

                <DetailItem
                  label="Payment Rail"
                  value={formatLabel(receipt.paymentMethod)}
                />
              </div>
            </div>

            {/* RECEIPT INFORMATION */}
            <div className="caregiver-payment-section-card">
              <SectionHeader
                icon={<CalendarDays size={19} />}
                title="Receipt Information"
                description="Receipt reference and payment date."
              />

              <div className="caregiver-payment-detail-grid">
                <DetailItem
                  label="Receipt Number"
                  value={receiptNumber}
                  copyable
                />

              

                <DetailItem
                  label="Paid Date"
                  value={formatDate(receipt.paidAt)}
                />
              </div>
            </div>
          </div>
        </div>

       
      </div>
    </div>
  );
};

export default CaregiverPayoutReceiptDetails;
