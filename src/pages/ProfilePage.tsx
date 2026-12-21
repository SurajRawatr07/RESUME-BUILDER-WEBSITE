import React, { useState, useEffect, useRef } from "react";
import {
  Edit3,
  Save,
  X,
  Camera,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Linkedin,
  Github,
  Globe,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getInitials } from "@/lib/utils";
import AuthenticatedNavbar from "@/components/layout/AuthenticatedNavbar";

interface ProfileFormState {
  name: string;
  email: string;
  phone: string;
  location: string;
  title: string;
  linkedin: string;
  github: string;
  portfolio: string;
  bio: string;
  avatar: string;
}

type FieldErrors = Partial<Record<keyof ProfileFormState, string>>;

function isValidEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

function isValidPhone(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return true;
  const digits = trimmed.replace(/\D/g, "");
  return /^[+\d()\s.-]+$/.test(trimmed) && digits.length >= 7 && digits.length <= 15;
}

function isValidUrl(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function resizeImageFile(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Unable to read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Image processing unavailable."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [formData, setFormData] = useState<ProfileFormState>({
    name: "",
    email: "",
    phone: "",
    location: "",
    title: "",
    linkedin: "",
    github: "",
    portfolio: "",
    bio: "",
    avatar: "",
  });

  useEffect(() => {
    if (user && !isEditing) {
      setFormData({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        location: user.location || "",
        title: user.title || "",
        linkedin: user.linkedin || "",
        github: user.github || "",
        portfolio: user.portfolio || "",
        bio: user.bio || "",
        avatar: user.avatar || "",
      });
    }
  }, [user, isEditing]);

  if (!user) return null;

  const initials = getInitials(formData.name || user.name);

  const handleFieldChange = (field: keyof ProfileFormState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setFeedback(null);
    if (!file.type.startsWith("image/")) {
      setFeedback({
        type: "error",
        message: "Please select a PNG, JPG, or WebP image file.",
      });
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setFeedback({
        type: "error",
        message: "Profile photo must be smaller than 3 MB.",
      });
      return;
    }

    try {
      const dataUrl = await resizeImageFile(file);
      setFormData((prev) => ({ ...prev, avatar: dataUrl }));
      if (!isEditing) {
        const res = await updateProfile({ avatar: dataUrl });
        if (res.success) {
          setFeedback({
            type: "success",
            message: "Profile photo updated.",
          });
        } else {
          setFeedback({
            type: "error",
            message: res.message || "Could not save profile photo.",
          });
        }
      }
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to process image file.",
      });
    }
  };

  const handleRemovePhoto = async () => {
    setFormData((prev) => ({ ...prev, avatar: "" }));
    if (!isEditing) {
      const res = await updateProfile({ avatar: "" });
      if (res.success) {
        setFeedback({ type: "success", message: "Profile photo removed." });
      }
    }
  };

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};

    if (!formData.name.trim()) {
      errors.name = "Full name is required.";
    }

    if (!formData.email.trim()) {
      errors.email = "Email address is required.";
    } else if (!isValidEmail(formData.email)) {
      errors.email = "Enter a valid email address (e.g., name@example.com).";
    }

    if (!isValidPhone(formData.phone)) {
      errors.phone =
        "Enter a valid phone number (7–15 digits, e.g., +1 555 234 5678).";
    }

    if (!isValidUrl(formData.linkedin)) {
      errors.linkedin = "Enter a full URL starting with https:// or http://.";
    }

    if (!isValidUrl(formData.github)) {
      errors.github = "Enter a full URL starting with https:// or http://.";
    }

    if (!isValidUrl(formData.portfolio)) {
      errors.portfolio = "Enter a full URL starting with https:// or http://.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!validateForm()) {
      setFeedback({
        type: "error",
        message: "Please fix the highlighted fields before saving.",
      });
      return;
    }

    setIsSaving(true);
    try {
      const result = await updateProfile({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        location: formData.location.trim(),
        title: formData.title.trim(),
        linkedin: formData.linkedin.trim(),
        github: formData.github.trim(),
        portfolio: formData.portfolio.trim(),
        bio: formData.bio.trim(),
        avatar: formData.avatar,
      });

      if (result.success) {
        setIsEditing(false);
        setFieldErrors({});
        setFeedback({
          type: "success",
          message: "Profile changes saved successfully.",
        });
      } else {
        setFeedback({
          type: "error",
          message: result.message || "Unable to save profile changes.",
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      location: user.location || "",
      title: user.title || "",
      linkedin: user.linkedin || "",
      github: user.github || "",
      portfolio: user.portfolio || "",
      bio: user.bio || "",
      avatar: user.avatar || "",
    });
    setFieldErrors({});
    setFeedback(null);
    setIsEditing(false);
  };

  const inputBaseClass =
    "w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border bg-white dark:bg-neutral-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600 transition-colors";

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-[#111111] text-slate-900 dark:text-white">
      <AuthenticatedNavbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Top Page Title */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              My Profile
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-neutral-400 mt-1">
              Keep your professional details current so new resumes start pre-filled with accurate contact info.
            </p>
          </div>

          {!isEditing && (
            <button
              type="button"
              id="profile-edit-btn"
              onClick={() => {
                setFeedback(null);
                setIsEditing(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        {/* Status Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`p-4 rounded-xl border flex items-start gap-3 text-sm ${
              feedback.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300"
                : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/60 text-red-800 dark:text-red-300"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Profile Identity & Photo Card */}
        <section className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-slate-200 dark:border-neutral-700 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 flex items-center justify-center text-2xl font-bold">
                {formData.avatar ? (
                  <img
                    src={formData.avatar}
                    alt={formData.name || user.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>

              <input
                ref={fileInputRef}
                id="profile-photo-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </div>

            {/* Identity & Photo Actions */}
            <div className="flex-1 min-w-0 space-y-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white truncate">
                  {user.name}
                </h2>
                <p className="text-sm text-indigo-600 dark:text-indigo-400 font-medium mt-0.5">
                  {user.title || "Add your professional headline"}
                </p>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400 mt-1 truncate">
                  {user.email}
                  {user.location ? ` · ${user.location}` : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <button
                  type="button"
                  id="profile-upload-photo-btn"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-neutral-700 text-xs sm:text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>{formData.avatar ? "Change Photo" : "Upload Photo"}</span>
                </button>

                {formData.avatar && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Profile Details / Edit Form */}
        {isEditing ? (
          <form
            onSubmit={handleSave}
            noValidate
            className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] p-6 space-y-6"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Edit Profile Details
              </h2>
              <p className="text-sm text-slate-500 dark:text-neutral-400 mt-0.5">
                Update your contact information, links, and professional bio.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name */}
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
                >
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleFieldChange("name", e.target.value)}
                  placeholder="Jane Doe"
                  className={`${inputBaseClass} ${
                    fieldErrors.name
                      ? "border-red-500"
                      : "border-slate-300 dark:border-neutral-700"
                  }`}
                />
                {fieldErrors.name && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
                >
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  placeholder="jane@example.com"
                  className={`${inputBaseClass} ${
                    fieldErrors.email
                      ? "border-red-500"
                      : "border-slate-300 dark:border-neutral-700"
                  }`}
                />
                {fieldErrors.email && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              {/* Phone */}
              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
                >
                  Phone Number
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className={`${inputBaseClass} ${
                    fieldErrors.phone
                      ? "border-red-500"
                      : "border-slate-300 dark:border-neutral-700"
                  }`}
                />
                {fieldErrors.phone && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {fieldErrors.phone}
                  </p>
                )}
              </div>

              {/* Location */}
              <div>
                <label
                  htmlFor="profile-location"
                  className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
                >
                  Location
                </label>
                <input
                  id="profile-location"
                  type="text"
                  value={formData.location}
                  onChange={(e) => handleFieldChange("location", e.target.value)}
                  placeholder="San Francisco, CA"
                  className={`${inputBaseClass} border-slate-300 dark:border-neutral-700`}
                />
              </div>

              {/* Professional Headline */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-headline"
                  className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
                >
                  Professional Headline
                </label>
                <input
                  id="profile-headline"
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleFieldChange("title", e.target.value)}
                  placeholder="Senior Software Engineer | Distributed Systems & React"
                  className={`${inputBaseClass} border-slate-300 dark:border-neutral-700`}
                />
              </div>

              {/* LinkedIn */}
              <div>
                <label
                  htmlFor="profile-linkedin"
                  className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
                >
                  LinkedIn Profile URL
                </label>
                <input
                  id="profile-linkedin"
                  type="url"
                  value={formData.linkedin}
                  onChange={(e) => handleFieldChange("linkedin", e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className={`${inputBaseClass} ${
                    fieldErrors.linkedin
                      ? "border-red-500"
                      : "border-slate-300 dark:border-neutral-700"
                  }`}
                />
                {fieldErrors.linkedin && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {fieldErrors.linkedin}
                  </p>
                )}
              </div>

              {/* GitHub */}
              <div>
                <label
                  htmlFor="profile-github"
                  className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
                >
                  GitHub Profile URL
                </label>
                <input
                  id="profile-github"
                  type="url"
                  value={formData.github}
                  onChange={(e) => handleFieldChange("github", e.target.value)}
                  placeholder="https://github.com/username"
                  className={`${inputBaseClass} ${
                    fieldErrors.github
                      ? "border-red-500"
                      : "border-slate-300 dark:border-neutral-700"
                  }`}
                />
                {fieldErrors.github && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {fieldErrors.github}
                  </p>
                )}
              </div>

              {/* Portfolio */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-portfolio"
                  className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
                >
                  Portfolio Website URL
                </label>
                <input
                  id="profile-portfolio"
                  type="url"
                  value={formData.portfolio}
                  onChange={(e) => handleFieldChange("portfolio", e.target.value)}
                  placeholder="https://yourportfolio.com"
                  className={`${inputBaseClass} ${
                    fieldErrors.portfolio
                      ? "border-red-500"
                      : "border-slate-300 dark:border-neutral-700"
                  }`}
                />
                {fieldErrors.portfolio && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {fieldErrors.portfolio}
                  </p>
                )}
              </div>

              {/* Short Professional Bio */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-bio"
                  className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
                >
                  Short Professional Bio
                </label>
                <textarea
                  id="profile-bio"
                  rows={4}
                  value={formData.bio}
                  onChange={(e) => handleFieldChange("bio", e.target.value)}
                  placeholder="Summarize your career focus, years of experience, and areas of expertise..."
                  className={`${inputBaseClass} min-h-[104px] border-slate-300 dark:border-neutral-700 resize-y`}
                />
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-neutral-800">
              <button
                type="button"
                id="profile-cancel-btn"
                onClick={handleCancel}
                disabled={isSaving}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-neutral-700 text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Cancel</span>
              </button>

              <button
                type="submit"
                id="profile-save-btn"
                disabled={isSaving}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            {/* Contact & Professional Overview */}
            <section className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] p-6 space-y-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Contact &amp; Professional Information
              </h2>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                      Email Address
                    </dt>
                    <dd className="text-slate-900 dark:text-white mt-0.5 break-all">
                      {user.email}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                      Phone Number
                    </dt>
                    <dd className="text-slate-900 dark:text-white mt-0.5">
                      {user.phone || (
                        <span className="text-slate-400 dark:text-neutral-500">
                          Not provided
                        </span>
                      )}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                      Location
                    </dt>
                    <dd className="text-slate-900 dark:text-white mt-0.5">
                      {user.location || (
                        <span className="text-slate-400 dark:text-neutral-500">
                          Not provided
                        </span>
                      )}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Briefcase className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                      Professional Headline
                    </dt>
                    <dd className="text-slate-900 dark:text-white mt-0.5">
                      {user.title || (
                        <span className="text-slate-400 dark:text-neutral-500">
                          Not provided
                        </span>
                      )}
                    </dd>
                  </div>
                </div>
              </dl>

              <div className="pt-4 border-t border-slate-100 dark:border-neutral-800">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-2">
                  Short Professional Bio
                </h3>
                <p className="text-sm text-slate-700 dark:text-neutral-300 leading-relaxed whitespace-pre-line">
                  {user.bio || (
                    <span className="text-slate-400 dark:text-neutral-500">
                      No bio added yet. Click &ldquo;Edit Profile&rdquo; to add a concise summary of your experience.
                    </span>
                  )}
                </p>
              </div>
            </section>

            {/* Professional Links */}
            <section className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Online Profiles &amp; Portfolio
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                {[
                  {
                    label: "LinkedIn",
                    value: user.linkedin,
                    icon: Linkedin,
                  },
                  {
                    label: "GitHub",
                    value: user.github,
                    icon: Github,
                  },
                  {
                    label: "Portfolio Website",
                    value: user.portfolio,
                    icon: Globe,
                  },
                ].map((link) => {
                  const Icon = link.icon;
                  return (
                    <div
                      key={link.label}
                      className="p-3.5 rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-900/40"
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-1.5">
                        <Icon className="w-3.5 h-3.5" />
                        <span>{link.label}</span>
                      </div>
                      {link.value ? (
                        <a
                          href={link.value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline break-all font-medium"
                        >
                          <span className="truncate max-w-[200px]">{link.value}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-slate-400 dark:text-neutral-500">
                          Not added
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
