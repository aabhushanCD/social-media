import { Phone, PhoneMissed, PhoneOff, Video } from "lucide-react";
import React from "react";

import {
  formatTimelineTime,
  getCallHistoryLabel,
  isNegativeCall,
} from "../message.timeline";

const getCallIcon = (call) => {
  if (call?.type === "video") {
    return Video;
  }

  if (call?.status === "missed") {
    return PhoneMissed;
  }

  if (call?.status === "rejected" || call?.status === "failed") {
    return PhoneOff;
  }

  return Phone;
};

const CallHistoryItem = ({ call, currentUserId }) => {
  const Icon = getCallIcon(call);
  const negative = isNegativeCall(call);
  const time = formatTimelineTime(call?.startedAt ?? call?.createdAt);

  return (
    <div className="flex w-full justify-start py-1">
      <div
        className={`inline-flex max-w-[90%] items-center gap-2 rounded-full px-3 py-1.5 text-xs ${
          negative
            ? "bg-red-50 text-red-600 ring-1 ring-red-100"
            : "bg-white text-slate-600 ring-1 ring-slate-200"
        }`}
      >
        <Icon size={14} className="shrink-0" />
        <span className="truncate">
          {getCallHistoryLabel(call, currentUserId)}
        </span>
        {time && (
          <>
            <span className={negative ? "text-red-300" : "text-slate-400"}>
              ·
            </span>
            <time
              className={`shrink-0 ${
                negative ? "text-red-400" : "text-slate-400"
              }`}
              dateTime={call?.startedAt ?? call?.createdAt}
            >
              {time}
            </time>
          </>
        )}
      </div>
    </div>
  );
};

export default CallHistoryItem;
