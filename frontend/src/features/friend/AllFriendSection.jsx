import React from "react";

import AllFriendCart from "./components/AllFriendCart";
import FriendGrid from "./components/FriendGrid";

const AllFriendSection = ({ allUsers }) => (
  <FriendGrid>
    {allUsers?.data?.map((user) => (
      <AllFriendCart key={user._id} user={user} />
    ))}
  </FriendGrid>
);

export default AllFriendSection;
