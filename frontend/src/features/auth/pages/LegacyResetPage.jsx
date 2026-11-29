import { AlertTriangle } from "lucide-react";
import React from "react";
import { Link } from "react-router-dom";

const LegacyResetPage = () => (
  <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
      <AlertTriangle className="mx-auto text-amber-500" size={34} />
      <h1 className="mt-4 text-xl font-semibold text-slate-900">
        This reset link is no longer valid
      </h1>
      <p className="mt-1 text-sm leading-relaxed text-slate-500">
        Request a new password reset link to continue.
      </p>
      <Link
        to="/forget-password"
        className="mt-6 inline-flex rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
      >
        Request a new link
      </Link>
    </div>
  </div>
);

export default LegacyResetPage;
