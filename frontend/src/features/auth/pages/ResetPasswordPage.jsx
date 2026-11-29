import React from "react";
import { Link } from "react-router-dom";

import ResetPasswordForm from "../components/ResetPasswordForm";

const ResetPassword = () => {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="border-b border-slate-100 pb-4">
          <h1 className="text-2xl font-semibold text-slate-900">
            Reset password
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose a new password for your account.
          </p>
        </div>

        <div className="mt-5">
          <ResetPasswordForm />
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          Link expired?{" "}
          <Link
            to="/forget-password"
            className="font-medium text-blue-600 hover:underline"
          >
            Request a new one
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPassword;
