import {
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  Video,
  X,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/features/auth/authContext";
import { useCall } from "@/features/call/CallProvider";

import CallHistoryItem from "./components/CallHistoryItem";
import ChatChats from "./components/ChatChats";
import ChatHead from "./components/ChatHead";
import ChatInputs from "./components/ChatInputs";
import ChatPreviewImg from "./components/ChatPreviewImg";
import { deleteMessage } from "./message.service";
import { useConversationTimeline } from "./useConversationTimeline";

const ChatBox = ({ user, setMiniChat }) => {
  const { currentUser } = useAuth();
  const { startCall, call } = useCall();
  const [preview, setPreview] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const textInputRef = useRef();
  const mediaInputRef = useRef();
  const chatContainerRef = useRef();

  const { timeline, loading, error, refresh, removeMessage } =
    useConversationTimeline({
      peerId: user?._id,
      currentUserId: currentUser?.userId,
    });

  useEffect(() => {
    textInputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [timeline.length]);

  const handleRequestDelete = (message, scope) => {
    setPendingDelete({ message, scope });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) {
      return;
    }

    const { message, scope } = pendingDelete;
    setDeletingId(String(message._id));

    try {
      await deleteMessage(message._id, scope);
      removeMessage(message._id);
      setPendingDelete(null);
      toast.success(
        scope === "everyone"
          ? "Message deleted for everyone."
          : "Message deleted.",
      );
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.message || "Could not delete the message.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex h-full max-h-full w-full min-w-0 flex-col overflow-hidden bg-slate-50">
      <div className="border-b border-blue-700/20 bg-gradient-to-r from-blue-600 to-blue-500 shadow-sm">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-3 text-white">
          <ChatHead user={user} />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={`Start audio call with ${user.name || "this user"}`}
              className="rounded-full p-2 transition-colors hover:bg-white/15 disabled:opacity-50"
              disabled={Boolean(call)}
              onClick={() => startCall({ user, type: "audio" })}
            >
              <Phone size={18} />
            </button>
            <button
              type="button"
              aria-label={`Start video call with ${user.name || "this user"}`}
              className="rounded-full p-2 transition-colors hover:bg-white/15 disabled:opacity-50"
              disabled={Boolean(call)}
              onClick={() => startCall({ user, type: "video" })}
            >
              <Video size={18} />
            </button>
            <button
              type="button"
              aria-label="Close chat"
              className="rounded-full p-2 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
              onClick={() => setMiniChat({ open: false })}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto bg-slate-50 px-4 py-5"
      >
        <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col gap-3">
          {loading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="animate-spin" size={20} />
              Loading conversation…
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <p className="text-sm text-slate-600">{error}</p>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
                onClick={refresh}
              >
                <RefreshCw size={14} />
                Try again
              </button>
            </div>
          )}

          {!loading && !error && timeline.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 shadow-sm">
                <MessageCircle size={30} />
              </div>

              <h2 className="mt-4 text-lg font-semibold text-slate-800">
                Start your conversation
              </h2>

              <p className="mt-1 max-w-xs text-sm leading-relaxed text-slate-500">
                This is the beginning of your private chat with{" "}
                <span className="font-medium text-slate-700">
                  {user?.name || "your friend"}
                </span>
                . Send a message or start a call to break the ice.
              </p>
            </div>
          )}

          {!loading &&
            !error &&
            timeline.map((item) =>
              item.kind === "call" ? (
                <CallHistoryItem
                  key={item.id}
                  call={item.call}
                  currentUserId={currentUser?.userId}
                />
              ) : (
                <ChatChats
                  key={item.id}
                  dd={item.message}
                  currentUser={currentUser}
                  onRequestDelete={handleRequestDelete}
                />
              ),
            )}
        </div>
      </div>

      {preview && (
        <ChatPreviewImg
          preview={preview}
          setPreview={setPreview}
          mediaInputRef={mediaInputRef}
        />
      )}

      <ChatInputs
        mediaInputRef={mediaInputRef}
        setPreview={setPreview}
        textInputRef={textInputRef}
        chatContainerRef={chatContainerRef}
        user={user}
      />

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open && !deletingId) {
            setPendingDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDelete?.scope === "everyone"
                ? "Delete for everyone?"
                : "Delete for you?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.scope === "everyone"
                ? `This message will be removed for you and ${
                    user?.name || "the other person"
                  }. This cannot be undone.`
                : "This message will be removed from your chat only. The other person will still see it."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={Boolean(deletingId)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-700"
              disabled={Boolean(deletingId)}
              onClick={(event) => {
                event.preventDefault();
                void handleConfirmDelete();
              }}
            >
              {deletingId ? (
                <>
                  <Loader2 className="animate-spin" size={14} />
                  Deleting
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ChatBox;
