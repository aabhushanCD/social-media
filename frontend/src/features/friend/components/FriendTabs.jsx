import React from "react";
import { Loader2, UserCheck, UserPlus, Users } from "lucide-react";

const tabs = [
  { key: "add", label: "Add friends", icon: UserPlus },
  { key: "all", label: "All friends", icon: Users },
  { key: "requests", label: "Requests", icon: UserCheck },
];

const tabClass = (active) =>
  `flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-xs font-medium transition-colors sm:flex-row sm:gap-2 sm:text-sm ${
    active
      ? "bg-blue-50 text-blue-700"
      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
  }`;

const countClass = (active) =>
  `rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
    active ? "bg-white text-blue-700" : "bg-gray-100 text-gray-600"
  }`;

const FriendTabs = ({ activeTab, onTabChange, loading, activeCount }) => (
  <div
    role="group"
    aria-label="Friend sections"
    className="mb-6 grid w-full grid-cols-3 gap-1 rounded-xl border border-gray-200 bg-white p-1.5 shadow-sm"
  >
    {tabs.map((tab) => {
      const Icon = tab.icon;
      const active = activeTab === tab.key;
      const showCount =
        active &&
        activeCount !== null &&
        (tab.key === "all" || (tab.key === "requests" && activeCount > 0));

      return (
        <button
          key={tab.key}
          type="button"
          aria-pressed={active}
          aria-busy={active && loading}
          onClick={() => onTabChange(tab.key)}
          className={tabClass(active)}
        >
          <Icon size={18} />
          <span className="truncate">{tab.label}</span>

          {active && loading ? (
            <Loader2 size={12} className="animate-spin" aria-label="Loading" />
          ) : showCount ? (
            <span className={countClass(true)}>{activeCount}</span>
          ) : null}
        </button>
      );
    })}
  </div>
);

export default FriendTabs;
