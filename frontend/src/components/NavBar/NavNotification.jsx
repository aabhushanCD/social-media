import React, { memo, useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";

import { useNotifications } from "@/features/notification/NotificationsProvider";
import Notification from "@/features/notification/Notification";

const NavNotification = () => {
  const { unreadCount } = useNotifications();
  const [isBellOpen, setIsBellOpen] = useState(false);
  const bellRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setIsBellOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={bellRef}>
      <button
        type="button"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={isBellOpen}
        className="relative rounded-full p-1.5 text-gray-600 transition-colors hover:bg-gray-100 hover:text-blue-600"
        onClick={() => setIsBellOpen((previous) => !previous)}
      >
        <Bell size={19} />

        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isBellOpen && <Notification onClose={() => setIsBellOpen(false)} />}
    </div>
  );
};

export default memo(NavNotification);
