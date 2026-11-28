import React from "react";

const FriendGrid = ({ children }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {children}
  </div>
);

export default FriendGrid;
