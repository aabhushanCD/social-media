import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Loader2,
  RefreshCw,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  acceptRequest,
  getAllFriends,
  getAllRequest,
  getAllUsers,
  sendRequest,
} from "@/features/friend/friend.service";
import { getInitials } from "@/utils/getInitials";

const MAX_REQUESTS = 3;
const MAX_SUGGESTIONS = 3;

const cardClass = "rounded-2xl border border-gray-200 bg-white p-4 shadow-sm";

const getList = (result, key) => {
  if (result.status !== "fulfilled") {
    return [];
  }

  const value = result.value?.data?.[key];
  return Array.isArray(value) ? value : [];
};

const UserRow = ({ user, action, pending, disabled, onAction }) => {
  const name = user.name || "User";
  const isAccept = action === "accept";

  return (
    <div className="flex items-center gap-3">
      <Avatar className="h-9 w-9 shrink-0">
        {user.imageUrl ? <AvatarImage src={user.imageUrl} alt={name} /> : null}
        <AvatarFallback className="bg-blue-100 text-xs font-semibold text-blue-700">
          {getInitials(name)}
        </AvatarFallback>
      </Avatar>

      <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-800">
        {name}
      </p>

      <Button
        type="button"
        size="sm"
        variant={isAccept ? "secondary" : "outline"}
        className="h-8 shrink-0 px-2.5 text-xs"
        disabled={disabled || pending}
        aria-label={
          isAccept
            ? `Accept friend request from ${name}`
            : `Send friend request to ${name}`
        }
        onClick={() => onAction(user)}
      >
        {pending ? (
          <Loader2 size={14} className="animate-spin" />
        ) : isAccept ? (
          <>
            <Check size={14} />
            Accept
          </>
        ) : (
          <>
            <UserPlus size={14} />
            Add
          </>
        )}
      </Button>
    </div>
  );
};

const SidebarSkeleton = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Loading your network">
    {[0, 1].map((item) => (
      <div key={item} className={cardClass}>
        <Skeleton className="h-4 w-28" />
        <div className="mt-4 space-y-3">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
    ))}
  </div>
);

