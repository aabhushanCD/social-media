import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Bell,
  ChevronRight,
  Home,
  MessageCircle,
  Settings2,
  Users,
} from "lucide-react";

import { useAuth } from "@/features/auth/authContext";
import { getInitials } from "@/utils/getInitials";

const primaryNav = [
  { name: "Home", path: "/home", icon: Home },
  { name: "Friends", path: "/friend", icon: Users },
  { name: "Messages", path: "/messanger", icon: MessageCircle },
  { name: "Notifications", path: "/notification", icon: Bell },
];

const isActivePath = (pathname, path) => {
  if (path === "/home") {
    return pathname === "/home" || pathname === "/newsfeeds";
  }

  return pathname === path || pathname.startsWith(`${path}/`);
};

const navClassName = (isActive) =>
  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
    isActive
      ? "bg-blue-50 text-blue-600"
      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
  }`;

const LeftSideBar = () => {
  const { currentUser } = useAuth();
  const { pathname } = useLocation();

  if (!currentUser) {
    return null;
  }

  const name = currentUser.name || "Your profile";
  const bio =
    currentUser.bio && currentUser.bio !== "This is your bio"
      ? currentUser.bio
      : "";
  const settingsActive = pathname.startsWith("/setting");

  return (
    <aside className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col bg-white px-3 py-5">
      <Link
        to="/profile"
        className="group mx-1 flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50/70 p-2.5 transition-colors hover:border-blue-100 hover:bg-blue-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
          {currentUser.imageUrl ? (
            <img
              src={currentUser.imageUrl}
              alt={name}
              className="h-full w-full object-cover"
            />
          ) : (
            getInitials(name)
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-gray-900">
            {name}
          </span>
          <span className="mt-0.5 block truncate text-xs text-gray-500">
            {bio || "View your profile"}
          </span>
        </span>

        <ChevronRight
          size={16}
          className="hidden shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5 lg:block"
        />
      </Link>

      <nav aria-label="Main navigation" className="mt-6 flex flex-col gap-1">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          Menu
        </p>

        {primaryNav.map(({ name: itemName, path, icon }) => {
          const active = isActivePath(pathname, path);

          return (
            <Link
              key={path}
              to={path}
              aria-current={active ? "page" : undefined}
              className={navClassName(active)}
            >
              {React.createElement(icon, {
                size: 18,
                className: active ? "text-blue-600" : "text-gray-500",
              })}
              {itemName}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-gray-100 pt-3">
        <Link
          to="/setting/account"
          aria-current={settingsActive ? "page" : undefined}
          className={navClassName(settingsActive)}
        >
          <Settings2
            size={18}
            className={settingsActive ? "text-blue-600" : "text-gray-500"}
          />
          Settings
        </Link>
      </div>
    </aside>
  );
};

export default LeftSideBar;
