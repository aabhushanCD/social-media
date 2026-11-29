import { useAuth } from "@/features/auth/authContext";

import React, { useEffect, useState } from "react";

import EditProfile from "./components/EditProfile";
import ProfileHeader from "./components/ProfileHeader";
import ProfileHighlights from "./components/ProfileHighlights";
import ProfilePostsGrid from "./components/ProfilePostsGrid";
import ProfileTabs from "./components/ProfileTabs";
import { myPosts } from "../post/postService";

const Profile = () => {
  const [myPost, setMyPost] = useState([]);
  const { currentUser, setCurrentUser } = useAuth();
  const [isEdit, setIsEdit] = useState(false);
  useEffect(() => {
    const fetchMyPosts = async () => {
      try {
        const res = await myPosts();
        setMyPost(res.data.posts);
      } catch (error) {
        console.error(
          error?.response?.data?.message ||
            "Something went wrong while fetching posts",
        );
      }
    };
    fetchMyPosts();
  }, []);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-3 py-4 sm:px-4 sm:py-6">
      <ProfileHeader
        user={currentUser}
        isOwn
        setIsEdit={setIsEdit}
        postlength={myPost?.length}
      />

      <EditProfile
        currentUser={currentUser}
        setCurrentUser={setCurrentUser}
        isEdit={isEdit}
        setIsEdit={setIsEdit}
      />

      <ProfileHighlights myPost={myPost} />

      <ProfileTabs />

      <ProfilePostsGrid posts={myPost} />
    </div>
  );
};

export default Profile;
