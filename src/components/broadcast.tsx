import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify/unstyled";
import { createAdminBroadcast, US_TIME_ZONES } from "../service/adminbroadcastservice";
import { serviceApi } from "../service/service_catlog";

interface Props {
  requester: any;
  requesterId: string;
  fullName: string;
  onClose: () => void;
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "11px 13px", border: "1px solid #dbe4ec", borderRadius: 10,
  color: "#14344A", background: "#fff", fontSize: 14, boxSizing: "border-box",
};
const readOnlyStyle: React.CSSProperties = { ...inputStyle, background: "#f1f5f9" };
const labelStyle: React.CSSProperties = {
  display: "block", marginBottom: 7, color: "#475569", fontSize: 13, fontWeight: 600,
};
const gridStyle: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
  gap: 16, marginBottom: 20,
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div style={{ marginBottom: 6 }}>
    <label style={labelStyle}>{label}</label>
    {children}
  </div>
);

// Sirf UI selection ke liye. API mein servId bhejte hain.
const keyOf = (service: any) => String(service._id || service.servId);

const defaultHours = (s: any) =>
  Number(s.hours ?? s.estimatedHours ?? s.defaultHours ?? s.minHours ?? 1) || 1;

const minutesBetween = (start: string, end: string) => {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(eh * 60 + em - (sh * 60 + sm), 0);
};

