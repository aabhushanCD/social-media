import React from "react";

import ForgetPasswordForm from "../components/ForgetPasswordForm";

const ForgetPassword = () => {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="border-b border-slate-100 pb-4 text-center">
          <h1 className="text-2xl font-semibold text-slate-900">
            Forgot password?
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            We&apos;ll email you a secure reset link.
          </p>
        </div>
        <ForgetPasswordForm />
      </div>
    </div>
  );
};

export default ForgetPassword;
