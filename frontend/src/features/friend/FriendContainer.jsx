import React, { useCallback, useEffect, useRef, useState } from "react";

import { getAllUsers } from "@/features/friend/friend.service";
import FriendHead from "./components/FriendHead";
import FriendTabs from "./components/FriendTabs";
import AddFriendSection from "./AddFriendSection";
import AllFriendSection from "./AllFriendSection";
import FriendRequestSection from "./FriendRequestSection";
import NoDataFriends from "./components/NoDataFriends";

const FriendContainer = () => {
  const [allUsers, setAllUsers] = useState({
    title: "",
    data: [],
  });
  const [activeTab, setActiveTab] = useState("add");
  const allUsersRef = useRef(allUsers);

  useEffect(() => {
    allUsersRef.current = allUsers;
  }, [allUsers]);

  const fetchUser = useCallback(async () => {
    if (allUsersRef.current.title === "Add Friends") {
      return;
    }

    try {
      const res = await getAllUsers();
      if (res.status === 200) {
        setAllUsers({ title: "Add Friends", data: res.data.users });
        setActiveTab("add");
      }
    } catch (error) {
      console.error(error.message);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  return (
    <div className="w-full pb-6">
      <div className="mx-auto w-full max-w-5xl">
        <FriendHead />

        <FriendTabs
          allUsers={allUsers}
          setAllUsers={setAllUsers}
          setActiveTab={setActiveTab}
          activeTab={activeTab}
          fetchUser={fetchUser}
        />

        {allUsers.title === "Add Friends" && (
          <AddFriendSection allUsers={allUsers} />
        )}

        {allUsers.title === "All Friends" && (
          <AllFriendSection allUsers={allUsers} />
        )}

        {allUsers.title === "Friend Request" && (
          <FriendRequestSection allUsers={allUsers} />
        )}

        {allUsers.title && allUsers.data.length === 0 && (
          <NoDataFriends activeTab={activeTab} fetchUser={fetchUser} />
        )}
      </div>
    </div>
  );
};

export default FriendContainer;
