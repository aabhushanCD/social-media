import React from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import FriendCard from "./FriendCard";

const AllFriendCart = ({ user }) => (
  <FriendCard
    user={user}
    subtitle="You are friends"
    action={
      <Button asChild variant="outline" className="w-full">
        <Link to={`/user/profile/${user._id}`}>View profile</Link>
      </Button>
    }
  />
);

export default AllFriendCart;
