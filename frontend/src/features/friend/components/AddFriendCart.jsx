import React, { useState } from "react";
import { Check, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { sendRequest } from "../friend.service";
import FriendCard from "./FriendCard";

const AddFriendCart = ({ user }) => {
  const [loading, setLoading] = useState(false);
  const [requested, setRequested] = useState(false);

  const handleSendRequest = async () => {
    if (loading || requested) {
      return;
    }

    setLoading(true);

    try {
      await sendRequest(user._id);
      setRequested(true);
      toast.success("Friend request sent");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Could not send the friend request",
      );

      if (error?.response?.status === 409) {
        setRequested(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <FriendCard
      user={user}
      subtitle="Not connected yet"
      action={
        <Button
          type="button"
          variant={requested ? "secondary" : "default"}
          className={`w-full ${
            requested ? "" : "bg-blue-600 text-white hover:bg-blue-700"
          }`}
          disabled={loading || requested}
          onClick={handleSendRequest}
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : requested ? (
            <>
              <Check size={16} />
              Request sent
            </>
          ) : (
            <>
              <UserPlus size={16} />
              Add friend
            </>
          )}
        </Button>
      }
    />
  );
};

export default AddFriendCart;