const RightSideBar = () => {
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadNetwork = async () => {
      setLoading(true);
      setError("");

      const results = await Promise.allSettled([
        getAllFriends(),
        getAllRequest(),
        getAllUsers(),
      ]);

      if (cancelled) {
        return;
      }

      const nextFriends = getList(results[0], "friend");
      const nextRequests = getList(results[1], "receivedRequest");
      const nextUsers = getList(results[2], "users");

      const friendIds = new Set(
        nextFriends.map((friend) => String(friend._id)),
      );
      const requestIds = new Set(
        nextRequests.map((request) => String(request._id)),
      );

      setFriends(nextFriends);
      setRequests(nextRequests);
      setSuggestions(
        nextUsers
          .filter(
            (user) =>
              !friendIds.has(String(user._id)) &&
              !requestIds.has(String(user._id)),
          )
          .slice(0, MAX_SUGGESTIONS),
      );

      const allFailed = results.every((result) => result.status === "rejected");
      setError(
        allFailed
          ? "We couldn't load your network. Check your connection and try again."
          : "",
      );
      setLoading(false);
    };

    loadNetwork();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleAccept = async (user) => {
    if (pending) {
      return;
    }

    const id = String(user._id);
    setPending(`accept:${id}`);

    try {
      await acceptRequest(id);
      setRequests((prev) =>
        prev.filter((request) => String(request._id) !== id),
      );
      setFriends((prev) =>
        prev.some((friend) => String(friend._id) === id)
          ? prev
          : [...prev, user],
      );
      toast.success("Friend request accepted");
    } catch (requestError) {
      toast.error(
        requestError?.response?.data?.message ||
          "Could not accept the friend request",
      );

      if (requestError?.response?.status === 409) {
        setReloadKey((value) => value + 1);
      }
    } finally {
      setPending("");
    }
  };

  const handleAdd = async (user) => {
    if (pending) {
      return;
    }

    const id = String(user._id);
    setPending(`add:${id}`);

    try {
      await sendRequest(id);
      setSuggestions((prev) =>
        prev.filter((suggestion) => String(suggestion._id) !== id),
      );
      toast.success("Friend request sent");
    } catch (requestError) {
      toast.error(
        requestError?.response?.data?.message ||
          "Could not send the friend request",
      );

      if (requestError?.response?.status === 409) {
        setSuggestions((prev) =>
          prev.filter((suggestion) => String(suggestion._id) !== id),
        );
        setReloadKey((value) => value + 1);
      }
    } finally {
      setPending("");
    }
  };

  if (loading) {
    return (
      <aside
        className="sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto px-3 py-4"
        aria-label="Network sidebar"
      >
        <SidebarSkeleton />
      </aside>
    );
  }

  if (error) {
    return (
      <aside
        className="sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto px-3 py-4"
        aria-label="Network sidebar"
      >
        <section className={cardClass}>
          <h2 className="text-sm font-semibold text-gray-900">Your network</h2>
          <p className="mt-1 text-xs leading-relaxed text-gray-500">{error}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            <RefreshCw size={14} />
            Retry
          </Button>
        </section>
      </aside>
    );
  }

  const visibleRequests = requests.slice(0, MAX_REQUESTS);
  const isBusy = Boolean(pending);

  return (
    <aside
      className="sticky top-16 max-h-[calc(100vh-4rem)] space-y-4 overflow-y-auto px-3 py-4"
      aria-label="Network sidebar"
    >
      <section className={cardClass}>
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <Users size={16} />
          </span>
          <h2 className="text-sm font-semibold text-gray-900">Your network</h2>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-gray-50 px-3 py-2.5">
            <p className="text-lg font-semibold leading-tight text-gray-900">
              {friends.length}
            </p>
            <p className="text-xs text-gray-500">Friends</p>
          </div>
          <div className="rounded-xl bg-gray-50 px-3 py-2.5">
            <p className="text-lg font-semibold leading-tight text-gray-900">
              {requests.length}
            </p>
            <p className="text-xs text-gray-500">Requests</p>
          </div>
        </div>

        <Link
          to="/friend"
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600 transition-colors hover:text-blue-700"
        >
          View your network
          <ArrowRight size={12} />
        </Link>
      </section>

      {visibleRequests.length > 0 && (
        <section className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                <UserPlus size={16} />
              </span>
              <h2 className="text-sm font-semibold text-gray-900">
                Friend requests
              </h2>
            </div>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-600">
              {requests.length}
            </span>
          </div>

          <div className="mt-3 space-y-3">
            {visibleRequests.map((user) => (
              <UserRow
                key={user._id}
                user={user}
                action="accept"
                pending={pending === `accept:${user._id}`}
                disabled={isBusy}
                onAction={handleAccept}
              />
            ))}
          </div>

          <Link
            to="/friend"
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600 transition-colors hover:text-blue-700"
          >
            Manage in Friends
            <ArrowRight size={12} />
          </Link>
        </section>
      )}

      <section className={cardClass}>
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <UserPlus size={16} />
          </span>
          <h2 className="text-sm font-semibold text-gray-900">
            People you may know
          </h2>
        </div>

        {suggestions.length > 0 ? (
          <div className="mt-3 space-y-3">
            {suggestions.map((user) => (
              <UserRow
                key={user._id}
                user={user}
                action="add"
                pending={pending === `add:${user._id}`}
                disabled={isBusy}
                onAction={handleAdd}
              />
            ))}
          </div>
        ) : (
          <p className="mt-3 text-xs leading-relaxed text-gray-500">
            No new people to add right now. Check back later or browse the
            Friends page.
          </p>
        )}

        <Link
          to="/friend"
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600 transition-colors hover:text-blue-700"
        >
          Find more people
          <ArrowRight size={12} />
        </Link>
      </section>
    </aside>
  );
};

export default RightSideBar;
