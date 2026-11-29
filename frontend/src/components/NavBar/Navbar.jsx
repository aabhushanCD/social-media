import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  User,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/features/auth/authContext";
import { getInitials } from "@/utils/getInitials";

import MenuBar from "../MenuBar";
import NavSearch from "./NavSearch";
import NavNotification from "./NavNotification";

const desktopNav = [
  { label: "Home", path: "/home", icon: Home },
  { label: "Friends", path: "/friend", icon: Users },
  { label: "Messages", path: "/messanger", icon: MessageCircle },
];

const isActivePath = (pathname, path) =>
  path === "/home"
    ? pathname === "/home" || pathname === "/newsfeeds"
    : pathname === path;

const Navbar = () => {
  const { logout, currentUser } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [isMobileMenu, setIsMobileMenu] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const mobileMenuRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target)
      ) {
        setIsMobileMenu(false);
      }

      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setIsMobileMenu(false);
    setIsProfileOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    const success = await logout();

    if (success) {
      toast.success("Logged out successfully");
      navigate("/login");
    }
  };

  const name = currentUser?.name || "Profile";

  return (
    <nav className="relative flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
      <Link
        to="/home"
        className="shrink-0 text-2xl font-semibold tracking-tight text-blue-600 sm:text-3xl"
      >
        Gen-Z
      </Link>

      <div className="hidden items-center gap-1 lg:flex">
        {desktopNav.map(({ label, path, icon }) => {
          const Icon = icon;
          const active = isActivePath(pathname, path);

          return (
            <Link
              key={path}
              to={path}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              <Icon size={17} />
              {label}
            </Link>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <div className="hidden md:block">
          <NavSearch />
        </div>

        <NavNotification />

        <div className="relative hidden md:block" ref={profileRef}>
          <button
            type="button"
            aria-label="Open profile menu"
            aria-expanded={isProfileOpen}
            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-xs font-semibold text-blue-700 ring-2 ring-transparent transition hover:ring-blue-200"
            onClick={() => setIsProfileOpen((previous) => !previous)}
          >
            {currentUser?.imageUrl ? (
              <img
                src={currentUser.imageUrl}
                alt={name}
                className="h-full w-full object-cover"
              />
            ) : (
              getInitials(name)
            )}
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 top-11 z-[90] w-52 overflow-hidden rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl">
              <Link
                to="/profile"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <User size={15} className="text-gray-400" />
                Profile
              </Link>
              <Link
                to="/messanger"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <MessageCircle size={15} className="text-gray-400" />
                Messages
              </Link>
              <Link
                to="/setting"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <Settings size={15} className="text-gray-400" />
                Settings
              </Link>
              <div className="my-1 h-px bg-gray-100" />
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                onClick={handleLogout}
              >
                <LogOut size={15} />
                Log out
              </button>
            </div>
          )}
        </div>

        <div className="relative md:hidden" ref={mobileMenuRef}>
          <button
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={isMobileMenu}
            className="rounded-lg p-2 text-gray-700 transition-colors hover:bg-gray-100"
            onClick={() => setIsMobileMenu((previous) => !previous)}
          >
            {isMobileMenu ? <X size={21} /> : <Menu size={21} />}
          </button>

          {isMobileMenu && (
            <div className="absolute right-0 top-12 z-[90]">
              <MenuBar onNavigate={() => setIsMobileMenu(false)} />
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
