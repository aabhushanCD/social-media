import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useAuth } from "../authContext";
import { verifyEmail } from "../auth.service";

const VerifyEmailPage = () => {
  const { setCurrentUser } = useAuth();
  const { token } = useParams();
  const requestedRef = useRef(false);
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (requestedRef.current) {
      return;
    }

    requestedRef.current = true;

    if (!token) {
      setStatus("error");
      setMessage("This verification link is invalid.");
      return;
    }

    verifyEmail(token)
      .then((response) => {
        setCurrentUser((previous) =>
          previous
            ? { ...previous, emailVerifiedAt: new Date().toISOString() }
            : previous,
        );
        setStatus("success");
        setMessage(
          response.data?.message ||
            "Email verified successfully. You can now log in.",
        );
      })
      .catch((error) => {
        setStatus("error");
        setMessage(
          error.response?.data?.message ||
            "This verification link is invalid or has expired.",
        );
      });
  }, [setCurrentUser, token]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        {status === "loading" && (
          <>
            <Loader2 className="mx-auto animate-spin text-blue-600" size={32} />
            <h1 className="mt-4 text-xl font-semibold text-slate-900">
              Verifying your email
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Please wait while we confirm your link.
            </p>
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle2 className="mx-auto text-green-600" size={36} />
            <h1 className="mt-4 text-xl font-semibold text-slate-900">
              Email verified
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              {message}
            </p>
            <Link
              to="/login"
              className="mt-6 inline-flex rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Continue to login
            </Link>
          </>
        )}

        {status === "error" && (
          <>
            <XCircle className="mx-auto text-red-500" size={36} />
            <h1 className="mt-4 text-xl font-semibold text-slate-900">
              Verification failed
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              {message}
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                to="/check-email"
                className="inline-flex justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Resend verification email
              </Link>
              <Link
                to="/login"
                className="text-sm font-medium text-slate-500 hover:text-slate-800"
              >
                Back to login
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmailPage;
