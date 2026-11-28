import React from "react";

import FriendGrid from "./components/FriendGrid";
import FriendRequestCart from "./components/FriendRequestCart";

const FriendRequestSection = ({ allUsers }) => (
  <FriendGrid>
    {allUsers?.data?.map((user) => (
      <FriendRequestCart key={user._id} user={user} />
    ))}
  </FriendGrid>
);

export default FriendRequestSection;
