import { Ellipsis } from "lucide-react";
import React from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const MessageActions = ({ isOwn, message, onRequestDelete }) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-400 opacity-100 transition hover:bg-gray-100 hover:text-gray-700 focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:outline-none sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
      aria-label="Message actions"
    >
      <Ellipsis size={16} />
    </DropdownMenuTrigger>
    <DropdownMenuContent
      side="top"
      align={isOwn ? "end" : "start"}
      className="z-[120] w-52"
    >
      <DropdownMenuItem onSelect={() => onRequestDelete?.(message, "me")}>
        Delete for me
      </DropdownMenuItem>
      {isOwn && (
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => onRequestDelete?.(message, "everyone")}
        >
          Delete for everyone
        </DropdownMenuItem>
      )}
    </DropdownMenuContent>
  </DropdownMenu>
);

const ChatChats = ({ dd, currentUser, onRequestDelete }) => {
  const isOwn = String(dd?.senderId) === String(currentUser?.userId);

  return (
    <div
      className={`group flex w-full items-center gap-1 ${
        isOwn ? "justify-end" : "justify-start"
      }`}
    >
      {isOwn && (
        <MessageActions
          isOwn={isOwn}
          message={dd}
          onRequestDelete={onRequestDelete}
        />
      )}

      <div
        className={`w-fit max-w-[78%] break-words rounded-2xl px-3 py-2 text-sm ${
          isOwn
            ? "rounded-br-md bg-blue-600 text-white shadow-sm"
            : "rounded-bl-md bg-white text-slate-800 shadow-sm ring-1 ring-slate-200"
        }`}
      >
        {dd?.media && (
          <img
            src={dd.media}
            alt="Message attachment"
            className="mb-1 w-36 rounded-lg object-cover"
          />
        )}
        {dd?.text && <p className="whitespace-pre-wrap">{dd.text}</p>}
      </div>

      {!isOwn && (
        <MessageActions
          isOwn={isOwn}
          message={dd}
          onRequestDelete={onRequestDelete}
        />
      )}
    </div>
  );
};

export default ChatChats;