const CreateBroadcastModal: React.FC<Props> = ({ requester, requesterId, fullName, onClose }) => {
  const address = requester?.address || {};
  const [services, setServices] = useState<any[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  // selection key -> hours
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    scheduledDate: "", startTime: "", endTime: "", timeZone: "",
    tasks: "", radius: "25", specialInstructions: "",
  });

  const duration = minutesBetween(form.startTime, form.endTime);

  useEffect(() => {
    const load = async () => {
      try {
        const response: any = await serviceApi.getServiceCatalog({ isActive: true });
        const categories = (response?.data ?? response)?.categories || [];
        const list = categories.flatMap((category: any) =>
          (category?.services || [])
            .filter((s: any) => s.isActive !== false)
            .map((s: any) => ({
              ...s,
              categoryId: category.categoryId || category._id || "",
              categoryName: category.categoryName || "",
            }))
        );
        setServices(list);
        if (!list.length) toast.error("No active services found in Service Catalog.");
      } catch (error: any) {
        toast.error(error?.message || "Unable to load services.");
      } finally {
        setLoadingServices(false);
      }
    };
    load();
  }, []);

  const findService = (key: string) => services.find((s) => keyOf(s) === key);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const toggleService = (service: any) => {
    const key = keyOf(service);
    const next = { ...selected };
    const adding = !(key in next);
    if (adding) next[key] = String(defaultHours(service));
    else delete next[key];
    setSelected(next);

    // Manually typed tasks are kept
    setForm((previous) => {
      const lines = previous.tasks.split("\n").filter((l) => l.trim() && l.trim() !== service.name);
      if (adding) lines.push(service.name);
      return { ...previous, tasks: lines.join("\n") };
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    const serviceKeys = Object.keys(selected);
    if (!serviceKeys.length) return void toast.error("Please select at least one service.");
    if (serviceKeys.some((key) => !(Number(selected[key]) > 0))) {
      return void toast.error("Please enter valid hours for each service.");
    }
    if (serviceKeys.some((key) => !findService(key)?.servId)) {
      return void toast.error("Selected service ka servId catalog mein missing hai.");
    }
    if (duration <= 0) return void toast.error("End time must be later than start time.");

    const coords = requester?.location?.coordinates;
    if (
      !Array.isArray(coords) ||
      coords.length !== 2 ||
      (Number(coords[0]) === 0 && Number(coords[1]) === 0)
    ) {
      return void toast.error("Requester ki map location saved nahi hai.");
    }

    try {
      setSubmitting(true);
      const response: any = await createAdminBroadcast({
        requesterId,
        serviceId: findService(serviceKeys[0])?.categoryId,
        pricingLines: serviceKeys.map((key) => {
          const service = findService(key);
          return {
            serviceId: String(service.servId), // pricing servId se save hoti hai
            categoryId: service.categoryId,
            hours: Number(selected[key]),
          };
        }),
        scheduledDate: form.scheduledDate,
        scheduledTime: { start: form.startTime, end: form.endTime },
        schedulingTimeZone: form.timeZone,
        duration,
        location: {
          address: address.street || "",
          city: address.city || "",
          state: address.state || "",
          zipCode: address.zipCode || "",
          country: address.country || "USA",
          coordinates: [Number(coords[0]), Number(coords[1])],
        },
        tasks: form.tasks.split("\n").map((t) => t.trim()).filter(Boolean),
        specialInstructions: form.specialInstructions.trim(),
        radius: Number(form.radius) || 25,
      });

      if (response?.success === false) {
        throw new Error(response?.message || "Broadcast creation failed.");
      }

      const count = response?.data?.notifiedCount;
      toast.success(
        count ? `Broadcast sent to ${count} caregiver(s).` : response?.message || "Broadcast created."
      );
      onClose();
    } catch (error: any) {
      console.error("Create broadcast error:", error);
      toast.error(
        error?.response?.data?.message || error?.message || "Unable to create broadcast."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const close = () => {
    if (!submitting) onClose();
  };

  return (
    <div
      onClick={close}
      style={{
        position: "fixed", inset: 0, zIndex: 10001, background: "rgba(15,23,42,0.65)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: 850, maxHeight: "90vh", overflowY: "auto",
          background: "#fff", borderRadius: 20, padding: 25,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <div>
            <h3 style={{ color: "#14344A", margin: 0, fontWeight: 800 }}>Create Broadcast</h3>
            <p style={{ color: "#64748b", fontSize: 13, margin: "5px 0 0" }}>
              For {fullName || "this requester"}
            </p>
          </div>
          <button type="button" onClick={close} disabled={submitting} aria-label="Close"
            style={{ border: "none", background: "#f1f5f9", borderRadius: 9, width: 38, height: 38 }}>
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <Field label="Select Services *">
            <details>
              <summary style={{ ...inputStyle, cursor: "pointer" }}>
                {loadingServices
                  ? "Loading services..."
                  : `${Object.keys(selected).length} service(s) selected`}
              </summary>
              <div style={{ maxHeight: 220, overflowY: "auto", padding: 8 }}>
                {services.map((service) => (
                  <label key={keyOf(service)} style={{ display: "flex", gap: 9, padding: 8 }}>
                    <input
                      type="checkbox"
                      checked={keyOf(service) in selected}
                      onChange={() => toggleService(service)}
                    />
                    {service.categoryName ? `${service.categoryName} - ` : ""}
                    {service.name}
                  </label>
                ))}
              </div>
            </details>

            {Object.entries(selected).map(([key, hours]) => (
              <div key={key} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
                <span style={{ flex: 1, color: "#14344A" }}>{findService(key)?.name}</span>
                <input
                  type="number" min="0.5" step="0.5" value={hours}
                  onChange={(e) => setSelected({ ...selected, [key]: e.target.value })}
                  style={{ ...inputStyle, width: 100 }}
                />
                <span>hrs</span>
              </div>
            ))}
          </Field>

          <div style={gridStyle}>
            <Field label="Time Zone *">
              <select name="timeZone" value={form.timeZone} onChange={handleChange} required style={inputStyle}>
                <option value="">Select time zone</option>
                {US_TIME_ZONES.map((z) => (
                  <option key={z.value} value={z.value}>{z.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Scheduled Date *">
              <input type="date" name="scheduledDate" value={form.scheduledDate} onChange={handleChange}
                min={new Date().toLocaleDateString("en-CA", { timeZone: form.timeZone || undefined })}
                required style={inputStyle} />
            </Field>
            <Field label="Start Time *">
              <input type="time" name="startTime" value={form.startTime} onChange={handleChange} required style={inputStyle} />
            </Field>
            <Field label="End Time *">
              <input type="time" name="endTime" value={form.endTime} onChange={handleChange} required style={inputStyle} />
            </Field>
            <Field label="Duration (Minutes)">
              <input value={duration} readOnly style={readOnlyStyle} />
            </Field>
          </div>

          <Field label="Service Location (requester profile se)">
            <input
              readOnly
              style={readOnlyStyle}
              value={[address.street, address.city, address.state, address.zipCode, address.country]
                .filter(Boolean)
                .join(", ")}
            />
          </Field>

          <Field label="Tasks (one per line)">
            <textarea name="tasks" rows={3} value={form.tasks} onChange={handleChange} style={inputStyle} />
          </Field>

          <Field label="Broadcast Radius (Miles)">
            <input type="number" name="radius" min="1" value={form.radius} onChange={handleChange} style={inputStyle} />
            <small style={{ color: "#94a3b8" }}>
              Caregiver reach state miles aur unke work area se tay hoti hai.
            </small>
          </Field>

          <Field label="Special Instructions">
            <textarea name="specialInstructions" rows={4} maxLength={500}
              value={form.specialInstructions} onChange={handleChange} style={inputStyle} />
          </Field>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 16 }}>
            <button type="button" onClick={close} disabled={submitting}
              style={{ ...inputStyle, width: "auto", cursor: "pointer" }}>
              Cancel
            </button>
            <button type="submit" disabled={submitting || loadingServices}
              style={{ ...inputStyle, width: "auto", background: "#14344A", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
              {submitting ? "Creating..." : "Create Broadcast"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateBroadcastModal;