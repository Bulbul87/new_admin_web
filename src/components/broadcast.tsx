
import swapIcon from "../assets/swapicon.png";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  ChevronDown,
  ChevronUp,

} from "lucide-react";
import { toast } from "react-toastify";
import {
  createAdminBroadcast,
  createAdminDirectRequest,
  US_TIME_ZONES,
} from "../service/adminbroadcastservice";
import { getAllProviders } from "../service/admin.service";
import { serviceApi } from "../service/service_catlog";
import { findCareNeedsTemplate } from "../service/careNeedsQuestionCatalog";
import type {
  CareNeedsFieldDef,
  CareNeedsTemplate,
  CareNeedsStepAnswers,
  CareNeedsAssessmentAnswers,
} from "../service/careNeedsAssessmentTypes";

interface Props {
  requester: any;
  requesterId: string;
  fullName: string;
  onClose: () => void;
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "11px 13px",
  border: "1px solid #dbe4ec",
  borderRadius: 10,
  color: "#14344A",
  background: "#fff",
  fontSize: 14,
  boxSizing: "border-box",
};

const readOnlyStyle: React.CSSProperties = {
  ...inputStyle,
  background: "#f1f5f9",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  marginBottom: 7,
  color: "#475569",
  fontSize: 13,
  fontWeight: 600,
};

const gridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
  gap: 16,
  marginBottom: 20,
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div style={{ marginBottom: 14 }}>
    <label style={labelStyle}>{label}</label>
    {children}
  </div>
);

const keyOf = (service: any) => String(service._id || service.servId);

const defaultHours = (service: any) =>
  Number(
    service.hours ??
    service.estimatedHours ??
    service.defaultHours ??
    service.minHours ??
    1
  ) || 1;

const timeToMinutes = (time: string) => {
  if (!time) return 0;

  const [hours, minutes] = time.split(":").map(Number);

  return hours * 60 + minutes;
};

