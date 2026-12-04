import React, { useCallback, useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";

import ChatBox from "@/features/message/ChatBox";
import { getAllFriends } from "../friend/friend.service";
import MessangerBox from "@/features/message/MessangerBox";

const Messanger = () => {
  const [isMiniMessagner, setMiniMessagner] = useState({
    open: false,
    user: {},
  });
  const [allUsers, setAllUsers] = useState([]);
  const [isLoadingFriends, setIsLoadingFriends] = useState(true);
  const [friendsError, setFriendsError] = useState("");

  const fetchUsers = useCallback(async () => {
    setIsLoadingFriends(true);
    setFriendsError("");

    try {
      const res = await getAllFriends();
      setAllUsers(res.data.friend ?? []);
    } catch (error) {
      const message =
        error?.response?.data?.message || "Problem fetching all friends";

      console.error(message);
      setFriendsError(message);
      toast.error(message);
    } finally {
      setIsLoadingFriends(false);
    }
  }, []);
  document.body.style.overflow = "auto";
  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);
  return (
    <div className="flex h-dvh w-full overflow-hidden bg-slate-100">
      <aside
        className={`w-full shrink-0 border-r border-slate-200 bg-white sm:w-[320px] lg:w-[360px] ${
          isMiniMessagner.open ? "hidden sm:block" : ""
        }`}
      >
        <MessangerBox
          allUsers={allUsers}
          selectedUserId={
            isMiniMessagner.open ? isMiniMessagner.user?._id : null
          }
          setMiniChat={setMiniMessagner}
          isLoading={isLoadingFriends}
          error={friendsError}
          onRetry={fetchUsers}
        />
      </aside>

      {isMiniMessagner.open ? (
        <section className="min-w-0 flex-1 overflow-hidden">
          <ChatBox user={isMiniMessagner.user} setMiniChat={setMiniMessagner} />
        </section>
      ) : (
        <section className="hidden min-w-0 flex-1 items-center justify-center sm:flex">
          <div className="max-w-sm px-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
              <MessageCircle size={30} />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-800">
              Select a conversation
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Choose a friend from the sidebar to open your private chat and
              call history.
            </p>
          </div>
        </section>
      )}
    </div>
  );
};

export default Messanger;
