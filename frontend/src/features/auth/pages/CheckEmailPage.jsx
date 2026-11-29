import { MailCheck, Loader } from "lucide-react";
import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { resendVerification } from "../auth.service";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CheckEmailPage = () => {
  const location = useLocation();
  const initialEmail = location.state?.email ?? "";
  const [email, setEmail] = useState(initialEmail);
  const [isLoading, setIsLoading] = useState(false);

  const handleResend = async (event) => {
    event.preventDefault();

    if (!emailPattern.test(email.trim())) {
      toast.error("Enter a valid email address.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await resendVerification(email.trim());
      toast.success(
        response.data?.message ||
          "If this account needs verification, a new link has been sent.",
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
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <MailCheck size={26} />
        </div>

        <h1 className="mt-4 text-2xl font-semibold text-slate-900">
          Check your email
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          We sent a verification link to{" "}
          <span className="font-medium text-slate-700">
            {initialEmail || "your email address"}
          </span>
          . Open it to verify your account.
        </p>

        <form className="mt-6 space-y-3 text-left" onSubmit={handleResend}>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-slate-700">
              Didn&apos;t receive it?
            </span>
            <Input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
            />
          </label>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader className="animate-spin" size={16} />
                Sending
              </>
            ) : (
              "Resend verification email"
            )}
          </Button>
        </form>

        <p className="mt-5 text-xs text-slate-500">
          Already verified?{" "}
          <Link
            to="/login"
            className="font-medium text-blue-600 hover:underline"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default CheckEmailPage;
