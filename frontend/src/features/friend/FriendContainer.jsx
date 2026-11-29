import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  getAllFriends,
  getAllRequest,
  getAllUsers,
} from "@/features/friend/friend.service";

import AddFriendSection from "./AddFriendSection";
import AllFriendSection from "./AllFriendSection";
import FriendRequestSection from "./FriendRequestSection";
import FriendErrorState from "./components/FriendErrorState";
import FriendGridSkeleton from "./components/FriendGridSkeleton";
import FriendHead from "./components/FriendHead";
import FriendTabs from "./components/FriendTabs";
import NoDataFriends from "./components/NoDataFriends";

const tabConfig = {
  add: {
    title: "Add Friends",
    load: getAllUsers,
    select: (response) => response.data.users ?? [],
    errorMessage: "Could not load people to add.",
  },
  all: {
    title: "All Friends",
    load: getAllFriends,
    select: (response) => response.data.friend ?? [],
    errorMessage: "Could not load your friends.",
  },
  requests: {
    title: "Friend Request",
    load: getAllRequest,
    select: (response) => response.data.receivedRequest ?? [],
    errorMessage: "Could not load friend requests.",
  },
};

const FriendContainer = () => {
  const [activeTab, setActiveTab] = useState("add");
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [allUsers, setAllUsers] = useState({ title: "", data: [] });
  const requestIdRef = useRef(0);
  const initialLoadRef = useRef(false);

  const loadTab = useCallback(async (tab) => {
    const config = tabConfig[tab];

    if (!config) {
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setActiveTab(tab);
    setStatus("loading");
    setError("");

    try {
      const response = await config.load();

      if (requestId !== requestIdRef.current) {
        return;
      }

      setAllUsers({
        title: config.title,
        data: config.select(response),
      });
      setStatus("success");
    } catch (requestError) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setError(requestError?.response?.data?.message || config.errorMessage);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (initialLoadRef.current) {
      return;
    }

    initialLoadRef.current = true;
    loadTab("add");
  }, [loadTab]);

  const activeCount = status === "success" ? allUsers.data.length : null;

  return (
    <div className="w-full pb-6">
      <div className="mx-auto w-full max-w-5xl">
        <FriendHead />

        <FriendTabs
          activeTab={activeTab}
          onTabChange={loadTab}
          loading={status === "loading"}
          activeCount={activeCount}
        />

        {status === "loading" && <FriendGridSkeleton />}

        {status === "error" && (
          <FriendErrorState
            message={error}
            onRetry={() => loadTab(activeTab)}
          />
        )}

        {status === "success" && allUsers.data.length === 0 && (
          <NoDataFriends
            activeTab={activeTab}
            onFindFriends={() => loadTab("add")}
          />
        )}

        {status === "success" && allUsers.data.length > 0 && (
          <>
            {activeTab === "add" && <AddFriendSection allUsers={allUsers} />}
            {activeTab === "all" && <AllFriendSection allUsers={allUsers} />}
            {activeTab === "requests" && (
              <FriendRequestSection allUsers={allUsers} />
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default FriendContainer;
