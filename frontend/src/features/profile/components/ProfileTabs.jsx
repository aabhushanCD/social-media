import { Bookmark, Grid2x2, Tags } from "lucide-react";
import React, { useState } from "react";

const tabs = [
  { key: "posts", label: "Posts", icon: Grid2x2 },
  { key: "saved", label: "Saved", icon: Bookmark },
  { key: "tagged", label: "Tagged", icon: Tags },
];

const ProfileTabs = () => {
  const [activeTab, setActiveTab] = useState("posts");

  return (
    <div className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.key;

        return (
          <button
            key={tab.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => setActiveTab(tab.key)}
            className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium transition sm:text-sm ${
              isActive
                ? "bg-blue-50 text-blue-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
            }`}
          >
            <Icon size={15} />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};

export default ProfileTabs;
