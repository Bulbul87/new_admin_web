
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FaEnvelope,
  FaPhone,
  FaCheckCircle,
  FaUserCircle,
  FaStar,
  FaTimes,
} from "react-icons/fa";
import {
  ArrowLeft,
  CalendarDays,
  Pencil,
  Save,
  X,
  FileText,
  Eye,
  ExternalLink,
} from "lucide-react";

import {
  getAllUsers,
  getProfileImage,
  getAdminUserReviews,
  getRequesterProfile,
  updateRequesterProfile,
  uploadAdminProfilePhoto,
  getSignedMediaUrl
} from "../service/admin.service";
import { createAdminBroadcast } from "../service/adminbroadcastservice";
import { serviceApi } from "../service/service_catlog";

import "../css/requester.css";
import { toast } from "react-toastify/unstyled";

interface UserAvatarProps {
  profileImage?: string | null;
}

interface RequesterForm {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phone: string;
  gender: string;
  dateOfBirth: string;
  street: string;
  aptSuite: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  username: string;
  displayName: string;
  aboutYou: string;
  occupation: string;
  medicalNote: string;
  allergies: string;
  basicCareInformation: any;
  requestorHomeServices: any[];
  requestorCarePreferences: any[];
}

const emptyForm: RequesterForm = {
  firstName: "",
  middleName: "",
  lastName: "",
  email: "",
  phone: "",
  gender: "",
  dateOfBirth: "",
  street: "",
  aptSuite: "",
  city: "",
  state: "",
  zipCode: "",
  country: "",
  username: "",
  displayName: "",
  aboutYou: "",
  occupation: "",
  medicalNote: "",
  allergies: "",
  basicCareInformation: {},
  requestorHomeServices: [],
  requestorCarePreferences: [],
};