const minutesToTime = (totalMinutes: number) => {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

const formatTime12 = (time: string) => {
  if (!time) return "—";

  const total = timeToMinutes(time);
  const hour24 = Math.floor(total / 60) % 24;
  const minute = total % 60;
  const hour12 = hour24 % 12 || 12;

  return `${hour12}:${String(minute).padStart(2, "0")} ${hour24 >= 12 ? "PM" : "AM"
    }`;
};

// Date helpers use the selected scheduling timezone and allow today through day 7.
const getDateInTimeZone = (timeZone: string) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timeZone || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const addCalendarDays = (dateValue: string, days: number) => {
  if (!dateValue) return "";

  const [year, month, day] = dateValue.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));

  return `${date.getUTCFullYear()}-${String(
    date.getUTCMonth() + 1
  ).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
};

// First service picker: 12-hour display, 30-minute increments, never before 9 AM.
const FirstStartTimePicker: React.FC<{
  value: string;
  onChange: (value: string) => void;
}> = ({ value, onChange }) => {
  const toParts = (time: string) => {
    const [hourRaw = "09", minuteRaw = "00"] = (
      time || "09:00"
    ).split(":");

    const hour24 = Number(hourRaw);

    return {
      hour: String(hour24 % 12 || 12),
      minute: Number(minuteRaw) >= 30 ? "30" : "00",
      period: hour24 >= 12 ? "PM" : "AM",
    };
  };

  const parts = toParts(value);

  const update = (
    field: "hour" | "minute" | "period",
    nextValue: string
  ) => {
    const next = { ...parts, [field]: nextValue };

    let hour24 = Number(next.hour) % 12;

    if (next.period === "PM") hour24 += 12;

    const nextMinutes = hour24 * 60 + Number(next.minute);

    if (nextMinutes < 9 * 60) {
      toast.error("First service cannot start before 9:00 AM.");
      return;
    }

    onChange(`${String(hour24).padStart(2, "0")}:${next.minute}`);
  };

  const pickerStyle: React.CSSProperties = {
    ...inputStyle,
    minWidth: 0,
    cursor: "pointer",
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3,minmax(0,1fr))",
        gap: 6,
      }}
    >
      <select
        aria-label="Start hour"
        value={parts.hour}
        style={pickerStyle}
        onChange={(e) => update("hour", e.target.value)}
      >
        {["9", "10", "11", "12", "1", "2", "3", "4", "5", "6", "7", "8"].map(
          (hour) => (
            <option key={hour} value={hour}>
              {hour}
            </option>
          )
        )}
      </select>

      <select
        aria-label="Start minute"
        value={parts.minute}
        style={pickerStyle}
        onChange={(e) => update("minute", e.target.value)}
      >
        <option value="00">00</option>
        <option value="30">30</option>
      </select>

      <select
        aria-label="Start AM or PM"
        value={parts.period}
        style={pickerStyle}
        onChange={(e) => update("period", e.target.value)}
      >
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </div>
  );
};

const emptyAnswers = (): CareNeedsStepAnswers => ({
  multi: {},
  single: {},
  text: {},
});

const isVisible = (
  field: CareNeedsFieldDef,
  answers: CareNeedsStepAnswers
) => {
  if (!field.visibleWhen) return true;

  return (
    answers.single?.[field.visibleWhen.fieldId] ===
    field.visibleWhen.equals
  );
};

const CareNeedsField: React.FC<{
  field: CareNeedsFieldDef;
  answers: CareNeedsStepAnswers;
  onChange: (next: CareNeedsStepAnswers) => void;
}> = ({ field, answers, onChange }) => {
  const single = answers.single || {};
  const multi = answers.multi || {};
  const text = answers.text || {};

  if (!isVisible(field, answers)) return null;

  const updateSingle = (value: string) =>
    onChange({
      ...answers,
      single: { ...single, [field.id]: value },
    });

  const updateText = (value: string) =>
    onChange({
      ...answers,
      text: { ...text, [field.id]: value },
    });

  const toggleOption = (option: string) => {
    const current = multi[field.id] || [];
    const exclusive = field.exclusiveOptions || ["None"];

    let next: string[];

    if (current.includes(option)) {
      next = current.filter((item) => item !== option);
    } else if (exclusive.includes(option)) {
      next = [option];
    } else {
      next = [
        ...current.filter((item) => !exclusive.includes(item)),
        option,
      ];
    }

    onChange({
      ...answers,
      multi: { ...multi, [field.id]: next },
    });
  };

  const optionStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 10px",
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    fontSize: 13,
    color: "#334155",
    cursor: "pointer",
    background: "#fff",
  };

  if (
    field.kind === "sectionHeading" ||
    field.kind === "sectionBreak"
  ) {
    return (
      <div
        style={{
          margin: "18px 0 10px",
          paddingBottom: 8,
          borderBottom: "1px solid #e2e8f0",
          color: "#14344A",
          fontWeight: 800,
          fontSize: 14,
        }}
      >
        {field.label}
      </div>
    );
  }

  if (field.kind === "note") {
    return (
      <div
        style={{
          background: "#eff6ff",
          border: "1px solid #bfdbfe",
          padding: 12,
          borderRadius: 9,
          color: "#1e40af",
          fontSize: 13,
          marginBottom: 12,
        }}
      >
        {field.label}
      </div>
    );
  }

  if (field.kind === "acknowledgement") {
    return (
      <label
        style={{
          display: "flex",
          gap: 10,
          alignItems: "flex-start",
          padding: 12,
          border: "1px solid #e2e8f0",
          borderRadius: 9,
          marginBottom: 12,
          fontSize: 13,
          color: "#334155",
        }}
      >
        <input
          type="checkbox"
          checked={single[field.id] === "Yes"}
          onChange={(e) =>
            updateSingle(e.target.checked ? "Yes" : "")
          }
        />

        {field.label}

        {field.required && (
          <span style={{ color: "#dc2626" }}>*</span>
        )}
      </label>
    );
  }

  if (
    field.kind === "checkbox" ||
    field.kind === "dropdownMulti" ||
    field.kind === "pills"
  ) {
    return (
      <Field label={`${field.label}${field.required ? " *" : ""}`}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              field.columns === 2
                ? "repeat(2,minmax(0,1fr))"
                : "1fr",
            gap: 8,
          }}
        >
          {(field.options || []).map((option) => (
            <label key={option} style={optionStyle}>
              <input
                type="checkbox"
                checked={(multi[field.id] || []).includes(option)}
                onChange={() => toggleOption(option)}
              />
              {option}
            </label>
          ))}
        </div>
      </Field>
    );
  }

  if (
    field.kind === "radio" ||
    field.kind === "yesNo" ||
    field.kind === "yesNoDontKnow"
  ) {
    const options =
      field.options ||
      (field.kind === "yesNo"
        ? ["Yes", "No"]
        : ["Yes", "No", "Don't Know"]);

    return (
      <Field label={`${field.label}${field.required ? " *" : ""}`}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {options.map((option) => (
            <label
              key={option}
              style={{
                ...optionStyle,
                borderColor:
                  single[field.id] === option ? "#2563eb" : "#e2e8f0",
                background:
                  single[field.id] === option ? "#eff6ff" : "#fff",
              }}
            >
              <input
                type="radio"
                name={field.id}
                checked={single[field.id] === option}
                onChange={() => updateSingle(option)}
              />
              {option}
            </label>
          ))}
        </div>
      </Field>
    );
  }

  if (field.kind === "milesSlider") {
    const min = field.minMiles ?? 1;
    const max = field.maxMiles ?? 25;
    const value = Number(
      single[field.id] ?? field.defaultMiles ?? 20
    );

    return (
      <Field label={`${field.label}: ${value} miles`}>
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => updateSingle(e.target.value)}
          style={{ width: "100%" }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            color: "#64748b",
            fontSize: 12,
          }}
        >
          <span>{min} miles</span>
          <span>{max} miles</span>
        </div>
      </Field>
    );
  }

  if (
    field.kind === "text" ||
    field.kind === "address" ||
    field.kind === "remarks"
  ) {
    return (
      <Field label={`${field.label}${field.required ? " *" : ""}`}>
        {field.kind === "remarks" ? (
          <textarea
            rows={3}
            value={text[field.id] || ""}
            placeholder={field.placeholder || field.hint || ""}
            onChange={(e) => updateText(e.target.value)}
            style={inputStyle}
          />
        ) : (
          <input
            type="text"
            value={text[field.id] || ""}
            placeholder={field.placeholder || field.hint || ""}
            onChange={(e) => updateText(e.target.value)}
            style={inputStyle}
          />
        )}
      </Field>
    );
  }

  return null;
};

const CreateBroadcastModal: React.FC<Props> = ({
  requester,
  requesterId,
  fullName,
  onClose,
}) => {
  const address = requester?.address || {};

  const [services, setServices] = useState<any[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selected, setSelected] = useState<Record<string, string>>({});

  // Stores the exact order in which selected services should run.
  const [serviceOrder, setServiceOrder] = useState<string[]>([]);

  // The first selected service always uses this start time.
  const [firstStartTime, setFirstStartTime] = useState("09:00");

  // Press-and-hold drag: which service is being dragged right now.
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const pointerY = useRef(0);
  const modalRef = useRef<HTMLDivElement>(null);

  const [assessment, setAssessment] =
    useState<CareNeedsAssessmentAnswers>({});

  const [expandedSteps, setExpandedSteps] = useState<
    Record<string, boolean>
  >({});

  // Direct request
  const [mode, setMode] = useState<"broadcast" | "direct">("broadcast");
  const [caregivers, setCaregivers] = useState<any[]>([]);
  const [providerId, setProviderId] = useState("");

  const isDirect = mode === "direct";

  const [form, setForm] = useState({
    scheduledDate: "",
    timeZone: "",
    tasks: "",
    radius: "25",
    specialInstructions: "",
  });

  const minScheduledDate = getDateInTimeZone(form.timeZone);
  const maxScheduledDate = addCalendarDays(minScheduledDate, 7);

  const findService = (key: string) =>
    services.find((service) => keyOf(service) === key);

  // Maintain selected service order.
  const serviceKeys = serviceOrder.filter((key) => key in selected);

  // Calculate every service time sequentially according to current order.
  const serviceSchedule: Record<
    string,
    {
      start: string;
      end: string;
      startMinutes: number;
      endMinutes: number;
    }
  > = {};

  let scheduleCursor = timeToMinutes(firstStartTime);

  serviceKeys.forEach((key) => {
    const hours = Math.max(
      Number(selected[key]) || 0,
      Number(defaultHours(findService(key) || {})) || 1
    );

    const serviceStart = scheduleCursor;
    const serviceEnd = serviceStart + Math.round(hours * 60);

    serviceSchedule[key] = {
      start: minutesToTime(serviceStart),
      end: minutesToTime(serviceEnd),
      startMinutes: serviceStart,
      endMinutes: serviceEnd,
    };

    scheduleCursor = serviceEnd;
  });

  const duration = serviceKeys.reduce(
    (total, key) =>
      total + Math.round(Number(selected[key] || 0) * 60),
    0
  );

  const totalDurationHours = duration / 60;

  const updateFirstStartTime = (value: string) => {
    const minutePart = Number(value.split(":")[1] || 0);

    if (timeToMinutes(value) < 9 * 60) {
      toast.error("First service cannot start before 9:00 AM.");
      return;
    }

    if (minutePart !== 0 && minutePart !== 30) {
      toast.error("Start time must be on the hour or half-hour.");
      return;
    }

    setFirstStartTime(value);
  };

  const updateServiceHours = (key: string, rawValue: string) => {
    if (rawValue === "") return;

    const service = findService(key);
    const minimum = defaultHours(service || {});
    const entered = Number(rawValue);

    if (!Number.isFinite(entered)) return;

    const safeHours = Math.max(
      minimum,
      Math.round(entered * 2) / 2
    );

    setSelected((previous) => ({
      ...previous,
      [key]: String(safeHours),
    }));
  };

  const startDrag = (
    key: string,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (e.button !== 0) return;

    e.preventDefault();
    pointerY.current = e.clientY;
    setDraggingKey(key);
  };

  // While the icon is held, move the service to wherever the pointer is.
  useEffect(() => {
    if (!draggingKey) return;

    let frame = 0;

    const tick = () => {
      const y = pointerY.current;
      const modal = modalRef.current;

      // Auto scroll near the top or bottom edge of the popup.
      if (modal) {
        const rect = modal.getBoundingClientRect();

        if (y < rect.top + 70) modal.scrollTop -= 10;
        else if (y > rect.bottom - 70) modal.scrollTop += 10;
      }

      setServiceOrder((previous) => {
        const others = previous.filter((key) => key !== draggingKey);

        const targetIndex = others.filter((key) => {
          const rect = cardRefs.current[key]?.getBoundingClientRect();
          return rect ? y > rect.top + rect.height / 2 : false;
        }).length;

        const next = [...others];
        next.splice(targetIndex, 0, draggingKey);

        return next.join("|") === previous.join("|") ? previous : next;
      });

      frame = requestAnimationFrame(tick);
    };

    const move = (e: PointerEvent) => {
      pointerY.current = e.clientY;
    };

    const stop = () => setDraggingKey(null);

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
    document.body.style.userSelect = "none";
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("blur", stop);
      document.body.style.userSelect = "";
    };
  }, [draggingKey]);

  useEffect(() => {
    const load = async () => {
      try {
        const response: any = await serviceApi.getServiceCatalog({
          isActive: true,
        });

        const categories =
          (response?.data ?? response)?.categories || [];

        const list = categories.flatMap((category: any) =>
          (category?.services || [])
            .filter((service: any) => service.isActive !== false)
            .map((service: any) => ({
              ...service,
              categoryId:
                category.categoryId || category._id || "",
              categoryName: category.categoryName || "",
            }))
        );

        setServices(list);

        if (!list.length) {
          toast.error(
            "No active services found in Service Catalog."
          );
        }
      } catch (error: any) {
        toast.error(error?.message || "Unable to load services.");
      } finally {
        setLoadingServices(false);
      }
    };

    load();
  }, []);

  useEffect(() => {
    if (!isDirect) return;

    const loadCaregivers = async () => {
      try {
        const first = await getAllProviders(1, 100);
        let list = first.users;

        // Load remaining pages so all caregivers are available.
        for (
          let page = 2;
          page <= (first.pagination?.totalPages || 1);
          page++
        ) {
          list = list.concat(
            (await getAllProviders(page, 100)).users
          );
        }

        setCaregivers(
          list.filter((user) => user.isActive !== false)
        );
      } catch (error: any) {
        toast.error(error?.message || "Unable to load caregivers.");
      }
    };

    loadCaregivers();
  }, [isDirect]);

  // Mobile format: parentServiceId::subServiceId
  const assessmentSteps = useMemo(() => {
    return serviceOrder
      .filter((key) => key in selected)
      .map((key) => {
        const service = services.find(
          (item) => keyOf(item) === key
        );

        const parentId = String(service?.categoryId || "");
        const subId = String(
          service?._id || service?.servId || ""
        );

        const stepKey = `${parentId}::${subId}`;

        const template: CareNeedsTemplate = {
          ...findCareNeedsTemplate(
            String(service?.name || ""),
            String(service?.servId || "")
          ),
          parentTitle: service?.categoryName || "Care Needs",
          serviceTitle: service?.name || "Additional details",
        };

        return { key, stepKey, service, template };
      });
  }, [selected, services, serviceOrder]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const toggleService = (service: any) => {
    const key = keyOf(service);
    const next = { ...selected };
    const adding = !(key in next);

    if (adding) {
      next[key] = String(defaultHours(service));

      // Add the new service at the end of the current order.
      setServiceOrder((previous) => [
        ...previous.filter((item) => item !== key),
        key,
      ]);
    } else {
      delete next[key];

      // Remove the service from the order.
      setServiceOrder((previous) =>
        previous.filter((item) => item !== key)
      );

      const parentId = String(service.categoryId || "");
      const subId = String(
        service._id || service.servId || ""
      );

      const stepKey = `${parentId}::${subId}`;

      setAssessment((previous) => {
        const copy = { ...previous };
        delete copy[stepKey];
        return copy;
      });

      setExpandedSteps((previous) => {
        const copy = { ...previous };
        delete copy[stepKey];
        return copy;
      });
    }

    setSelected(next);

    // Existing manually entered tasks are preserved.
    setForm((previous) => {
      const lines = previous.tasks
        .split("\n")
        .filter(
          (line) =>
            line.trim() && line.trim() !== service.name
        );

      if (adding) lines.push(service.name);

      return {
        ...previous,
        tasks: lines.join("\n"),
      };
    });
  };

  const updateStepAnswers = (
    stepKey: string,
    next: CareNeedsStepAnswers
  ) => {
    setAssessment((previous) => ({
      ...previous,
      [stepKey]: next,
    }));
  };

  const validateAssessment = () => {
    for (const step of assessmentSteps) {
      const answers =
        assessment[step.stepKey] || emptyAnswers();

      for (const field of step.template.fields) {
        if (!field.required || !isVisible(field, answers)) {
          continue;
        }

        const singleValue = answers.single?.[field.id];
        const textValue = answers.text?.[field.id];
        const multiValue = answers.multi?.[field.id] || [];

        const hasValue =
          (typeof singleValue === "string" &&
            singleValue.trim() !== "") ||
          (typeof textValue === "string" &&
            textValue.trim() !== "") ||
          multiValue.length > 0;

        if (!hasValue) {
          return `${step.service?.name}: Please complete "${field.label}".`;
        }
      }

      // Match mobile flow: each selected service step needs at least one answer.
      const hasAnyAnswer =
        Object.values(answers.multi || {}).some(
          (values) => values.length > 0
        ) ||
        Object.values(answers.single || {}).some(
          (value) => String(value).trim() !== ""
        ) ||
        Object.values(answers.text || {}).some(
          (value) => String(value).trim() !== ""
        );

      if (!hasAnyAnswer) {
        return `Please answer at least one question for ${step.service?.name}.`;
      }
    }

    return "";
  };

  const handleSubmit = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    if (submitting) return;

    // Always use the latest displayed service order.
    const orderedServiceKeys = serviceOrder.filter(
      (key) => key in selected
    );

    if (isDirect && !providerId) {
      return void toast.error("Please select a caregiver.");
    }

    if (!orderedServiceKeys.length) {
      return void toast.error(
        "Please select at least one service."
      );
    }

    if (
      orderedServiceKeys.some(
        (key) => !(Number(selected[key]) > 0)
      )
    ) {
      return void toast.error(
        "Please enter valid hours for each service."
      );
    }

    if (
      orderedServiceKeys.some(
        (key) => !findService(key)?.servId
      )
    ) {
      return void toast.error(
        "selected service is missing a servId in the service catalog."
      );
    }

    if (!form.scheduledDate) {
      return void toast.error("Please select a scheduled date.");
    }

    if (
      form.scheduledDate < minScheduledDate ||
      form.scheduledDate > maxScheduledDate
    ) {
      return void toast.error(
        "Please select a date within the next 7 days."
      );
    }

    if (timeToMinutes(firstStartTime) < 9 * 60) {
      return void toast.error(
        "First service cannot start before 9:00 AM."
      );
    }

    const invalidHours = orderedServiceKeys.find((key) => {
      const minimum = defaultHours(findService(key) || {});

      return (
        !Number.isFinite(Number(selected[key])) ||
        Number(selected[key]) < minimum
      );
    });

    if (invalidHours) {
      return void toast.error(
        `Service hours cannot be less than the default hours for ${findService(invalidHours)?.name || "this service"
        }.`
      );
    }

    if (duration <= 0) {
      return void toast.error(
        "Please enter valid service hours for all selected services."
      );
    }

    const assessmentError = validateAssessment();

    if (assessmentError) {
      return void toast.error(assessmentError);
    }

    const coords = requester?.location?.coordinates;

    if (
      !Array.isArray(coords) ||
      coords.length !== 2 ||
      (Number(coords[0]) === 0 && Number(coords[1]) === 0)
    ) {
      return void toast.error(
        "Requester map location is not saved."
      );
    }

    try {
      setSubmitting(true);

      // Only include selected service steps in the payload.
      const careNeedsAssessment: CareNeedsAssessmentAnswers = {};

      assessmentSteps.forEach((step) => {
        const answers = assessment[step.stepKey];

        if (answers) {
          careNeedsAssessment[step.stepKey] = answers;
        }
      });

      const coordinates: [number, number] = [
        Number(coords[0]),
        Number(coords[1]),
      ];

      const place = {
        city: address.city || "",
        state: address.state || "",
        zipCode: address.zipCode || "",
        country: address.country || "USA",
      };

      // Broadcast and Direct Request common fields.
      const common: any = {
        requesterId,

        // First service category follows the selected service order.
        serviceId: findService(orderedServiceKeys[0])?.categoryId,

        pricingLines: orderedServiceKeys.map((key) => {
          const service = findService(key);
          const time = serviceSchedule[key];
          const serviceDuration = Math.round(
            Number(selected[key]) * 60
          );

          return {
            serviceId: String(service.servId),
            categoryId: service.categoryId,

            // Keep the existing pricing-hours value unchanged.
            hours: Number(selected[key]),

            startTime: time.start,
            endTime: time.end,
            duration: serviceDuration,
          };
        }),

        scheduledDate: form.scheduledDate,

        // Top-level time follows the first and last service in the current order.
        scheduledTime: {
          start: orderedServiceKeys.length
            ? serviceSchedule[orderedServiceKeys[0]].start
            : "09:00",

          end: orderedServiceKeys.length
            ? serviceSchedule[
              orderedServiceKeys[orderedServiceKeys.length - 1]
            ].end
            : "09:00",
        },

        schedulingTimeZone: form.timeZone,
        duration,

        tasks: form.tasks
          .split("\n")
          .map((task) => task.trim())
          .filter(Boolean),

        specialInstructions: form.specialInstructions.trim(),
        careNeedsAssessment,
      };

      const response: any = isDirect
        ? await createAdminDirectRequest({
          ...common,
          providerId,

          // Direct API needs nested address.
          location: {
            address: {
              street: address.street || "",
              ...place,
            },
            coordinates,
          },
        })
        : await createAdminBroadcast({
          ...common,
          location: {
            address: address.street || "",
            ...place,
            coordinates,
          },
          radius: Number(form.radius) || 25,
        });

      if (response?.success === false) {
        throw new Error(
          response?.message || "Request creation failed."
        );
      }

      const count = response?.data?.notifiedCount;

      toast.success(
        isDirect
          ? "Direct Request Sent To Caregiver."
          : count
            ? `Broadcast sent to ${count} caregiver(s).`
            : response?.message || "Broadcast Sent Successfully."
      );

      onClose();
    } catch (error: any) {
      console.error("Create request error:", error);

      toast.error(
        error?.response?.data?.message ||
        error?.message ||
        "Unable to create request."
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
        position: "fixed",
        inset: 0,
        zIndex: 10001,
        background: "rgba(15,23,42,0.65)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 900,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 20,
          padding: 25,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 20,
          }}
        >
          <div>
            <h3
              style={{
                color: "#14344A",
                margin: 0,
                fontWeight: 800,
              }}
            >
              {isDirect ? "Direct Request" : "Create Broadcast"}
            </h3>

            <p
              style={{
                color: "#64748b",
                fontSize: 13,
                margin: "5px 0 0",
              }}
            >
              For {fullName || "this requester"}
            </p>
          </div>

          <button
            type="button"
            onClick={close}
            disabled={submitting}
            aria-label="Close"
            style={{
              border: "none",
              background: "#f1f5f9",
              borderRadius: 9,
              width: 38,
              height: 38,
            }}
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div
            style={{
              display: "flex",
              gap: 8,
              marginBottom: 18,
            }}
          >
            {(["broadcast", "direct"] as const).map((m) => (
              <button
                key={m}
                type="button"
                disabled={submitting}
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                style={{
                  ...inputStyle,
                  flex: 1,
                  cursor: "pointer",
                  fontWeight: 700,
                  background:
                    mode === m ? "#14344A" : "#fff",
                  color: mode === m ? "#fff" : "#14344A",
                }}
              >
                {m === "broadcast"
                  ? "Broadcast"
                  : "Direct Request"}
              </button>
            ))}
          </div>

          {isDirect && (
            <Field label="Select Caregiver *">
              <select
                value={providerId}
                onChange={(e) => setProviderId(e.target.value)}
                style={inputStyle}
              >
                <option value="">Select Care Giver</option>

                {caregivers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {`${c.firstName || ""} ${c.lastName || ""
                      }`.trim() ||
                      c.name ||
                      c.email}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <Field label="Select Services *">
            <details>
              <summary
                style={{
                  ...inputStyle,
                  cursor: "pointer",
                }}
              >
                {loadingServices
                  ? "Loading services..."
                  : `${serviceKeys.length} service(s) selected`}
              </summary>

              <div
                style={{
                  maxHeight: 220,
                  overflowY: "auto",
                  padding: 8,
                }}
              >
                {services.map((service) => (
                  <label
                    key={keyOf(service)}
                    style={{
                      display: "flex",
                      gap: 9,
                      padding: 8,
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={keyOf(service) in selected}
                      onChange={() => toggleService(service)}
                    />

                    {service.categoryName
                      ? `${service.categoryName} - `
                      : ""}
                    {service.name}
                  </label>
                ))}
              </div>
            </details>
          </Field>

          {/* Time Zone, Date and Duration */}
          <div style={gridStyle}>
            <Field label="Time Zone *">
              <select
                name="timeZone"
                value={form.timeZone}
                onChange={handleChange}
                required
                style={inputStyle}
              >
                <option value="">Select Time Zone</option>

                {US_TIME_ZONES.map((zone) => (
                  <option key={zone.value} value={zone.value}>
                    {zone.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Scheduled Date *">
              <input
                type="date"
                name="scheduledDate"
                value={form.scheduledDate}
                onChange={handleChange}
                min={minScheduledDate}
                max={maxScheduledDate}
                required
                style={inputStyle}
              />
            </Field>

            <Field label="Total Duration (Hours)">
              <input
                value={`${totalDurationHours.toFixed(
                  2
                )} hrs (${duration} min)`}
                readOnly
                style={readOnlyStyle}
              />
            </Field>
          </div>

          {/* Sequential service schedule with drag handle on the left */}
          {serviceKeys.map((key, index) => {
            const service = findService(key);
            const minimumHours = defaultHours(service || {});
            const time = serviceSchedule[key];
            const isFirst = index === 0;
            const isDragging = draggingKey === key;

            return (
              <div
                key={key}
                ref={(el) => {
                  cardRefs.current[key] = el;
                }}
                style={{
                  display: "flex",
                  alignItems: "stretch",
                  gap: 10,
                  marginTop: 12,
                }}
              >
                {/* Left-side drag handle */}
                <div
                  style={{
                    width: 42,
                    minWidth: 42,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <button
                    type="button"
                    disabled={submitting || serviceKeys.length < 2}
                    onPointerDown={(e) => startDrag(key, e)}
                    onContextMenu={(e) => e.preventDefault()}
                    title="Hold and drag to move"
                    aria-label={`Drag to move ${service?.name}`}
                    style={{
                      width: 38,
                      height: 38,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid #cbd5e1",
                      borderRadius: 9,
                      background: isDragging ? "#14344A" : "#fff",
                      cursor:
                        submitting || serviceKeys.length < 2
                          ? "not-allowed"
                          : isDragging
                            ? "grabbing"
                            : "grab",
                      opacity: serviceKeys.length < 2 ? 0.5 : 1,
                      touchAction: "none",
                    }}
                  >
                    <img
                      src={swapIcon}
                      alt="Move service"
                      draggable={false}
                      style={{
                        width: 22,
                        height: 22,
                        objectFit: "contain",
                        filter: isDragging
                          ? "brightness(0) invert(1)"
                          : "none",
                      }}
                    />
                  </button>
                </div>

                {/* Service time box */}
                <div
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: 12,
                    border: "1px solid #dbe4ec",
                    borderRadius: 10,
                    background: "#f8fafc",
                    boxShadow: isDragging
                      ? "0 8px 24px rgba(15,23,42,0.16)"
                      : "none",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      alignItems: "center",
                      marginBottom: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    <strong style={{ color: "#14344A" }}>
                      {index + 1}. {service?.name}
                    </strong>

                    <span
                      style={{
                        color: "#475569",
                        fontSize: 13,
                      }}
                    >
                      Default: {minimumHours} hrs minimum
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit,minmax(160px,1fr))",
                      gap: 12,
                      alignItems: "end",
                    }}
                  >
                    <Field
                      label={
                        isFirst
                          ? "Start Time (from 9:00 AM) *"
                          : "Start Time (automatic)"
                      }
                    >
                      {isFirst ? (
                        <FirstStartTimePicker
                          value={firstStartTime}
                          onChange={updateFirstStartTime}
                        />
                      ) : (
                        <input
                          readOnly
                          value={formatTime12(time?.start || "")}
                          style={readOnlyStyle}
                        />
                      )}
                    </Field>

                    <Field label="Service Hours *">
                      <input
                        type="number"
                        min={minimumHours}
                        step="0.5"
                        value={selected[key]}
                        onChange={(e) =>
                          updateServiceHours(key, e.target.value)
                        }
                        onBlur={() => {
                          if (Number(selected[key]) < minimumHours) {
                            updateServiceHours(
                              key,
                              String(minimumHours)
                            );
                          }
                        }}
                        required
                        style={inputStyle}
                      />
                    </Field>

                    <Field label="Calculated End Time">
                      <input
                        readOnly
                        value={formatTime12(time?.end || "")}
                        style={readOnlyStyle}
                      />
                    </Field>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Care Needs Questionnaire */}
          {assessmentSteps.length > 0 && (
            <div
              style={{
                margin: "22px 0",
                padding: 16,
                border: "1px solid #dbe4ec",
                borderRadius: 14,
                background: "#f8fafc",
              }}
            >
              <h4
                style={{
                  margin: "0 0 5px",
                  color: "#14344A",
                }}
              >
                Care Needs Questionnaire
              </h4>

              <p
                style={{
                  color: "#64748b",
                  fontSize: 12,
                  margin: "0 0 14px",
                }}
              >
                Please Fill In The Care Details Based On The Selected Services.
              </p>

              {assessmentSteps.map((step) => {
                const answers =
                  assessment[step.stepKey] || emptyAnswers();

                const expanded = !!expandedSteps[step.stepKey];

                return (
                  <div
                    key={step.stepKey}
                    style={{
                      marginBottom: 12,
                      border: "1px solid #e2e8f0",
                      borderRadius: 11,
                      overflow: "hidden",
                      background: "#fff",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSteps((previous) => ({
                          ...previous,
                          [step.stepKey]: !previous[step.stepKey],
                        }))
                      }
                      style={{
                        width: "100%",
                        border: "none",
                        background: "#fff",
                        padding: 14,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <span>
                        <strong style={{ color: "#14344A" }}>
                          {step.template.serviceTitle}
                        </strong>

                        <small
                          style={{
                            display: "block",
                            color: "#64748b",
                            marginTop: 3,
                          }}
                        >
                          {step.template.parentTitle}
                        </small>
                      </span>

                      {expanded ? (
                        <ChevronUp size={18} />
                      ) : (
                        <ChevronDown size={18} />
                      )}
                    </button>

                    {expanded && (
                      <div
                        style={{
                          padding: 15,
                          borderTop: "1px solid #e2e8f0",
                        }}
                      >
                        {step.template.intro && (
                          <p
                            style={{
                              color: "#64748b",
                              fontSize: 13,
                            }}
                          >
                            {step.template.intro}
                          </p>
                        )}

                        {step.template.serviceNote && (
                          <p
                            style={{
                              background: "#fff7ed",
                              color: "#9a3412",
                              padding: 10,
                              borderRadius: 8,
                              fontSize: 13,
                            }}
                          >
                            {step.template.serviceNote}
                          </p>
                        )}

                        {step.template.fields.map((field) => (
                          <CareNeedsField
                            key={field.id}
                            field={field}
                            answers={answers}
                            onChange={(next) =>
                              updateStepAnswers(
                                step.stepKey,
                                next
                              )
                            }
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <Field label="Service Location (In Requester Profile )">
            <input
              readOnly
              style={readOnlyStyle}
              value={[
                address.street,
                address.city,
                address.state,
                address.zipCode,
                address.country,
              ]
                .filter(Boolean)
                .join(", ")}
            />
          </Field>

          <Field label="Tasks (one per line)">
            <textarea
              name="tasks"
              rows={3}
              value={form.tasks}
              onChange={handleChange}
              style={inputStyle}
            />
          </Field>

          {!isDirect && (
            <Field label="Broadcast Radius (Miles)">
              <input
                type="number"
                name="radius"
                min="1"
                value={form.radius}
                onChange={handleChange}
                style={inputStyle}
              />

              <small style={{ color: "#94a3b8" }}>
                Caregiver reach is determined by the travel distance in miles and their designated work area.
              </small>
            </Field>
          )}

          <Field label="Special Instructions">
            <textarea
              name="specialInstructions"
              rows={4}
              maxLength={500}
              value={form.specialInstructions}
              onChange={handleChange}
              style={inputStyle}
            />
          </Field>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 12,
              marginTop: 16,
            }}
          >
            <button
              type="button"
              onClick={close}
              disabled={submitting}
              style={{
                ...inputStyle,
                width: "auto",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting || loadingServices}
              style={{
                ...inputStyle,
                width: "auto",
                background: "#14344A",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {submitting
                ? "Sending..."
                : isDirect
                  ? "Send Direct Request"
                  : "Create Broadcast"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateBroadcastModal;


