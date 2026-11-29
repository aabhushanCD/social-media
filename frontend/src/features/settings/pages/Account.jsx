import React, { useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, Camera, Loader2, Mail, MailWarning } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/features/auth/authContext";
import {
  requestEmailChange,
  resendVerification,
} from "@/features/auth/auth.service";
import { updateProfile } from "@/features/profile/profile.service";
import { getInitials } from "@/utils/getInitials";

import { SettingsCard, SettingsHeader } from "../components/SettingsUI";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const emptyForm = {
  name: "",
  bio: "",
  phoneNumber: "",
  address: "",
};

const Account = () => {
  const { currentUser, setCurrentUser } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailSaving, setEmailSaving] = useState(false);
  const [resendSaving, setResendSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setForm({
      name: currentUser?.name ?? "",
      bio: currentUser?.bio ?? "",
      phoneNumber:
        currentUser?.phoneNumber === null ||
        currentUser?.phoneNumber === undefined
          ? ""
          : String(currentUser.phoneNumber),
      address: currentUser?.address ?? "",
    });
  }, [currentUser]);

  const preview = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  );

  useEffect(
    () => () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    },
    [preview],
  );

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleRequestEmailChange = async (event) => {
    event.preventDefault();

    if (!emailPattern.test(newEmail.trim())) {
      toast.error("Enter a valid new email address.");
      return;
    }

    if (newEmail.trim().toLowerCase() === currentUser?.email?.toLowerCase()) {
      toast.error("That is already your email address.");
      return;
    }

    setEmailSaving(true);

    try {
      const response = await requestEmailChange(newEmail.trim());
      toast.success(
        response.data?.message ||
          "Check the new inbox for a confirmation link.",
      );
      setNewEmail("");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Could not start the email change. Try again.",
      );
    } finally {
      setEmailSaving(false);
    }
  };

  const handleResendVerification = async () => {
    if (!currentUser?.email) {
      return;
    }

    setResendSaving(true);

    try {
      const response = await resendVerification(currentUser.email);
      toast.success(response.data?.message || "Verification email sent.");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Could not resend the verification email.",
      );
    } finally {
      setResendSaving(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      toast.error("Name is required.");
      return;
    }

    setSaving(true);

    try {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("bio", form.bio);
      formData.append("phoneNumber", form.phoneNumber);
      formData.append("address", form.address);

      if (file) {
        formData.append("profile", file);
      }

      const response = await updateProfile(formData);
      setCurrentUser(response.data.user);
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      toast.success("Account updated.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not update your account.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-2xl">
      <SettingsHeader
        title="Account"
        description="Manage your personal information and profile photo."
      />

      <form onSubmit={handleSave} className="space-y-5">
        <SettingsCard
          title="Profile photo"
          description="This photo appears on your posts, comments, and profile."
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar className="h-20 w-20">
              {preview || currentUser?.imageUrl ? (
                <AvatarImage
                  src={preview || currentUser.imageUrl}
                  alt={currentUser?.name || "Profile"}
                />
              ) : null}
              <AvatarFallback className="bg-blue-100 text-xl font-semibold text-blue-700">
                {getInitials(currentUser?.name || "You")}
              </AvatarFallback>
            </Avatar>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera size={15} />
                Change photo
              </Button>
              <p className="mt-1.5 text-xs text-gray-500">
                JPG, PNG, or WebP. The new photo is applied when you save.
              </p>
            </div>
          </div>
        </SettingsCard>

        <SettingsCard
          title="Personal information"
          description="Your name, bio, phone, and address are only shown where applicable."
          footer={
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              className="bg-blue-600 px-4 text-white hover:bg-blue-700"
            >
              {saving ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Saving
                </>
              ) : (
                "Save changes"
              )}
            </Button>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-gray-700">Full name</span>
              <Input
                value={form.name}
                maxLength={80}
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="Your name"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-gray-700">Email</span>
              <Input value={currentUser?.email ?? ""} disabled readOnly />
              <span className="block text-[11px] text-gray-400">
                Manage your email in the Email address section below.
              </span>
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-gray-700">Phone number</span>
              <Input
                value={form.phoneNumber}
                inputMode="numeric"
                onChange={(event) =>
                  updateField("phoneNumber", event.target.value)
                }
                placeholder="7–15 digits"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-gray-700">Address</span>
              <Input
                value={form.address}
                maxLength={200}
                onChange={(event) => updateField("address", event.target.value)}
                placeholder="City, country"
              />
            </label>
          </div>

          <label className="mt-4 block space-y-1.5 text-sm">
            <span className="font-medium text-gray-700">Bio</span>
            <Textarea
              value={form.bio}
              maxLength={50}
              rows={3}
              onChange={(event) => updateField("bio", event.target.value)}
              placeholder="Write a short bio"
              className="resize-none"
            />
            <span className="block text-right text-[11px] text-gray-400">
              {form.bio.length}/50
            </span>
          </label>
        </SettingsCard>
      </form>

      <div className="mt-5">
        <SettingsCard
          title="Email address"
          description="Your email is used for login, verification, and password recovery."
        >
          <div className="space-y-4">
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-2.5">
                <Mail className="mt-0.5 shrink-0 text-slate-400" size={18} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {currentUser?.email || "No email"}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                    {currentUser?.emailVerifiedAt ? (
                      <>
                        <BadgeCheck size={14} className="text-green-600" />
                        Verified
                      </>
                    ) : (
                      <>
                        <MailWarning size={14} className="text-amber-500" />
                        Not verified
                      </>
                    )}
                  </p>
                </div>
              </div>

              {!currentUser?.emailVerifiedAt && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="shrink-0"
                  disabled={resendSaving}
                  onClick={handleResendVerification}
                >
                  {resendSaving ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    "Resend verification"
                  )}
                </Button>
              )}
            </div>

            {currentUser?.emailVerifiedAt ? (
              <form onSubmit={handleRequestEmailChange} className="space-y-2">
                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium text-slate-700">
                    Change email
                  </span>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      type="email"
                      value={newEmail}
                      onChange={(event) => setNewEmail(event.target.value)}
                      placeholder="new@example.com"
                      className="flex-1"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      className="shrink-0 bg-blue-600 text-white hover:bg-blue-700"
                      disabled={emailSaving}
                    >
                      {emailSaving ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          Sending
                        </>
                      ) : (
                        "Send confirmation"
                      )}
                    </Button>
                  </div>
                </label>
                <p className="text-xs leading-relaxed text-slate-500">
                  A confirmation link will be sent to the new address. Your
                  current email stays active until you confirm it.
                </p>
              </form>
            ) : (
              <p className="text-xs leading-relaxed text-slate-500">
                Verify your current email before changing it.
              </p>
            )}
          </div>
        </SettingsCard>
      </div>
    </div>
  );
};

export default Account;