const UserAvatar: React.FC<UserAvatarProps> = ({ profileImage }) => {
  const [imageError, setImageError] = useState(false);

  const hasImage =
    !!profileImage &&
    profileImage.trim() !== "" &&
    profileImage !== "undefined";

  if (!hasImage || imageError) {
    return (
      <FaUserCircle
        className="text-gray-400"
        style={{
          width: 108,
          height: 108,
          minWidth: 108,
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <img
      src={getProfileImage(profileImage)}
      alt="User Profile"
      width={108}
      height={108}
      crossOrigin="anonymous"
      className="w-10 h-10 rounded-full object-cover"
      style={{
        display: "block",
        width: 108,
        height: 108,
        minWidth: 108,
        minHeight: 108,
        borderRadius: "50%",
        objectFit: "cover",
        flexShrink: 0,
      }}
      onError={() => setImageError(true)}
    />
  );
};

// Handles different possible API response structures.
const extractProfile = (response: any): any => {
  let result = response?.data ?? response;

  if (result?.requester) result = result.requester;
  else if (result?.user) result = result.user;
  else if (result?.profile) result = result.profile;

  return result || {};
};

const toDateInput = (value: any): string => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().split("T")[0];
};


const getDocumentUrl = (fileUrl?: string) => {
  if (!fileUrl) return "";

  if (fileUrl.startsWith("http")) {
    return fileUrl;
  }

  return `https://api.senioramerica.us${fileUrl.startsWith("/") ? "" : "/"
    }${fileUrl}`;
};

const cloneData = <T,>(value: T): T => {
  if (value === null || value === undefined) return value;
  return JSON.parse(JSON.stringify(value));
};

const RequesterDetails: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [requester, setRequester] = useState<any>(null);

  const [loading, setLoading] = useState(true);

  // Edit profile states
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<RequesterForm>(emptyForm);
  const [formError, setFormError] = useState("");

  // Reviews states
  const [showReviews, setShowReviews] = useState(false);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState("");
  const [reviewPage, setReviewPage] = useState(1);
  const [hasNextReviewPage, setHasNextReviewPage] = useState(false);
  const [reviewSummary, setReviewSummary] = useState<any>(null);
  const [totalReviewCount, setTotalReviewCount] = useState(0);

  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState("");
  // CREATE BROADCAST STATES
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastLoading, setBroadcastLoading] = useState(false);
  const [broadcastServicesLoading, setBroadcastServicesLoading] = useState(false);
  const [broadcastServices, setBroadcastServices] = useState<any[]>([]);

  const [broadcastForm, setBroadcastForm] = useState({
    serviceIds: [] as string[],
    serviceHours: {} as Record<string, string>,
    scheduledDate: "",
    startTime: "",
    endTime: "",
    duration: "60",
    street: "",
    city: "",
    state: "",
    zipCode: "",
    country: "USA",
    tasks: "",
    radius: "25",
    specialInstructions: "",
  });

  const calculateDuration = (startTime: string, endTime: string): number => {
    if (!startTime || !endTime) return 0;

    const [startHours, startMinutes] = startTime.split(":").map(Number);
    const [endHours, endMinutes] = endTime.split(":").map(Number);

    const startTotalMinutes = startHours * 60 + startMinutes;
    const endTotalMinutes = endHours * 60 + endMinutes;

    const difference = endTotalMinutes - startTotalMinutes;

    return difference > 0 ? difference : 0;
  };
  useEffect(() => {
    const calculatedDuration = calculateDuration(
      broadcastForm.startTime,
      broadcastForm.endTime
    );

    setBroadcastForm((previous) => ({
      ...previous,
      duration: String(calculatedDuration),
    }));
  }, [broadcastForm.startTime, broadcastForm.endTime]);

  const openBroadcastModal = async () => {
    const address = requester?.address || {};

    setBroadcastForm({
      serviceIds: [],
      serviceHours: {},
      scheduledDate: "",
      startTime: "",
      endTime: "",
      duration: "60",
      street: address.street || "",
      city: address.city || "",
      state: address.state || "",
      zipCode: address.zipCode || "",
      country: address.country || "USA",
      tasks: "",
      radius: "25",
      specialInstructions: "",
    });

    setShowBroadcastModal(true);

    try {
      setBroadcastServicesLoading(true);

      const response: any = await serviceApi.getServiceCatalog({ isActive: true });
      const result = response?.data ?? response;
      const categories = Array.isArray(result?.categories) ? result.categories : [];

      const services = categories.flatMap((category: any) =>
        (Array.isArray(category?.services) ? category.services : [])
          .filter((service: any) => service.isActive !== false)
          .map((service: any) => ({
            ...service,
            categoryId: category.categoryId || category._id || "",
            categoryName: category.categoryName || "",
          }))
      );

      setBroadcastServices(services);

      if (!services.length) {
        toast.error("No active services found in Service Catalog.");
      }
    } catch (error: any) {
      console.error("Failed to load broadcast services:", error);
      toast.error(error?.message || "Unable to load services.");
    } finally {
      setBroadcastServicesLoading(false);
    }
  };

  const handleBroadcastInputChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = event.target;

    setBroadcastForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const getServiceKey = (service: any) => String(service._id || service.servId);

  // Apne catalog ke hours wale field ka naam yahan check karo
  const getServiceHours = (service: any): number =>
    Number(
      service.hours ??
      service.estimatedHours ??
      service.defaultHours ??
      service.minHours ??
      1
    ) || 1;

  const findService = (key: string) =>
    broadcastServices.find((s: any) => getServiceKey(s) === key);

  const applySelection = (
    previous: typeof broadcastForm,
    serviceIds: string[],
    serviceHours: Record<string, string>
  ) => {
    const catalogNames = new Set(broadcastServices.map((s: any) => s.name));

    // Admin ke manually likhe tasks safe rahenge
    const customTasks = previous.tasks
      .split("\n")
      .filter((line) => line.trim() && !catalogNames.has(line.trim()));

    const selectedNames = serviceIds
      .map((key) => findService(key)?.name)
      .filter(Boolean);

    return {
      ...previous,
      serviceIds,
      serviceHours,
      // Duration will now be calculated from Start Time and End Time.
      tasks: [...selectedNames, ...customTasks].join("\n"),
    };
  };

  const toggleBroadcastService = (service: any) => {
    const key = getServiceKey(service);

    setBroadcastForm((previous) => {
      const serviceIds = previous.serviceIds.includes(key)
        ? previous.serviceIds.filter((item) => item !== key)
        : [...previous.serviceIds, key];

      return applySelection(previous, serviceIds, {
        ...previous.serviceHours,
        [key]: previous.serviceHours[key] ?? String(getServiceHours(service)),
      });
    });
  };

  const changeServiceHours = (key: string, hours: string) => {
    setBroadcastForm((previous) =>
      applySelection(previous, previous.serviceIds, {
        ...previous.serviceHours,
        [key]: hours,
      })
    );
  };

  const handleCreateBroadcast = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!id || broadcastLoading) return;

    const { serviceIds, serviceHours, scheduledDate, startTime, endTime } =
      broadcastForm;

    if (!serviceIds.length) {
      return void toast.error("Please select at least one service.");
    }
    if (serviceIds.some((key) => !(Number(serviceHours[key]) > 0))) {
      return void toast.error("Please enter valid hours for each service.");
    }
    if (!scheduledDate) return void toast.error("Please select a scheduled date.");
    if (!startTime || !endTime) {
      return void toast.error("Please select start and end time.");
    }
    if (endTime <= startTime) {
      return void toast.error("End time must be later than start time.");
    }

    const duration = calculateDuration(startTime, endTime);

    if (duration <= 0) {
      return void toast.error(
        "End time must be later than start time."
      );
    }

    const selectedServices = serviceIds.map(findService).filter(Boolean);

    if (selectedServices.length !== serviceIds.length) {
      return void toast.error("Selected service not found.");
    }

    const coords = requester?.location?.coordinates;

    if (
      !Array.isArray(coords) ||
      coords.length !== 2 ||
      (Number(coords[0]) === 0 && Number(coords[1]) === 0)
    ) {
      return void toast.error("Requester ki map location saved nahi hai.");
    }

    try {
      setBroadcastLoading(true);

      const fullAddress = [
        broadcastForm.street,
        broadcastForm.city,
        broadcastForm.state,
        broadcastForm.zipCode,
        broadcastForm.country,
      ]
        .filter(Boolean)
        .join(", ");

      const response: any = await createAdminBroadcast({
        requesterId: id,
        serviceId: selectedServices[0].categoryId,
        pricingLines: serviceIds.map((key) => ({
          serviceId: key,
          categoryId: findService(key)?.categoryId,
          hours: Number(serviceHours[key]),
        })),
        scheduledDate,
        scheduledTime: { start: startTime, end: endTime },
        duration,
        location: {
          address: fullAddress,
          city: broadcastForm.city,
          state: broadcastForm.state,
          zipCode: broadcastForm.zipCode,
          country: broadcastForm.country,
          coordinates: [Number(coords[0]), Number(coords[1])],
        },
        tasks: broadcastForm.tasks
          .split("\n")
          .map((task) => task.trim())
          .filter(Boolean),
        specialInstructions: broadcastForm.specialInstructions.trim(),
        radius: Number(broadcastForm.radius) || 25,
      });

      if (response?.success === false) {
        throw new Error(response?.message || "Broadcast creation failed.");
      }

      toast.success(response?.message || "Broadcast created successfully.");
      setShowBroadcastModal(false);
    } catch (error: any) {
      console.error("Create broadcast error:", error);
      toast.error(
        error?.response?.data?.message ||
        error?.message ||
        "Unable to create broadcast."
      );
    } finally {
      setBroadcastLoading(false);
    }
  };
  const handleViewPOA = async () => {
    try {
      const fileUrl = requester?.powerOfAttorney?.fileUrl;

      if (!fileUrl) {
        toast.error("POA document not found");
        return;
      }

      const signedUrl = await getSignedMediaUrl(fileUrl);

      if (!signedUrl) {
        toast.error("Unable to generate document link");
        return;
      }

      const finalUrl = signedUrl.startsWith("/")
        ? `https://api.senioramerica.us${signedUrl}`
        : signedUrl;

      window.open(finalUrl, "_blank", "noopener,noreferrer");

    } catch (error: any) {
      console.error("POA Error:", error);
      toast.error(error?.message || "Unable to open POA document");
    }
  };
  // Populate form from requester data
  const populateForm = (user: any) => {
    const info = user?.requestorInfo || {};
    const address = user?.address || {};

    setFormData({
      firstName: user?.firstName || "",
      middleName: user?.middleName || "",
      lastName: user?.lastName || "",
      email: user?.email || "",
      phone: user?.phone || "",
      gender: user?.gender || "",
      dateOfBirth: toDateInput(user?.dateOfBirth),


      street: address?.street || "",
      aptSuite: address?.aptSuite || "",
      city: address?.city || "",
      state: address?.state || "",
      zipCode: address?.zipCode || "",
      country: address?.country || "",

      username: info?.username || "",
      displayName: info?.displayName || "",
      aboutYou: info?.aboutYou || "",
      occupation: info?.occupation || "",
      medicalNote: info?.medicalNote || "",
      allergies: info?.allergies || "",
      // Keep the original object and array structures.
      basicCareInformation: cloneData(
        info?.basicCareInformation || {}
      ),

      requestorHomeServices: cloneData(
        user?.requestorHomeServices || []
      ),

      requestorCarePreferences: cloneData(
        user?.requestorCarePreferences || []
      ),
    });
  };

  const fetchRequesterDetails = async () => {
    if (!id) return;

    try {
      setLoading(true);

      let legacyRequester: any = null;
      let profileRequester: any = null;

      // Existing users API is retained for system-managed display fields.
      try {
        const firstRes = await getAllUsers(1, 100);
        let users = [...(firstRes.users || [])];
        const totalPages = firstRes.pagination?.totalPages || 1;

        for (let page = 2; page <= totalPages; page++) {
          const res = await getAllUsers(page, 100);
          users = [...users, ...(res.users || [])];
        }

        legacyRequester = users.find(
          (item: any) =>
            item._id?.toString() === id && item.role === "user"
        );
      } catch (error) {
        console.error("Failed to fetch requester list:", error);
      }

      // Dedicated requester profile API.
      try {
        const response = await getRequesterProfile(id);
        profileRequester = extractProfile(response);
      } catch (error) {
        console.error("Failed to fetch requester profile:", error);
      }

      const combinedRequester = {
        ...(legacyRequester || {}),
        ...(profileRequester || {}),
        // Keep system-managed fields from the existing users API.
        isActive: legacyRequester?.isActive,
        location: legacyRequester?.location,
        liveLocation: legacyRequester?.liveLocation,
        isEmailVerified: legacyRequester?.isEmailVerified,
        isPhoneVerified: legacyRequester?.isPhoneVerified,
        lastLogin: legacyRequester?.lastLogin,
        paymentMethods: legacyRequester?.paymentMethods,
      };

      if (legacyRequester || profileRequester?._id) {
        setRequester(combinedRequester);
        populateForm(combinedRequester);
      } else {
        setRequester(null);
      }
    } catch (error) {
      console.error("Failed to fetch requester details:", error);
      setRequester(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequesterDetails();
  }, [id]);


  const handleProfilePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file || !id || photoUploading) return;

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
      window.alert("Only JPG, JPEG and PNG images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      window.alert("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    const previewUrl = URL.createObjectURL(file);

    try {
      setPhotoUploading(true);
      setPhotoPreview(previewUrl);

      const result = await uploadAdminProfilePhoto(id, file);

      const updatedImage = result?.data?.profileImage;

      if (!updatedImage) {
        throw new Error("Profile photo URL was not returned by server.");
      }

      setRequester((previous: any) => ({
        ...previous,
        profileImage: updatedImage,
      }));

      setPhotoPreview("");

      window.alert("Requester profile photo updated successfully.");
    } catch (error: any) {
      console.error("Profile photo upload failed:", error);

      setPhotoPreview("");

      window.alert(
        error?.message || "Unable to upload profile photo."
      );
    } finally {
      URL.revokeObjectURL(previewUrl);
      setPhotoUploading(false);
      event.target.value = "";
    }
  };
  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const hiddenEditorKeys = new Set([
    "_id",
    "id",
    "serviceId",
    "__v",
  ]);

  const updateStructuredField = (
    field: keyof RequesterForm,
    path: (string | number)[],
    value: any
  ) => {
    setFormData((previous) => {
      const updated: any = cloneData(previous[field]);

      let current = updated;

      for (let i = 0; i < path.length - 1; i++) {
        current = current[path[i]];
      }

      current[path[path.length - 1]] = value;

      return {
        ...previous,
        [field]: updated,
      };
    });
  };

  const renderStructuredEditor = (
    field: keyof RequesterForm,
    value: any,
    path: (string | number)[] = [],
    depth = 0
  ): React.ReactNode => {
    // ARRAY
    if (Array.isArray(value)) {
      const isObjectArray = value.some(
        (item) => item !== null && typeof item === "object"
      );

      // Array of strings/numbers
      if (!isObjectArray) {
        return (
          <div style={{ marginTop: 8 }}>
            <textarea
              value={value.join("\n")}
              rows={Math.max(3, Math.min(value.length + 1, 6))}
              placeholder="Enter one value per line"
              onChange={(event) => {
                const lines = event.target.value
                  .split("\n")
                  .filter((line) => line.trim() !== "");

                const originalType = value[0];

                const updatedValues =
                  typeof originalType === "number"
                    ? lines.map(Number)
                    : lines;

                updateStructuredField(
                  field,
                  path,
                  updatedValues
                );
              }}
              style={{
                ...inputStyle,
                resize: "vertical",
                minHeight: 85,
              }}
            />

            <p style={{ color: "#94a3b8", fontSize: 11, marginTop: 5 }}>
              Enter each value on a separate line.
            </p>
          </div>
        );
      }

      // Array of objects
      return (
        <div style={{ display: "grid", gap: 12, marginTop: 10 }}>
          {value.map((item: any, index: number) => (
            <div
              key={item?._id || item?.id || index}
              style={{
                padding: 16,
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 13,
              }}
            >
              <div
                style={{
                  color: "#14344A",
                  fontWeight: 700,
                  marginBottom: 12,
                  fontSize: 14,
                }}
              >
                {item?.name ||
                  item?.serviceName ||
                  item?.serviceName ||
                  `Item ${index + 1}`}
              </div>

              {renderStructuredEditor(
                field,
                item,
                [...path, index],
                depth + 1
              )}
            </div>
          ))}
        </div>
      );
    }

    // OBJECT
    if (value !== null && typeof value === "object") {
      const entries = Object.entries(value).filter(
        ([key]) => !hiddenEditorKeys.has(key)
      );

      if (!entries.length) {
        return (
          <p style={{ color: "#94a3b8", fontSize: 13 }}>
            No editable details available.
          </p>
        );
      }

      return (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: 15,
            marginTop: depth === 0 ? 0 : 10,
          }}
        >
          {entries.map(([key, item]) => {
            const nested =
              item !== null && typeof item === "object";

            const label = labelFor(key);

            return (
              <div
                key={`${path.join("-")}-${key}`}
                style={{
                  minWidth: 0,
                  gridColumn:
                    nested ? "1 / -1" : undefined,
                  padding: nested ? 14 : 0,
                  background: nested ? "#fbfcfe" : "transparent",
                  border: nested ? "1px solid #e8edf3" : "none",
                  borderRadius: 11,
                }}
              >
                <label style={fieldLabelStyle}>
                  {label}
                </label>

                {nested ? (
                  renderStructuredEditor(
                    field,
                    item,
                    [...path, key],
                    depth + 1
                  )
                ) : typeof item === "boolean" ? (
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 9,
                      padding: 10,
                      border: "1px solid #dbe4ec",
                      borderRadius: 10,
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={item}
                      onChange={(event) =>
                        updateStructuredField(
                          field,
                          [...path, key],
                          event.target.checked
                        )
                      }
                    />
                    <span style={{ color: "#14344A", fontSize: 14 }}>
                      {item ? "Yes" : "No"}
                    </span>
                  </label>
                ) : (

                  <input
                    type={
                      typeof item === "number"
                        ? "number"
                        : "text"
                    }
                    value={
                      item === null || item === undefined
                        ? ""
                        : typeof item === "object"
                          ? JSON.stringify(item)
                          : String(item)
                    }
                    onChange={(event) => {
                      const newValue =
                        typeof item === "number"
                          ? Number(event.target.value)
                          : event.target.value;

                      updateStructuredField(
                        field,
                        [...path, key],
                        newValue
                      );
                    }}
                    style={inputStyle}
                  />

                )}
              </div>
            );
          })}
        </div>
      );
    }

    return null;
  };






  const handleEditProfile = () => {
    populateForm(requester);
    setFormError("");
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    populateForm(requester);
    setFormError("");
    setIsEditing(false);
  };


  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!id || saving) return;

    try {
      setSaving(true);
      setFormError("");

      const payload: any = {
        firstName: formData.firstName.trim(),
        middleName: formData.middleName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth || null,


        address: {
          street: formData.street.trim(),
          aptSuite: formData.aptSuite.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          zipCode: formData.zipCode.trim(),
          country: formData.country.trim(),
        },

        requestorInfo: {
          username: formData.username.trim(),
          displayName: formData.displayName.trim(),
          aboutYou: formData.aboutYou.trim(),
          occupation: formData.occupation.trim(),
          medicalNote: formData.medicalNote.trim(),
          allergies: formData.allergies.trim(),

          // Preserve the complete nested object.
          basicCareInformation: cloneData(
            formData.basicCareInformation
          ),
        },

        // Preserve complete arrays and their nested objects.
        requestorHomeServices: cloneData(
          formData.requestorHomeServices
        ),

        requestorCarePreferences: cloneData(
          formData.requestorCarePreferences
        ),
      };

      const response = await updateRequesterProfile(id, payload);
      const updatedProfile = extractProfile(response);

      const updatedRequester = {
        ...requester,
        ...payload,
        ...(updatedProfile?._id ? updatedProfile : {}),

        // Preserve fields not controlled by profile editing.
        isActive: requester?.isActive,
        location: requester?.location,
        liveLocation: requester?.liveLocation,
        isEmailVerified: requester?.isEmailVerified,
        isPhoneVerified: requester?.isPhoneVerified,
        lastLogin: requester?.lastLogin,
        paymentMethods: requester?.paymentMethods,
      };

      setRequester(updatedRequester);
      populateForm(updatedRequester);
      setIsEditing(false);

      window.alert("Requester profile updated successfully.");
    } catch (error: any) {
      console.error("Failed to update requester profile:", error);

      setFormError(
        error?.message ||
        "Unable to update requester profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };


  // Reviews
  const fetchRequesterReviews = async (page = 1) => {
    if (!id) return;

    try {
      setReviewsLoading(true);
      setReviewsError("");

      const response: any = await getAdminUserReviews(
        id,
        "requester",
        page,
        10
      );

      const reviewList = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.reviews)
            ? response.reviews
            : [];

      setReviews(reviewList);
      setReviewSummary(
        response?.summary || response?.profile?.summary || null
      );

      const totalCount = Number(
        response?.summary?.totalReviews ??
        response?.profile?.summary?.totalReviews ??
        response?.pagination?.total ??
        response?.pagination?.totalReviews ??
        response?.totalReviews ??
        response?.total ??
        0
      );

      setTotalReviewCount(totalCount);
      setReviewPage(page);

      const totalPages = Number(response?.pagination?.totalPages);

      setHasNextReviewPage(
        Number.isFinite(totalPages) && totalPages > 0
          ? page < totalPages
          : reviewList.length === 10
      );
    } catch (error: any) {
      console.error("Failed to fetch requester reviews:", error);
      setReviewsError(
        error?.message || "Unable to load reviews. Please try again."
      );
      setReviews([]);
      setHasNextReviewPage(false);
    } finally {
      setReviewsLoading(false);
    }
  };

  const openRequesterReviews = () => {
    setShowReviews(true);
    setReviewPage(1);
    fetchRequesterReviews(1);
  };

  const closeRequesterReviews = () => {
    setShowReviews(false);
    setReviewsError("");
  };

  const formatReviewDate = (value: any) => {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      });
  };

  // Existing object display helpers
  const hiddenKeys = new Set([
    "_id",
    "id",
    "password",
    "passwordHash",
    "__v",
    "fcmTokens",
    "ssn",
    "ssnLast4",
    "identityData",
    "stripeCustomerId",
    "stripePaymentMethodId",
    "stripeAccountId",
    "stripeConnectAccountId",
    "paymentMethodId",
    "clientSecret",
    "accessToken",
    "refreshToken",
    "otp",
    "phoneOtp",
    "emailOtp",
  ]);

  const labelFor = (key: string) =>
    key
      .replace(/([A-Z])/g, " $1")
      .replace(/[_-]/g, " ")
      .replace(/^./, (char) => char.toUpperCase());

  const isHiddenKey = (key: string) =>
    hiddenKeys.has(key) || /password|secret|token|\bssn\b|otp/i.test(key);

  const formatValue = (value: any): string => {
    if (value === null || value === undefined || value === "") return "N/A";

    if (typeof value === "boolean") return value ? "Yes" : "No";

    if (typeof value === "string" || typeof value === "number") {
      return String(value);
    }

    if (Array.isArray(value)) {
      if (!value.length) return "N/A";

      if (
        value.every(
          (item) =>
            item === null ||
            ["string", "number", "boolean"].includes(typeof item)
        )
      ) {
        return value.map((item) => formatValue(item)).join(", ");
      }

      return `${value.length} item(s)`;
    }

    return "Details available";
  };



  const renderObject = (
    value: any,
    depth = 0
  ): React.ReactNode => {
    if (value === null || value === undefined) return null;

    // PRIMITIVE VALUE
    if (typeof value !== "object") {
      return (
        <span
          style={{
            color: "#14344A",
            fontSize: 13,
            lineHeight: 1.5,
            overflowWrap: "anywhere",
            wordBreak: "break-word",
          }}
        >
          {formatValue(value)}
        </span>
      );
    }

    // ARRAY
    if (Array.isArray(value)) {
      if (!value.length) {
        return (
          <span style={{ color: "#94a3b8", fontSize: 13 }}>
            N/A
          </span>
        );
      }

      const isObjectArray = value.some(
        (item) => item !== null && typeof item === "object"
      );

      // SIMPLE ARRAY
      if (!isObjectArray) {
        return (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 7,
              width: "100%",
              minWidth: 0,
            }}
          >
            {value.map((item, index) => (
              <span
                key={index}
                style={{
                  padding: "6px 10px",
                  borderRadius: 7,
                  background: "#eef5fa",
                  color: "#14344A",
                  fontSize: 12,
                  overflowWrap: "anywhere",
                }}
              >
                {formatValue(item)}
              </span>
            ))}
          </div>
        );
      }

      // ARRAY OF OBJECTS
      return (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
            gap: 10,
            width: "100%",
            minWidth: 0,
            alignItems: "start",
          }}
        >
          {value.map((item: any, index: number) => (
            <div
              key={item?._id || item?.id || index}
              style={{
                minWidth: 0,
                padding: 12,
                border: "1px solid #e5eaf0",
                borderRadius: 10,
                background: "#ffffff",
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  color: "#14344A",
                  fontSize: 16,
                  fontWeight: 700,
                  paddingBottom: 8,
                  marginBottom: 9,
                  borderBottom: "1px solid #edf1f5",
                  overflowWrap: "anywhere",
                }}
              >
                {item?.name ||
                  item?.serviceName ||
                  item?.title ||
                  item?.label ||
                  `Item ${index + 1}`}
              </div>

              {renderObject(item, depth + 1)}
            </div>
          ))}
        </div>
      );
    }

    // FLATTEN NESTED OBJECTS
    const flattenedEntries: {
      key: string;
      value: any;
    }[] = [];

    const flattenObject = (
      obj: any,
      parentLabel = ""
    ) => {
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
        return;
      }

      Object.entries(obj).forEach(([key, item]) => {
        if (
          isHiddenKey(key) ||
          item === undefined ||
          (
            typeof item === "string" &&
            /^[a-f\d]{24}$/i.test(item)
          )
        ) {
          return;
        }

        const currentLabel = parentLabel
          ? `${parentLabel} / ${labelFor(key)}`
          : labelFor(key);

        // Nested plain object: spread its child fields
        if (
          item !== null &&
          typeof item === "object" &&
          !Array.isArray(item)
        ) {
          const previousLength = flattenedEntries.length;

          flattenObject(item, currentLabel);

          // Empty object fallback
          if (flattenedEntries.length === previousLength) {
            flattenedEntries.push({
              key: currentLabel,
              value: null,
            });
          }
        } else {
          flattenedEntries.push({
            key: currentLabel,
            value: item,
          });
        }
      });
    };

    flattenObject(value);

    if (!flattenedEntries.length) {
      return (
        <span style={{ color: "#94a3b8", fontSize: 16 }}>
          No details available
        </span>
      );
    }

    // FINAL RESPONSIVE GRID
    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
          gap: 10,
          width: "100%",
          minWidth: 0,
          alignItems: "start",
        }}
      >
        {flattenedEntries.map(({ key, value }, index) => {
          const isObjectArray =
            Array.isArray(value) &&
            value.some(
              (item) => item !== null && typeof item === "object"
            );

          return (
            <div
              key={`${depth}-${key}-${index}`}
              style={{
                minWidth: 0,
                width: "100%",
                boxSizing: "border-box",
                padding: "14px 15px",
                border: "1px solid #dce8f1",
                borderRadius: 12,
                background: "linear-gradient(145deg, #ffffff 0%, #f9fcff 100%)",
                boxShadow: "0 2px 8px rgba(20, 52, 74, 0.045)",
                transition: "all 0.2s ease",

                // Nested object arrays take complete row width
                gridColumn: isObjectArray ? "1 / -1" : "auto",
              }}
            >
              <p
                style={{
                  margin: "0 0 6px",
                  color: "#64748b",
                  fontSize: 14,
                  fontWeight: 700,
                  textTransform: "capitalize",
                  overflowWrap: "anywhere",
                  wordBreak: "break-word",
                }}
              >
                {key}
              </p>

              {value === null || value === undefined ? (
                <span style={{ color: "#94a3b8", fontSize: 16 }}>
                  N/A
                </span>
              ) : Array.isArray(value) ? (
                renderObject(value, depth + 1)
              ) : (
                <p
                  style={{
                    margin: 0,
                    color: "#14344A",
                    fontSize: 16,
                    lineHeight: 1.5,
                    overflowWrap: "anywhere",
                    wordBreak: "break-word",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {formatValue(value)}
                </p>
              )}
            </div>
          );
        })}
      </div>
    );
  };




  const sectionStyle: React.CSSProperties = {
    background: "#fff",
    borderRadius: 24,
    padding: 26,
    boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
    marginBottom: 24,
  };

  const sectionTitleStyle: React.CSSProperties = {
    color: "#14344A",
    margin: "0 0 18px",
    fontWeight: 700,
    fontSize: 20,
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "11px 13px",
    border: "1px solid #dbe4ec",
    borderRadius: 10,
    outline: "none",
    color: "#14344A",
    background: "#fff",
    fontSize: 14,
    boxSizing: "border-box",
  };

  const fieldLabelStyle: React.CSSProperties = {
    display: "block",
    marginBottom: 7,
    color: "#475569",
    fontSize: 13,
    fontWeight: 600,
  };

  const renderInput = (
    label: string,
    name: keyof RequesterForm,
    type = "text"
  ) => (
    <div style={{ minWidth: 0 }}>
      <label style={fieldLabelStyle}>{label}</label>
      <input
        type={type}
        name={name}
        value={formData[name]}
        onChange={handleInputChange}
        style={inputStyle}
      />
    </div>
  );

  const renderTextarea = (
    label: string,
    name: keyof RequesterForm,
    rows = 3
  ) => (
    <div style={{ minWidth: 0 }}>
      <label style={fieldLabelStyle}>{label}</label>
      <textarea
        name={name}
        value={formData[name]}
        onChange={handleInputChange}
        rows={rows}
        style={{
          ...inputStyle,
          resize: "vertical",
          minHeight: 85,
        }}
      />
    </div>
  );

  if (loading) {
    return (
      <div
        style={{
          marginLeft: 260,
          marginTop: 80,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div className="spinner-border" />
      </div>
    );
  }

  if (!requester) {
    return (
      <div
        style={{
          marginLeft: 260,
          marginTop: 100,
          textAlign: "center",
        }}
      >
        <p>No Requester Found</p>
        <button
          onClick={() => navigate("/users")}
          style={{ cursor: "pointer" }}
        >
          Back to Users
        </button>
      </div>
    );
  }

  const fullName = [
    requester.firstName,
    requester.middleName,
    requester.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      style={{
        marginLeft: 260,
        marginTop: 70,
        minHeight: "100vh",
        background: "#f5f7fb",
        padding: 30,
      }}
    >
      <button
        onClick={() => navigate("/users")}
        className="booking-back-btn"
      >
        <ArrowLeft size={17} /> Back
      </button>

      {/* PROFILE HEADER */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(280px, 350px) minmax(0, 1fr)",
          gap: 25,
          marginBottom: 30,
          marginTop: 4,
        }}
      >
        <div
          style={{
            background: "linear-gradient(to right, #FFFF6D, #8FDAFA)",
            borderRadius: 30,
            padding: "35px 25px",
            textAlign: "center",
            boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {/* REQUESTER PROFILE PHOTO WITH EDIT ICON */}
          <div
            style={{
              position: "relative",
              width: 120,
              height: 120,
            }}
          >
            <div
              style={{
                width: 114,
                height: 114,
                borderRadius: "50%",
                border: "4px solid #fff",
                boxShadow: "0 5px 18px rgba(20,52,74,0.18)",
                overflow: "hidden",
                background: "#fff",
              }}
            >
              <UserAvatar
                key={photoPreview || requester.profileImage || "default"}
                profileImage={photoPreview || requester.profileImage || ""}
              />
            </div>

            {/* EDIT ICON */}
            <label
              title="Change Profile Photo"
              style={{
                position: "absolute",
                right: 2,
                bottom: 5,
                width: 34,
                height: 34,
                borderRadius: "50%",
                background: "#14344A",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "3px solid #fff",
                cursor: photoUploading ? "not-allowed" : "pointer",
                opacity: photoUploading ? 0.6 : 1,
                boxShadow: "0 3px 8px rgba(0,0,0,0.2)",
              }}
            >
              {photoUploading ? (
                <span style={{ fontSize: 10 }}>...</span>
              ) : (
                <Pencil size={16} />
              )}

              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png"
                onChange={handleProfilePhotoUpload}
                disabled={photoUploading}
                style={{ display: "none" }}
              />
            </label>
          </div>

          <h2
            style={{
              color: "#14344A",
              fontWeight: 700,
              fontSize: 24,
              marginBottom: 10,
              marginTop: 15,
            }}
          >
            {fullName || "Requester"}
          </h2>

          <p
            style={{
              margin: 0,
              color: "#14344A",
              overflowWrap: "anywhere",
            }}
          >
            {requester.requestorInfo?.publicRequesterId || ""}
          </p>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              marginTop: 14,
              flexWrap: "wrap",
            }}
          >
            <FaStar color="#9A6700" />

            <span style={{ color: "#14344A", fontWeight: 700 }}>
              {Number(
                reviewSummary?.averageRating ??
                requester.requestorInfo?.rating ??
                requester.rating ??
                0
              ).toFixed(1)}
            </span>

            <span style={{ color: "#14344A" }}>Rating</span>

            <button
              type="button"
              onClick={openRequesterReviews}
              style={{
                border: "none",
                background: "transparent",
                color: "#14344A",
                fontWeight: 700,
                textDecoration: "underline",
                cursor: "pointer",
                padding: 0,
              }}
            >
              {totalReviewCount ||
                reviewSummary?.totalReviews ||
                requester.requestorInfo?.totalReviews ||
                requester.totalReviews ||
                requester.reviewCount ||
                0}{" "}
              Reviews
            </button>
          </div>
        </div>

        {/* REQUESTER DETAILS */}
        <div
          style={{
            background: "#fff",
            borderRadius: 28,
            padding: 30,
            boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
          }}
        >
          <h3
            style={{
              color: "#14344A",
              marginBottom: 25,
              fontWeight: 700,
            }}
          >
            Requester Details
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: "25px 30px",
            }}
          >
            {/* EMAIL */}
            <div style={{ display: "flex", alignItems: "center", gap: 15, minWidth: 0 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  flexShrink: 0,
                  borderRadius: "50%",
                  background: "rgba(143,218,250,0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <FaEnvelope color="#14344A" size={18} />
              </div>

              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, color: "#777", fontSize: 13 }}>
                  Email Address
                </p>
                <h6 style={{ margin: 0, color: "#14344A", marginTop: 4, overflowWrap: "anywhere" }}>
                  {requester.email || "N/A"}
                </h6>
              </div>
            </div>

            {/* PHONE */}
            <div style={{ display: "flex", alignItems: "center", gap: 15, minWidth: 0 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  flexShrink: 0,
                  borderRadius: "50%",
                  background: "rgba(143,218,250,0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <FaPhone color="#14344A" size={18} />
              </div>

              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, color: "#777", fontSize: 13 }}>
                  Phone Number
                </p>
                <h6 style={{ margin: 0, color: "#14344A", marginTop: 4 }}>
                  {requester.phone || "N/A"}
                </h6>
              </div>
            </div>

            {/* DOB */}
            <div style={{ display: "flex", alignItems: "center", gap: 15, minWidth: 0 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  flexShrink: 0,
                  borderRadius: "50%",
                  background: "rgba(143,218,250,0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CalendarDays size={20} color="#14344A" />
              </div>

              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, color: "#777", fontSize: 13 }}>
                  Date of Birth
                </p>
                <h6 style={{ margin: 0, color: "#14344A", marginTop: 4 }}>
                  {requester.dateOfBirth
                    ? new Date(requester.dateOfBirth).toLocaleDateString("en-US", {
                      month: "short",
                      day: "2-digit",
                      year: "numeric",
                    })
                    : "N/A"}
                </h6>
              </div>
            </div>

            {/* ACTIVE STATUS */}
            <div style={{ display: "flex", alignItems: "center", gap: 15, minWidth: 0 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  flexShrink: 0,
                  borderRadius: "50%",
                  background: requester.isActive
                    ? "rgba(0,200,83,0.15)"
                    : "rgba(255,0,0,0.12)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <FaCheckCircle
                  color={requester.isActive ? "green" : "red"}
                  size={18}
                />
              </div>

              <div>
                <p style={{ margin: 0, color: "#777", fontSize: 13 }}>
                  Active Status
                </p>
                <h6
                  style={{
                    margin: 0,
                    marginTop: 4,
                    color: requester.isActive ? "green" : "red",
                  }}
                >
                  {requester.isActive ? "Active" : "Deactive"}
                </h6>
              </div>
            </div>
          </div>
        </div>
      </div>


      {/* EDIT PROFILE BUTTON */}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginBottom: 22,
          gap:10
        }}
      >
        <button
          type="button"
          onClick={handleEditProfile}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            padding: "12px 22px",
            border: "none",
            borderRadius: 12,
            background: "linear-gradient(110deg, #FFFF6D, #8FDAFA)",
            color: "#14344A",
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(20,52,74,0.12)",
          }}
        >
          <Pencil size={17} />
          Edit Profile
        </button>

        <button
          type="button"
          onClick={openBroadcastModal}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            padding: "12px 22px",
            border: "none",
            borderRadius: 12,
            background: "#14344A",
            color: "#fff",
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(20,52,74,0.12)",
          }}
        >
          <CalendarDays size={17} />
          Create Broadcast
        </button>
      </div>

      {/* CREATE BROADCAST MODAL */}
      {showBroadcastModal && (
        <div
          onClick={() => {
            if (!broadcastLoading) setShowBroadcastModal(false);
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10001,
            background: "rgba(15,23,42,0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 850,
              maxHeight: "90vh",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              background: "#fff",
              borderRadius: 20,
              boxShadow: "0 25px 70px rgba(0,0,0,0.3)",
            }}
          >
            {/* HEADER */}
            <div
              style={{
                padding: "20px 25px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid #e8edf3",
              }}
            >
              <div>
                <h3 style={{ color: "#14344A", margin: 0, fontWeight: 800 }}>
                  Create Broadcast
                </h3>
                <p style={{ color: "#64748b", fontSize: 13, margin: "5px 0 0" }}>
                  Create a broadcast request for {fullName || "this requester"}.
                </p>
              </div>

              <button
                type="button"
                disabled={broadcastLoading}
                onClick={() => setShowBroadcastModal(false)}
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  borderRadius: 9,
                  width: 38,
                  height: 38,
                  cursor: "pointer",
                }}
              >
                <X size={19} />
              </button>
            </div>

            {/* FORM */}
            <form
              onSubmit={handleCreateBroadcast}
              style={{
                display: "flex",
                flexDirection: "column",
                minHeight: 0,
                overflow: "hidden",
                flex: 1,
              }}
            >
              <div style={{ padding: 25, overflowY: "auto", flex: 1 }}>
                {/* REQUESTER */}
                <div style={{ marginBottom: 20 }}>
                  <label style={fieldLabelStyle}>Requester</label>
                  <input
                    value={`${fullName} (${id})`}
                    readOnly
                    style={{ ...inputStyle, background: "#f1f5f9" }}
                  />
                </div>


                {/* SERVICE */}
                <div style={{ marginBottom: 20 }}>
                  <label style={fieldLabelStyle}>Select Services *</label>

                  <details>
                    <summary style={{ ...inputStyle, cursor: "pointer" }}>
                      {broadcastServicesLoading
                        ? "Loading services..."
                        : broadcastForm.serviceIds.length
                          ? `${broadcastForm.serviceIds.length} service(s) selected`
                          : "Select services"}
                    </summary>

                    <div
                      style={{
                        maxHeight: 220,
                        overflowY: "auto",
                        border: "1px solid #dbe4ec",
                        borderRadius: 10,
                        marginTop: 6,
                        padding: 8,
                      }}
                    >
                      {broadcastServices.map((service: any) => {
                        const key = getServiceKey(service);

                        return (
                          <label key={key} style={{ display: "flex", gap: 9, padding: 8 }}>
                            <input
                              type="checkbox"
                              checked={broadcastForm.serviceIds.includes(key)}
                              onChange={() => toggleBroadcastService(service)}
                            />
                            {service.categoryName
                              ? `${service.categoryName} - ${service.name}`
                              : service.name}
                          </label>
                        );
                      })}
                    </div>
                  </details>

                  {broadcastForm.serviceIds.map((key) => (
                    <div
                      key={key}
                      style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}
                    >
                      <span style={{ flex: 1, color: "#14344A" }}>{findService(key)?.name}</span>
                      <input
                        type="number"
                        min="1"
                        step="0"
                        value={broadcastForm.serviceHours[key] ?? ""}
                        onChange={(e) => changeServiceHours(key, e.target.value)}
                        style={{ ...inputStyle, width: 100 }}
                      />
                      <span>hrs</span>
                    </div>
                  ))}
                </div>

                {/* SCHEDULE */}
                <h4 style={{ color: "#14344A", fontWeight: 700, marginBottom: 15 }}>
                  Schedule Information
                </h4>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
                    gap: 16,
                    marginBottom: 22,
                  }}
                >
                  <div>
                    <label style={fieldLabelStyle}>Scheduled Date *</label>
                    <input
                      type="date"
                      name="scheduledDate"
                      min={new Date().toLocaleDateString("en-CA")}
                      value={broadcastForm.scheduledDate}
                      onChange={handleBroadcastInputChange}
                      required
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={fieldLabelStyle}>Start Time *</label>
                    <input
                      type="time"
                      name="startTime"
                      value={broadcastForm.startTime}
                      onChange={handleBroadcastInputChange}
                      required
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={fieldLabelStyle}>End Time *</label>
                    <input
                      type="time"
                      name="endTime"
                      value={broadcastForm.endTime}
                      onChange={handleBroadcastInputChange}
                      required
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={fieldLabelStyle}>Duration (Minutes) *</label>
                    <input
                      type="number"
                      name="duration"
                      min="1"
                      value={broadcastForm.duration}
                      readOnly
                      required
                      style={{
                        ...inputStyle,
                        background: "#f1f5f9",
                        cursor: "not-allowed",
                      }}
                    />
                  </div>
                </div>

                {/* LOCATION */}
                <h4 style={{ color: "#14344A", fontWeight: 700, marginBottom: 15 }}>
                  Service Location
                </h4>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
                    gap: 16,
                    marginBottom: 22,
                  }}
                >
                  {(
                    [
                      ["Street Address", "street"],
                      ["City", "city"],
                      ["State", "state"],
                      ["ZIP Code", "zipCode"],
                      ["Country", "country"],
                    ] as const
                  ).map(([label, name]) => (
                    <div key={name}>
                      <label style={fieldLabelStyle}>{label}</label>
                      <input
                        name={name}
                        value={broadcastForm[name]}
                        onChange={handleBroadcastInputChange}
                        style={inputStyle}
                      />
                    </div>
                  ))}
                </div>

                {/* TASKS */}
                <div style={{ marginBottom: 18 }}>
                  <label style={fieldLabelStyle}>Tasks</label>
                  <textarea
                    name="tasks"
                    value={broadcastForm.tasks}
                    onChange={handleBroadcastInputChange}
                    rows={3}
                    placeholder="Enter each task on a separate line"
                    style={{ ...inputStyle, resize: "vertical" }}
                  />
                </div>

                {/* RADIUS */}
                <div style={{ marginBottom: 18 }}>
                  <label style={fieldLabelStyle}>Broadcast Radius (Miles)</label>
                  <input
                    type="number"
                    name="radius"
                    min="1"
                    value={broadcastForm.radius}
                    onChange={handleBroadcastInputChange}
                    style={inputStyle}
                  />
                </div>

                {/* INSTRUCTIONS */}
                <div>
                  <label style={fieldLabelStyle}>Special Instructions</label>
                  <textarea
                    name="specialInstructions"
                    value={broadcastForm.specialInstructions}
                    onChange={handleBroadcastInputChange}
                    rows={4}
                    maxLength={500}
                    placeholder="Enter any additional instructions..."
                    style={{ ...inputStyle, resize: "vertical" }}
                  />
                  <p style={{ color: "#94a3b8", fontSize: 11, textAlign: "right" }}>
                    {broadcastForm.specialInstructions.length}/500
                  </p>
                </div>
              </div>

              {/* FOOTER */}
              <div
                style={{
                  padding: "16px 25px",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 12,
                  borderTop: "1px solid #e8edf3",
                }}
              >
                <button
                  type="button"
                  disabled={broadcastLoading}
                  onClick={() => setShowBroadcastModal(false)}
                  style={{
                    padding: "11px 20px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 10,
                    background: "#fff",
                    color: "#475569",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={broadcastLoading || broadcastServicesLoading}
                  style={{
                    padding: "11px 22px",
                    border: "none",
                    borderRadius: 10,
                    background: "#14344A",
                    color: "#fff",
                    fontWeight: 700,
                    cursor: "pointer",
                    opacity:
                      broadcastLoading || broadcastServicesLoading ? 0.7 : 1,
                  }}
                >
                  {broadcastLoading ? "Creating..." : "Create Broadcast"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* EDIT PROFILE MODAL */}
      {isEditing && (
        <div
          onClick={() => {
            if (!saving) handleCancelEdit();
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-requester-title"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 1050,
              maxHeight: "90vh",
              background: "#ffffff",
              borderRadius: 20,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 25px 70px rgba(0,0,0,0.3)",
            }}
          >
            {/* MODAL HEADER */}
            <div
              style={{
                padding: "20px 26px",
                borderBottom: "1px solid #e8edf3",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#ffffff",
                flexShrink: 0,
              }}
            >
              <div>
                <h3
                  id="edit-requester-title"
                  style={{
                    ...sectionTitleStyle,
                    margin: 0,
                  }}
                >
                  Edit Requester Profile
                </h3>

                <p
                  style={{
                    color: "#64748b",
                    fontSize: 13,
                    margin: "5px 0 0",
                  }}
                >
                  Update requester profile information
                </p>
              </div>

              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                style={{
                  width: 38,
                  height: 38,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "none",
                  background: "#f1f5f9",
                  borderRadius: 9,
                  color: "#475569",
                  cursor: saving ? "not-allowed" : "pointer",
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* EDIT FORM */}
            <form
              id="requester-profile-form"
              onSubmit={handleSaveProfile}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                minHeight: 0,
                overflow: "hidden",
              }}
            >
              {/* FORM SCROLL AREA */}
              <div
                style={{
                  padding: 26,
                  overflowY: "auto",
                  flex: 1,
                  minHeight: 0,
                }}
              >
                {/* ERROR MESSAGE */}
                {formError && (
                  <div
                    style={{
                      padding: 13,
                      marginBottom: 20,
                      borderRadius: 10,
                      color: "#b91c1c",
                      background: "#fef2f2",
                      border: "1px solid #fecaca",
                      fontSize: 14,
                    }}
                  >
                    {formError}
                  </div>
                )}

                {/* BASIC INFORMATION */}
                <h4
                  style={{
                    color: "#14344A",
                    marginBottom: 16,
                    fontWeight: 700,
                  }}
                >
                  Basic Information
                </h4>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 18,
                    marginBottom: 28,
                  }}
                >
                  {renderInput("First Name", "firstName")}
                  {renderInput("Middle Name", "middleName")}
                  {renderInput("Last Name", "lastName")}
                  {renderInput("Email Address", "email", "email")}
                  {renderInput("Phone Number", "phone", "tel")}

                  <div>
                    <label style={fieldLabelStyle}>Gender</label>

                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleInputChange}
                      style={inputStyle}
                    >
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  {renderInput("Date of Birth", "dateOfBirth", "date")}
                </div>

                {/* ADDRESS INFORMATION */}
                <h4
                  style={{
                    color: "#14344A",
                    marginBottom: 16,
                    fontWeight: 700,
                  }}
                >
                  Address Information
                </h4>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 18,
                    marginBottom: 28,
                  }}
                >
                  {renderInput("Street", "street")}
                  {renderInput("Apartment / Suite", "aptSuite")}
                  {renderInput("City", "city")}
                  {renderInput("State", "state")}
                  {renderInput("ZIP Code", "zipCode")}
                  {renderInput("Country", "country")}
                </div>

                {/* REQUESTER INFORMATION */}
                <h4
                  style={{
                    color: "#14344A",
                    marginBottom: 16,
                    fontWeight: 700,
                  }}
                >
                  Requester Information
                </h4>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 18,
                    marginBottom: 28,
                  }}
                >
                  {renderInput("Username", "username")}
                  {renderInput("Display Name", "displayName")}
                  {renderInput("Occupation", "occupation")}
                  {renderTextarea("About You", "aboutYou")}
                  {renderTextarea("Medical Note", "medicalNote")}
                  {renderTextarea("Allergies", "allergies")}
                </div>

                {/* BASIC CARE INFORMATION */}
                <div
                  style={{
                    marginBottom: 28,
                    padding: 20,
                    border: "1px solid #e2e8f0",
                    borderRadius: 16,
                    background: "#fbfdff",
                  }}
                >
                  <h4
                    style={{
                      color: "#14344A",
                      marginBottom: 16,
                      fontWeight: 700,
                    }}
                  >
                    Basic Care Information
                  </h4>

                  {renderStructuredEditor(
                    "basicCareInformation",
                    formData.basicCareInformation
                  )}
                </div>

                {/* HOME SERVICES */}
                <div
                  style={{
                    marginBottom: 28,
                    padding: 20,
                    border: "1px solid #e2e8f0",
                    borderRadius: 16,
                    background: "#fbfdff",
                  }}
                >
                  <h4
                    style={{
                      color: "#14344A",
                      marginBottom: 8,
                      fontWeight: 700,
                    }}
                  >
                    Home Services
                  </h4>

                  <p
                    style={{
                      color: "#64748b",
                      fontSize: 13,
                      marginBottom: 16,
                    }}
                  >
                    Review and edit the selected services and their sub-services.
                  </p>

                  {formData.requestorHomeServices.length > 0 ? (
                    renderStructuredEditor(
                      "requestorHomeServices",
                      formData.requestorHomeServices
                    )
                  ) : (
                    <p style={{ color: "#94a3b8" }}>
                      No home services available.
                    </p>
                  )}
                </div>

                {/* CARE PREFERENCES */}
                <div
                  style={{
                    marginBottom: 10,
                    padding: 20,
                    border: "1px solid #e2e8f0",
                    borderRadius: 16,
                    background: "#fbfdff",
                  }}
                >
                  <h4
                    style={{
                      color: "#14344A",
                      marginBottom: 8,
                      fontWeight: 700,
                    }}
                  >
                    Care Preferences
                  </h4>

                  <p
                    style={{
                      color: "#64748b",
                      fontSize: 13,
                      marginBottom: 16,
                    }}
                  >
                    Review and edit care plans, selected services, care needs and schedules.
                  </p>

                  {formData.requestorCarePreferences.length > 0 ? (
                    renderStructuredEditor(
                      "requestorCarePreferences",
                      formData.requestorCarePreferences
                    )
                  ) : (
                    <p style={{ color: "#94a3b8" }}>
                      No care preferences available.
                    </p>
                  )}
                </div>
              </div>

              {/* MODAL FOOTER */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  alignItems: "center",
                  gap: 12,
                  padding: "16px 26px",
                  borderTop: "1px solid #e8edf3",
                  background: "#ffffff",
                  flexShrink: 0,
                }}
              >
                {/* CANCEL BUTTON */}
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={saving}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "11px 19px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 10,
                    background: "#ffffff",
                    color: "#475569",
                    cursor: saving ? "not-allowed" : "pointer",
                    fontWeight: 600,
                  }}
                >
                  <X size={17} />
                  Cancel
                </button>

                {/* SAVE BUTTON */}
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "11px 20px",
                    border: "none",
                    borderRadius: 10,
                    background: "#14344A",
                    color: "#ffffff",
                    cursor: saving ? "not-allowed" : "pointer",
                    fontWeight: 700,
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* PERSONAL & ACCOUNT INFORMATION */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Personal & Account Information</h3>

        {renderObject({
          address: requester.address,
          location: requester.location,
          liveLocation: requester.liveLocation,
          isEmailVerified: requester.isEmailVerified,
          isPhoneVerified: requester.isPhoneVerified,
          createdAt: requester.createdAt,
          updatedAt: requester.updatedAt,
          lastLogin: requester.lastLogin,
        })}
      </div>

      {/* POWER OF ATTORNEY - VIEW MODE ONLY */}
      {!isEditing && (
        <div style={sectionStyle}>
          {(() => {
            const poa = requester?.powerOfAttorney;
            const documentUrl = getDocumentUrl(poa?.fileUrl);

            return (
              <>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 15,
                    marginBottom: 20,
                  }}
                >
                  <div>
                    <h3 style={{ ...sectionTitleStyle, marginBottom: 5 }}>
                      Power of Attorney
                    </h3>

                    <p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>
                      Requester uploaded Power of Attorney document
                    </p>
                  </div>

                  <span
                    style={{
                      padding: "7px 14px",
                      borderRadius: 20,
                      fontSize: 12,
                      fontWeight: 700,
                      background: poa?.confirmed ? "#dcfce7" : "#fee2e2",
                      color: poa?.confirmed ? "#166534" : "#991b1b",
                    }}
                  >
                    {poa?.confirmed ? "Confirmed" : "Not Confirmed"}
                  </span>
                </div>

                {documentUrl ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 20,
                      flexWrap: "wrap",
                      padding: 20,
                      border: "1px solid #e2e8f0",
                      borderRadius: 15,
                      background: "#f8fafc",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 15,
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          width: 55,
                          height: 55,
                          flexShrink: 0,
                          borderRadius: 12,
                          background: "#fee2e2",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <FileText size={27} color="#dc2626" />
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <h4
                          style={{
                            margin: "0 0 5px",
                            color: "#14344A",
                            fontSize: 15,
                            fontWeight: 700,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {poa?.fileName || "Power of Attorney Document"}
                        </h4>

                        <p
                          style={{
                            margin: 0,
                            color: "#64748b",
                            fontSize: 12,
                          }}
                        >
                          PDF Document
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleViewPOA}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        padding: "11px 20px",
                        border: "none",
                        borderRadius: 10,
                        background: "#14344A",
                        color: "#fff",
                        fontWeight: 700,
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <Eye size={17} />
                      View Document
                      <ExternalLink size={15} />
                    </button>
                  </div>
                ) : (
                  <div
                    style={{
                      padding: 25,
                      textAlign: "center",
                      border: "1px dashed #cbd5e1",
                      borderRadius: 14,
                      background: "#f8fafc",
                      color: "#94a3b8",
                    }}
                  >
                    <FileText size={35} />
                    <p style={{ margin: "10px 0 0" }}>
                      No Power of Attorney document uploaded.
                    </p>
                  </div>
                )}

                {poa && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(220px, 1fr))",
                      gap: 15,
                      marginTop: 20,
                    }}
                  >
                    <div>
                      <p
                        style={{
                          color: "#64748b",
                          fontSize: 12,
                          marginBottom: 5,
                        }}
                      >
                        Confirmation Status
                      </p>
                      <strong style={{ color: "#14344A", fontSize: 14 }}>
                        {poa.confirmed ? "Confirmed" : "Not Confirmed"}
                      </strong>
                    </div>

                    <div>
                      <p
                        style={{
                          color: "#64748b",
                          fontSize: 12,
                          marginBottom: 5,
                        }}
                      >
                        Confirmed At
                      </p>
                      <strong style={{ color: "#14344A", fontSize: 14 }}>
                        {poa.confirmedAt
                          ? new Date(poa.confirmedAt).toLocaleString("en-US")
                          : "N/A"}
                      </strong>
                    </div>

                    <div>
                      <p
                        style={{
                          color: "#64748b",
                          fontSize: 12,
                          marginBottom: 5,
                        }}
                      >
                        Uploaded At
                      </p>
                      <strong style={{ color: "#14344A", fontSize: 14 }}>
                        {poa.uploadedAt
                          ? new Date(poa.uploadedAt).toLocaleString("en-US")
                          : "N/A"}
                      </strong>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}


      {/* REQUESTER INFORMATION */}
      {requester.requestorInfo && (
        <div style={sectionStyle}>
          <h3 style={sectionTitleStyle}>Requester Information</h3>

          {renderObject({
            ...requester.requestorInfo,
            basicCareInformation: undefined,
            requestorHomeServices: undefined,
            requestorCarePreferences: undefined,
          })}
        </div>
      )}


      {/* BASIC CARE INFORMATION */}
      <div
        style={{
          marginBottom: 28,
          padding: 20,
          border: "1px solid #e2e8f0",
          borderRadius: 16,
          background: "#fff",
        }}
      >
        <h4 style={{ color: "#14344A", marginBottom: 16, fontWeight: 700 }}>
          Basic Care Information
        </h4>

        {requester?.requestorInfo?.basicCareInformation &&
          Object.keys(requester.requestorInfo.basicCareInformation).length > 0 ? (
          renderObject(requester.requestorInfo.basicCareInformation)
        ) : (
          <p style={{ color: "#94a3b8", fontSize: 13 }}>
            No basic care information available.
          </p>
        )}
      </div>

      {/* HOME SERVICES */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Home Services</h3>

        {(() => {
          const services =
            requester?.requestorHomeServices ||
            requester?.requestorInfo?.requestorHomeServices ||
            [];

          return Array.isArray(services) && services.length > 0 ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
                gap: 14,
              }}
            >
              {services.map((service: any, index: number) => (
                <div
                  key={service?._id || service?.serviceId || index}
                  style={{
                    minWidth: 0,
                    padding: 15,
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                    background: "#f8fafc",
                  }}
                >
                  <h4
                    style={{
                      color: "#14344A",
                      fontSize: 14,
                      fontWeight: 700,
                      margin: "0 0 12px",
                      paddingBottom: 9,
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    {service?.name ||
                      service?.serviceName ||
                      `Service ${index + 1}`}
                  </h4>

                  {renderObject(service)}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: "#94a3b8", fontSize: 13 }}>
              No home services available.
            </p>
          );
        })()}
      </div>
      {/* CARE PREFERENCES */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Care Preferences</h3>

        {(() => {
          const preferences =
            requester?.requestorCarePreferences ||
            requester?.requestorInfo?.requestorCarePreferences ||
            [];

          return Array.isArray(preferences) && preferences.length > 0 ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 729px), 1fr))",
                gap: 14,
              }}
            >
              {preferences.map((plan: any, index: number) => (
                <div
                  key={plan?._id || plan?.id || index}
                  style={{
                    minWidth: 0,
                    padding: 15,
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                    background: "#f8fafc",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                      marginBottom: 12,
                      paddingBottom: 9,
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <h4
                      style={{
                        color: "#14344A",
                        fontSize: 14,
                        fontWeight: 700,
                        margin: 0,
                      }}
                    >
                      {plan?.name ||
                        plan?.title ||
                        `Care Plan ${index + 1}`}
                    </h4>

                    {typeof plan?.selected === "boolean" && (
                      <span
                        style={{
                          padding: "5px 10px",
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 700,
                          background: plan.selected ? "#dcfce7" : "#f1f5f9",
                          color: plan.selected ? "#166534" : "#64748b",
                        }}
                      >
                        {plan.selected ? "Selected" : "Not Selected"}
                      </span>
                    )}
                  </div>

                  {renderObject(plan)}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: "#94a3b8", fontSize: 13 }}>
              No care preferences available.
            </p>
          );
        })()}
      </div>



      {/* REVIEWS MODAL */}
      {showReviews && (
        <div
          role="presentation"
          onClick={closeRequesterReviews}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(15,23,42,0.58)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 18,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="requester-reviews-title"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 760,
              maxHeight: "88vh",
              overflow: "hidden",
              background: "#fff",
              borderRadius: 20,
              boxShadow: "0 24px 70px rgba(0,0,0,0.25)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                padding: "20px 24px",
                borderBottom: "1px solid #e8edf3",
                background: "linear-gradient(110deg, #f3fbff, #fffde7)",
              }}
            >
              <div>
                <h3
                  id="requester-reviews-title"
                  style={{
                    margin: 0,
                    color: "#14344A",
                    fontSize: 21,
                    fontWeight: 800,
                  }}
                >
                  Requester Reviews
                </h3>

                <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 13 }}>
                  Reviews received by {fullName || "this requester"}
                </p>
              </div>

              <button
                type="button"
                onClick={closeRequesterReviews}
                aria-label="Close reviews"
                style={{
                  width: 38,
                  height: 38,
                  border: "1px solid #dbe4ec",
                  borderRadius: 10,
                  background: "#fff",
                  color: "#14344A",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <FaTimes />
              </button>
            </div>

            <div style={{ padding: 24, overflowY: "auto", minHeight: 220 }}>
              {reviewSummary && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: 15,
                    marginBottom: 18,
                    borderRadius: 14,
                    background: "#f5f9fc",
                    border: "1px solid #e5edf4",
                  }}
                >
                  <FaStar color="#d69e00" size={24} />

                  <div>
                    <div style={{ color: "#14344A", fontWeight: 800, fontSize: 20 }}>
                      {Number(reviewSummary.averageRating || 0).toFixed(1)} / 5
                    </div>

                    <div style={{ color: "#64748b", fontSize: 13 }}>
                      {reviewSummary.totalReviews ?? 0} total reviews
                    </div>
                  </div>
                </div>
              )}

              {reviewsLoading ? (
                <div
                  style={{
                    minHeight: 180,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#64748b",
                    gap: 10,
                  }}
                >
                  <div className="spinner-border" />
                  <span>Loading reviews...</span>
                </div>
              ) : reviewsError ? (
                <div
                  style={{
                    padding: 18,
                    borderRadius: 12,
                    background: "#fff1f2",
                    color: "#be123c",
                    textAlign: "center",
                  }}
                >
                  {reviewsError}

                  <div style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      onClick={() => fetchRequesterReviews(reviewPage)}
                      style={{
                        border: "none",
                        borderRadius: 8,
                        padding: "9px 15px",
                        background: "#14344A",
                        color: "#fff",
                        cursor: "pointer",
                      }}
                    >
                      Try Again
                    </button>
                  </div>
                </div>
              ) : reviews.length === 0 ? (
                <div
                  style={{
                    padding: "48px 16px",
                    textAlign: "center",
                    color: "#64748b",
                  }}
                >
                  <FaStar size={28} color="#cbd5e1" />

                  <p style={{ margin: "12px 0 0", fontWeight: 600 }}>
                    No reviews found for this requester.
                  </p>
                </div>
              ) : (
                <div style={{ display: "grid", gap: 14 }}>
                  {reviews.map((review: any, index: number) => {
                    const reviewer =
                      review.reviewer ||
                      review.reviewedBy ||
                      review.user ||
                      {};

                    const reviewerName =
                      [
                        reviewer.firstName,
                        reviewer.middleName,
                        reviewer.lastName,
                      ]
                        .filter(Boolean)
                        .join(" ") ||
                      reviewer.name ||
                      review.reviewerName ||
                      "Anonymous";

                    const rating = Math.max(
                      0,
                      Math.min(5, Number(review.rating || 0))
                    );

                    return (
                      <div
                        key={review._id || review.id || `${reviewPage}-${index}`}
                        style={{
                          border: "1px solid #e5edf4",
                          borderRadius: 14,
                          padding: 17,
                          background: "#fff",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            gap: 12,
                            flexWrap: "wrap",
                          }}
                        >
                          <div>
                            <div style={{ color: "#14344A", fontWeight: 800 }}>
                              {reviewerName}
                            </div>

                            {reviewer.email && (
                              <div
                                style={{
                                  color: "#64748b",
                                  fontSize: 12,
                                  marginTop: 3,
                                }}
                              >
                                {reviewer.email}
                              </div>
                            )}
                          </div>

                          <div style={{ textAlign: "right" }}>
                            <div
                              style={{
                                display: "flex",
                                gap: 3,
                                justifyContent: "flex-end",
                              }}
                            >
                              {[1, 2, 3, 4, 5].map((star) => (
                                <FaStar
                                  key={star}
                                  color={star <= rating ? "#eab308" : "#dbe2ea"}
                                  size={15}
                                />
                              ))}
                            </div>

                            <div
                              style={{
                                color: "#64748b",
                                fontSize: 12,
                                marginTop: 5,
                              }}
                            >
                              {formatReviewDate(review.createdAt || review.updatedAt)}
                            </div>
                          </div>
                        </div>

                        <p
                          style={{
                            margin: "14px 0 0",
                            color: "#334155",
                            fontSize: 14,
                            lineHeight: 1.65,
                            whiteSpace: "pre-wrap",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {review.comment ||
                            review.review ||
                            "No written comment provided."}
                        </p>

                        {review.booking && (
                          <div
                            style={{
                              marginTop: 12,
                              padding: "9px 11px",
                              borderRadius: 9,
                              background: "#f8fafc",
                              color: "#475569",
                              fontSize: 12,
                            }}
                          >
                            <strong>Booking:</strong>{" "}
                            {typeof review.booking === "object"
                              ? review.booking.bookingId ||
                              review.booking._id ||
                              "Booking details available"
                              : review.booking}
                          </div>
                        )}

                        {review.response?.comment && (
                          <div
                            style={{
                              marginTop: 13,
                              borderLeft: "3px solid #8FDAFA",
                              padding: "9px 12px",
                              background: "#f5fbff",
                              borderRadius: "0 9px 9px 0",
                            }}
                          >
                            <div
                              style={{
                                color: "#14344A",
                                fontWeight: 700,
                                fontSize: 12,
                                marginBottom: 5,
                              }}
                            >
                              Response
                            </div>

                            <div
                              style={{
                                color: "#475569",
                                fontSize: 13,
                                lineHeight: 1.5,
                              }}
                            >
                              {review.response.comment}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                padding: "15px 24px",
                borderTop: "1px solid #e8edf3",
              }}
            >
              <span style={{ color: "#64748b", fontSize: 13 }}>
                Page {reviewPage}
              </span>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  disabled={reviewPage <= 1 || reviewsLoading}
                  onClick={() => fetchRequesterReviews(reviewPage - 1)}
                  style={{
                    padding: "9px 14px",
                    borderRadius: 9,
                    border: "1px solid #dbe4ec",
                    background: reviewPage <= 1 ? "#f1f5f9" : "#fff",
                    color: "#14344A",
                    cursor:
                      reviewPage <= 1 || reviewsLoading
                        ? "not-allowed"
                        : "pointer",
                    opacity: reviewPage <= 1 ? 0.55 : 1,
                  }}
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={!hasNextReviewPage || reviewsLoading}
                  onClick={() => fetchRequesterReviews(reviewPage + 1)}
                  style={{
                    padding: "9px 14px",
                    borderRadius: 9,
                    border: "1px solid #14344A",
                    background: !hasNextReviewPage ? "#e2e8f0" : "#14344A",
                    color: !hasNextReviewPage ? "#64748b" : "#fff",
                    cursor:
                      !hasNextReviewPage || reviewsLoading
                        ? "not-allowed"
                        : "pointer",
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RequesterDetails;
