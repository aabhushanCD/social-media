import React from "react";

import AddFriendCart from "./components/AddFriendCart";
import FriendGrid from "./components/FriendGrid";

const AddFriendSection = ({ allUsers }) => (
  <FriendGrid>
    {allUsers?.data?.map((user) => (
      <AddFriendCart key={user._id} user={user} />
    ))}
  </FriendGrid>
);

export default AddFriendSection;
