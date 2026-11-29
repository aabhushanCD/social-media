import React, { useCallback, useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { Navigate, useParams } from "react-router-dom";

import { useAuth } from "@/features/auth/authContext";

import { getUserProfile } from "./profile.service";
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
          {highlights?.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Highlights
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                  {highlights.length}
                </span>
              </div>

              <div className="flex gap-4 overflow-x-auto pb-1">
                {highlights.map((highlight, index) => (
                  <div
                    key={`${highlight.postId}-${index}`}
                    className="flex flex-shrink-0 flex-col items-center gap-1"
                  >
                    {highlight.mediaUrl ? (
                      <img
                        src={highlight.mediaUrl}
                        alt={highlight.memo || "Highlight"}
                        className="h-20 w-20 rounded-full border-2 border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                        ?
                      </div>
                    )}

                    <span className="max-w-[80px] truncate text-center text-xs text-slate-600">
                      {highlight.memo}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <ProfileTabs />

          <ProfilePostsGrid posts={posts} />
        </>
      )}
    </div>
  );
};

export default OtherProfile;
