import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, Home, MessageCircle, User, Users } from "lucide-react";

import { useNotifications } from "@/features/notification/NotificationsProvider";

const navItems = [
  { icon: Home, path: "/home", label: "Home" },
  { icon: Users, path: "/friend", label: "Friends" },
  { icon: MessageCircle, path: "/messanger", label: "Messages" },
  { icon: Bell, path: "/notification", label: "Alerts", badge: true },
  { icon: User, path: "/profile", label: "Profile" },
];

const isActivePath = (pathname, path) => {
  if (path === "/home") {
    return pathname === "/home" || pathname === "/newsfeeds";
  }

  if (path === "/profile") {
    return pathname === "/profile";
  }

  return pathname === path;
};

const MobileNav = () => {
  const { pathname } = useLocation();
  const { unreadCount } = useNotifications();

  return (
    <nav
      className="grid grid-cols-5 items-end px-2 pb-safe pt-1.5"
      aria-label="Bottom navigation"
    >
      {navItems.map(({ icon, path, label, badge }) => {
        const Icon = icon;
        const active = isActivePath(pathname, path);

        return (
          <Link
            key={path}
            to={path}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-medium transition-colors ${
              active
                ? "text-blue-600"
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
            }`}
          >
            <span className="relative">
              <Icon size={20} />
              {badge && unreadCount > 0 && (
                <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-semibold leading-none text-white ring-2 ring-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </span>
            <span className={active ? "font-semibold" : ""}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default MobileNav;
