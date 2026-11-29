import { Heart, Loader2, RefreshCw } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/authContext";
import { getInitials } from "@/utils/getInitials";

import { getPostLikes } from "../../postService";

const PostLikesDialog = ({ open, onOpenChange, postId, total = 0 }) => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [totalCount, setTotalCount] = useState(total);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!open || !postId) {
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    getPostLikes(postId)
      .then((response) => {
        if (cancelled) {
          return;
        }

        const data = response.data ?? {};
        setUsers(data.users ?? []);
        setTotalCount(data.total ?? 0);
        setHasMore(Boolean(data.hasMore));
      })
      .catch((requestError) => {
        if (cancelled) {
          return;
        }

        setUsers([]);
        setError(
          requestError.response?.data?.message ||
            "Could not load the people who liked this post.",
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, postId, retryKey]);

  const openProfile = (userId) => {
    onOpenChange(false);
    navigate(
      String(userId) === String(currentUser?.userId)
        ? "/profile"
        : `/user/profile/${userId}`,
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart size={18} className="fill-red-500 text-red-500" />
            Liked by
          </DialogTitle>
          <DialogDescription>
            {totalCount === 1
              ? "1 person likes this post"
              : `${totalCount} people like this post`}
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-2 max-h-[60vh] overflow-y-auto px-2">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
              <Loader2 size={18} className="animate-spin" />
              Loading likes…
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
              <p className="text-sm text-slate-600">{error}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setRetryKey((previous) => previous + 1)}
              >
                <RefreshCw size={14} />
                Try again
              </Button>
            </div>
          )}

          {!loading && !error && users.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Heart size={20} />
              </span>
              <p className="text-sm text-slate-500">No likes yet.</p>
            </div>
          )}

          {!loading &&
            !error &&
            users.map((user) => {
              const isSelf = String(user._id) === String(currentUser?.userId);

              return (
                <button
                  key={user._id}
                  type="button"
                  onClick={() => openProfile(user._id)}
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-slate-50"
                >
                  <Avatar className="h-10 w-10">
                    {user.imageUrl ? (
                      <AvatarImage
                        src={user.imageUrl}
                        alt={user.name || "User"}
                      />
                    ) : null}
                    <AvatarFallback className="bg-blue-50 text-xs font-semibold text-blue-700">
                      {getInitials(user.name || "User")}
                    </AvatarFallback>
                  </Avatar>

                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">
                    {isSelf ? "You" : user.name}
                  </span>
                </button>
              );
            })}

          {!loading && !error && hasMore && (
            <p className="px-2 pb-2 pt-1 text-center text-xs text-slate-400">
              Showing first {users.length} of {totalCount}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PostLikesDialog;
