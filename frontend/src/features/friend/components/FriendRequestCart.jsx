import React, { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { acceptRequest } from "../friend.service";
import FriendCard from "./FriendCard";

const FriendRequestCart = ({ user }) => {
  const [loading, setLoading] = useState(false);
  const [accepted, setAccepted] = useState(false);

  const handleAcceptRequest = async () => {
    if (loading || accepted) {
      return;
    }

    setLoading(true);

    try {
      await acceptRequest(user._id);
      setAccepted(true);
      toast.success("Friend request accepted");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Could not accept the friend request",
      );

      if (error?.response?.status === 409) {
        setAccepted(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <FriendCard
      user={user}
      subtitle="Wants to connect with you"
      action={
        <Button
          type="button"
          variant={accepted ? "secondary" : "default"}
          className={`w-full ${
            accepted ? "" : "bg-blue-600 text-white hover:bg-blue-700"
          }`}
          disabled={loading || accepted}
          onClick={handleAcceptRequest}
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : accepted ? (
            <>
              <Check size={16} />
              Friends
            </>
          ) : (
            "Accept request"
          )}
        </Button>
      }
    />
  );
};

export default FriendRequestCart;
