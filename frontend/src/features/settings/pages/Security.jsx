import React, { useState } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/authContext";

import { SettingsCard, SettingsHeader } from "../components/SettingsUI";
import { changePassword } from "../settings.service";

const Security = () => {
  const { setCurrentUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.currentPassword || !form.newPassword) {
      toast.error("Enter your current and new password.");
      return;
    }

    if (form.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }

    if (form.currentPassword === form.newPassword) {
      toast.error("New password must be different from the current one.");
      return;
    }

    setSaving(true);

    try {
      await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });

      setCurrentUser(null);
      toast.success("Password changed. Please log in again.");
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not change your password.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-2xl">
      <SettingsHeader
        title="Security"
        description="Update your password and keep your account secure."
      />

      <form onSubmit={handleSubmit}>
        <SettingsCard
          title="Change password"
          description="You will be signed out of this session after changing your password."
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
                  Updating
                </>
              ) : (
                "Update password"
              )}
            </Button>
          }
        >
          <div className="space-y-4">
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium text-gray-700">
                Current password
              </span>
              <Input
                type={showPasswords ? "text" : "password"}
                value={form.currentPassword}
                autoComplete="current-password"
                onChange={(event) =>
                  updateField("currentPassword", event.target.value)
                }
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm">
                <span className="font-medium text-gray-700">New password</span>
                <Input
                  type={showPasswords ? "text" : "password"}
                  value={form.newPassword}
                  autoComplete="new-password"
                  onChange={(event) =>
                    updateField("newPassword", event.target.value)
                  }
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="font-medium text-gray-700">
                  Confirm new password
                </span>
                <Input
                  type={showPasswords ? "text" : "password"}
                  value={form.confirmPassword}
                  autoComplete="new-password"
                  onChange={(event) =>
                    updateField("confirmPassword", event.target.value)
                  }
                />
              </label>
            </div>

            <button
              type="button"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800"
              onClick={() => setShowPasswords((previous) => !previous)}
            >
              {showPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
              {showPasswords ? "Hide passwords" : "Show passwords"}
            </button>

            <p className="text-xs text-gray-500">
              Use at least 8 characters. Password reset email is still a
              prototype feature and may not deliver to real inboxes.
            </p>
          </div>
        </SettingsCard>
      </form>

      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
        <ShieldCheck className="mt-0.5 shrink-0 text-blue-600" size={18} />
        <p className="text-xs leading-relaxed text-blue-900">
          Password changes sign you out. Existing sessions on other devices are
          not revoked yet because the app does not maintain a session store.
        </p>
      </div>
    </div>
  );
};

export default Security;
