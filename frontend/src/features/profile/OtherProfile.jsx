import React, { useCallback, useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { Navigate, useParams } from "react-router-dom";

import { useAuth } from "@/features/auth/authContext";

import { getUserProfile } from "./profile.service";
import HighlightRow from "./components/HighlightRow";
import HighlightViewer from "./components/HighlightViewer";
import ProfileHeader from "./components/ProfileHeader";
import ProfileTabs from "./components/ProfileTabs";
import ProfilePostsGrid from "./components/ProfilePostsGrid";

const OtherProfile = () => {
  const { Id } = useParams();
  const { currentUser } = useAuth();

  const [profile, setProfile] = useState({
    user: {},
    posts: [],
    highlights: [],
    restricted: false,
  });
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  const isOwnProfile =
    Boolean(currentUser?.userId) && String(currentUser.userId) === String(Id);

  const fetchUserProfile = useCallback(async () => {
    try {
      const res = await getUserProfile(Id);
      if (res.data.success) {
        setProfile(res.data);
      }
    } catch (error) {
      console.error(error.message || "Failed to fetch profile");
    }
  }, [Id]);

  useEffect(() => {
    if (!isOwnProfile) {
      void fetchUserProfile();
    }
  }, [fetchUserProfile, isOwnProfile]);

  if (isOwnProfile) {
    return <Navigate to="/profile" replace />;
  }

  const { user, posts, highlights, restricted } = profile;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-3 py-4 sm:px-4 sm:py-6">
      <ProfileHeader
        user={user}
        isOwn={false}
        postlength={posts?.length || 0}
        friendsCount={user?.totalFriends || 0}
      />

      {restricted ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Lock size={22} />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            This profile is private
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
            Add {user?.name || "this user"} as a friend to see their posts and
            highlights.
          </p>
        </section>
      ) : (
        <>
          <HighlightRow
            highlights={highlights}
            onOpen={(index) => {
              setViewerIndex(index);
              setViewerOpen(true);
            }}
          />

          <HighlightViewer
            open={viewerOpen}
            onOpenChange={setViewerOpen}
            highlights={highlights}
            initialIndex={viewerIndex}
            user={user}
          />

          <ProfileTabs />

          <ProfilePostsGrid posts={posts} />
        </>
      )}
    </div>
  );
};

export default OtherProfile;
