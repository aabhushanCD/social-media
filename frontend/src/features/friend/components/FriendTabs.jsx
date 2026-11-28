import React from "react";
import { toast } from "sonner";
import { UserCheck, UserPlus, Users } from "lucide-react";

import { getAllFriends, getAllRequest } from "../friend.service";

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

const FriendTabs = ({
  allUsers,
  setAllUsers,
  setActiveTab,
  activeTab,
  fetchUser,
}) => {
  const handleAllFriends = async () => {
    if (allUsers.title === "All Friends") return;

    try {
      const res = await getAllFriends();
      if (res.status === 200) {
        setAllUsers({ title: "All Friends", data: res.data.friend });
        setActiveTab("all");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Problem in getting All friend",
      );
    }
  };

  const handleFriendRequest = async () => {
    if (allUsers.title === "Friend Request") return;

    try {
      const res = await getAllRequest();
      if (res.status === 200) {
        setAllUsers({
          title: "Friend Request",
          data: res.data.receivedRequest,
        });
        setActiveTab("requests");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Problem in getting friend request",
      );
    }
  };

  return (
    <div
      role="group"
      aria-label="Friend sections"
      className="mb-6 grid w-full grid-cols-3 gap-1 rounded-xl border border-gray-200 bg-white p-1.5 shadow-sm"
    >
      <button
        type="button"
        aria-pressed={activeTab === "add"}
        onClick={fetchUser}
        className={tabClass(activeTab === "add")}
      >
        <UserPlus size={18} />
        <span className="truncate">Add friends</span>
      </button>

      <button
        type="button"
        aria-pressed={activeTab === "all"}
        onClick={handleAllFriends}
        className={tabClass(activeTab === "all")}
      >
        <Users size={18} />
        <span className="truncate">All friends</span>
        {activeTab === "all" && (
          <span className={countClass(true)}>{allUsers.data.length}</span>
        )}
      </button>

      <button
        type="button"
        aria-pressed={activeTab === "requests"}
        onClick={handleFriendRequest}
        className={tabClass(activeTab === "requests")}
      >
        <UserCheck size={18} />
        <span className="truncate">Requests</span>
        {activeTab === "requests" && allUsers.data.length > 0 && (
          <span className={countClass(true)}>{allUsers.data.length}</span>
        )}
      </button>
    </div>
  );
};

export default FriendTabs;
