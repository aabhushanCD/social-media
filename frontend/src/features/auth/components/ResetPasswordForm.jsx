import { Eye, EyeOff, Loader } from "lucide-react";
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useAuth } from "../authContext";
import { resetPassword } from "../auth.service";

const ResetPasswordForm = () => {
  const navigate = useNavigate();
  const { setCurrentUser } = useAuth();
  const { token } = useParams();
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!token) {
      toast.error("This reset link is invalid. Please request a new one.");
      return;
    }

    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await resetPassword({
        token,
        password: form.password,
      });

      setCurrentUser(null);
      toast.success(
        response.data?.message ||
          "Password reset successful. You can now log in.",
      );
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "This reset link is invalid or has expired.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
      <label className="space-y-1.5 text-sm">
        <span className="font-medium text-slate-700">New password</span>
        <Input
          placeholder="At least 8 characters"
          type={showPassword ? "text" : "password"}
          value={form.password}
          onChange={(event) => updateField("password", event.target.value)}
          autoComplete="new-password"
          required
        />
      </label>

      <label className="space-y-1.5 text-sm">
        <span className="font-medium text-slate-700">Confirm new password</span>
        <Input
          placeholder="Repeat your password"
          type={showPassword ? "text" : "password"}
          value={form.confirmPassword}
          onChange={(event) =>
            updateField("confirmPassword", event.target.value)
          }
          autoComplete="new-password"
          required
        />
      </label>

      <button
        type="button"
        className="inline-flex items-center gap-1.5 self-start text-xs font-medium text-slate-500 hover:text-slate-800"
        onClick={() => setShowPassword((previous) => !previous)}
      >
        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
        {showPassword ? "Hide passwords" : "Show passwords"}
      </button>

      <Button type="submit" disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader className="animate-spin" size={16} />
            Resetting
          </>
        ) : (
          "Reset password"
        )}
      </Button>
    </form>
  );
};

export default ResetPasswordForm;
