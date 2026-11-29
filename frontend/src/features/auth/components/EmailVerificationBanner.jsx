import { MailWarning, Loader2 } from "lucide-react";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "../authContext";
import { resendVerification } from "../auth.service";

const EmailVerificationBanner = () => {
  const { currentUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  if (!currentUser || currentUser.emailVerifiedAt) {
    return null;
  }

  const handleResend = async () => {
    if (!currentUser.email) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await resendVerification(currentUser.email);
      toast.success(
        response.data?.message || "Verification email sent. Check your inbox.",
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Could not resend the verification email.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <MailWarning className="mt-0.5 shrink-0 text-amber-600" size={18} />
        <div>
          <p className="font-medium text-amber-900">Verify your email</p>
          <p className="text-xs text-amber-700">
            Confirm {currentUser.email} to secure your account.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:shrink-0">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="border-amber-300 bg-white text-amber-800 hover:bg-amber-100"
          disabled={isLoading}
          onClick={handleResend}
        >
          {isLoading ? (
            <Loader2 className="animate-spin" size={14} />
          ) : (
            "Resend"
          )}
        </Button>
        <Button
          asChild
          size="sm"
          className="bg-amber-600 text-white hover:bg-amber-700"
        >
          <Link to="/check-email" state={{ email: currentUser.email }}>
            Help
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default EmailVerificationBanner;
