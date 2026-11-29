import React from "react";
import { NavLink } from "react-router-dom";
import { Bell, Lock, Shield, User } from "lucide-react";

const items = [
  { path: "account", name: "Account", icon: User },
  { path: "privacy", name: "Privacy", icon: Lock },
  { path: "security", name: "Security", icon: Shield },
  { path: "notification", name: "Notifications", icon: Bell },
];

const ASidebar = () => (
  <aside className="w-full md:w-56 md:shrink-0">
    <div className="md:sticky md:top-20">
      <div className="mb-3 hidden px-1 md:block">
        <h2 className="text-sm font-semibold text-gray-900">Settings</h2>
        <p className="mt-0.5 text-xs text-gray-500">
          Manage your account and experience.
        </p>
      </div>

      <nav
        aria-label="Settings sections"
        className="flex gap-1 overflow-x-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-sm md:flex-col md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none"
      >
        {items.map(({ path, name, icon }) => {
          const Icon = icon;

          return (
            <NavLink
              key={path}
              to={path}
              end
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors md:px-3 md:py-2.5 ${
                  isActive
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={17}
                    className={isActive ? "text-blue-600" : "text-gray-400"}
                  />
                  {name}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  </aside>
);

export default ASidebar;
