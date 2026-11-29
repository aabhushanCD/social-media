import React from "react";
import { UserCheck, UserPlus, Users } from "lucide-react";

const copy = {
  all: {
    title: "No friends yet",
    description: "Start connecting with people by sending friend requests.",
  },
  requests: {
    title: "No pending requests",
    description: "You don't have any friend requests waiting for you.",
  },
  add: {
    title: "No users to add",
    description: "Check back later for new people to connect with.",
  },
};

const NoDataFriends = ({ activeTab, onFindFriends }) => {
  const content = copy[activeTab] || copy.add;

  return (
    <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
        {activeTab === "all" && <Users size={28} className="text-gray-400" />}
        {activeTab === "requests" && (
          <UserCheck size={28} className="text-gray-400" />
        )}
        {activeTab !== "all" && activeTab !== "requests" && (
          <UserPlus size={28} className="text-gray-400" />
        )}
      </div>

      <h3 className="text-lg font-semibold text-gray-900">{content.title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
        {content.description}
      </p>

      {activeTab === "all" && (
        <button
          type="button"
          onClick={onFindFriends}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          <UserPlus size={16} />
          Find friends
        </button>
      )}
    </div>
  );
};

export default NoDataFriends;
