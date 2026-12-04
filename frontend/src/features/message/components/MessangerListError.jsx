import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

const MessangerListError = ({ message, onRetry }) => (
  <div
    role="alert"
    className="flex flex-col items-center justify-center px-4 py-10 text-center"
  >
    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
      <AlertCircle size={22} />
    </span>
    <p className="mt-3 text-sm font-medium text-slate-700">
      {message || "Could not load your friends."}
    </p>
    <p className="mt-1 text-xs leading-relaxed text-slate-500">
      Check your connection and try again.
    </p>
    {onRetry ? (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4 gap-1.5"
        onClick={onRetry}
      >
        <RefreshCw size={14} />
        Try again
      </Button>
    ) : null}
  </div>
);

export default MessangerListError;
