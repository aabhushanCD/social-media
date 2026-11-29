import { Settings } from "lucide-react";
import React from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { getInitials } from "@/utils/getInitials";

const ProfileHeader = ({
  user,
  isOwn = true,
  postlength = 0,
  friendsCount,
  setIsEdit,
}) => {
  const navigate = useNavigate();
  const name = user?.name || "User";
  const friends = friendsCount ?? user?.friendsCount ?? 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col items-center gap-5 md:flex-row md:items-start md:gap-7">
        <div className="shrink-0">
          {user?.imageUrl ? (
            <img
              src={user.imageUrl}
              alt={`${name}'s profile`}
              className="h-24 w-24 rounded-full border-4 border-slate-100 object-cover shadow-sm sm:h-32 sm:w-32 md:h-36 md:w-36"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-slate-100 bg-blue-50 text-2xl font-semibold text-blue-700 shadow-sm sm:h-32 sm:w-32 sm:text-3xl md:h-36 md:w-36">
              {getInitials(name)}
            </div>
          )}
        </div>

        <div className="min-w-0 w-full flex-1">
          <div className="flex flex-col items-center gap-3 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0 text-center md:text-left">
              <h1 className="truncate text-2xl font-semibold text-slate-900">
                {name}
              </h1>
              <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-400">
                {isOwn ? "Your profile" : "Member profile"}
              </p>
            </div>

            {isOwn && (
              <div className="flex w-full flex-wrap items-center justify-center gap-2 md:w-auto md:justify-end">
                <Button
                  type="button"
                  className="flex-1 bg-blue-600 text-white hover:bg-blue-700 sm:flex-none"
                  onClick={() => setIsEdit(true)}
                >
                  Edit profile
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 sm:flex-none"
                >
                  View archive
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Account settings"
                  title="Account settings"
                  onClick={() => navigate("/setting/account")}
                >
                  <Settings size={18} />
                </Button>
              </div>
            )}
          </div>

          <div className="mt-4 flex justify-center gap-8 border-y border-slate-100 py-3 text-sm text-slate-600 md:justify-start">
            <span>
              <span className="font-semibold text-slate-900">{postlength}</span>{" "}
              posts
            </span>
            <span>
              <span className="font-semibold text-slate-900">{friends}</span>{" "}
              friends
            </span>
          </div>

          <div className="mt-4 text-center text-sm text-slate-600 md:text-left">
            {user?.bio ? (
              <p className="leading-relaxed">{user.bio}</p>
            ) : (
              <p className="text-slate-400">
                {isOwn
                  ? "Add a short bio so friends know more about you."
                  : "No bio added yet."}
              </p>
            )}

            {user?.website && (
              <a
                href={user.website}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block font-medium text-blue-600 hover:underline"
              >
                {user.website}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProfileHeader;
