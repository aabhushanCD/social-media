import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  Home,
  LogOut,
  MessageCircle,
  Settings,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import NavSearch from "@/components/NavBar/NavSearch";
import { useAuth } from "@/features/auth/authContext";
import { useNotifications } from "@/features/notification/NotificationsProvider";
import { getInitials } from "@/utils/getInitials";

const navItems = [
  { label: "Home", path: "/home", icon: Home },
  { label: "Friends", path: "/friend", icon: Users },
  { label: "Messages", path: "/messanger", icon: MessageCircle },
  { label: "Notifications", path: "/notification", icon: Bell, badge: true },
  { label: "Profile", path: "/profile", icon: User },
  { label: "Settings", path: "/setting", icon: Settings },
];

const isActivePath = (pathname, path) => {
  if (path === "/home") {
    return pathname === "/home" || pathname === "/newsfeeds";
  }

  if (path === "/setting") {
    return pathname.startsWith("/setting");
  }

  return pathname === path;
};

const MenuBar = ({ onNavigate }) => {
  const { currentUser, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const name = currentUser?.name || "Your profile";

  const handleLogout = async () => {
    const success = await logout();

    if (success) {
      toast.success("Logged out successfully");
      navigate("/login");
    }
  };

  return (
    <div className="w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-gray-200 bg-white shadow-xl">
      <Link
        to="/profile"
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-t-2xl border-b border-gray-100 px-4 py-3.5 transition-colors hover:bg-gray-50"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
          {currentUser?.imageUrl ? (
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
          <span className="block text-xs text-gray-500">View your profile</span>
        </span>
      </Link>

      <div className="border-b border-gray-100 p-3">
        <NavSearch onNavigate={onNavigate} />
      </div>

      <nav className="p-2" aria-label="Mobile navigation">
        {navItems.map(({ label, path, icon, badge }) => {
          const Icon = icon;
          const active = isActivePath(pathname, path);

          return (
            <Link
              key={path}
              to={path}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              <Icon
                size={18}
                className={active ? "text-blue-600" : "text-gray-400"}
              />
              <span className="flex-1">{label}</span>
              {badge && unreadCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-semibold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-100 p-2">
        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
          onClick={handleLogout}
        >
          <LogOut size={18} />
          Log out
        </button>
      </div>
    </div>
  );
};

export default MenuBar;
