import { GalleryHorizontal } from "lucide-react";
import React from "react";
import { toast } from "sonner";
import { messageSentTo } from "../message.service";

const ChatInputs = ({
  mediaInputRef,
  setPreview,
  textInputRef,
  chatContainerRef,
  user,
}) => {
  // Media file select
  const handleMedia = () => {
    if (!mediaInputRef.current.value) {
      mediaInputRef.current.click();
    }
  };

  const handleFileChange = () => {
    const file = mediaInputRef.current.files[0];
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setPreview(objectUrl);
    }
  };

  const handleSentMessage = async () => {
    let formData = new FormData();
    const text = textInputRef.current.value;
    const file = mediaInputRef.current.files[0];
    if (file || text) {
      formData.append("text", text);
      formData.append("media", file);
    } else return toast.error("Cannot send empty message");

    try {
      const res = await messageSentTo(user._id, formData);
      if (res.status === 200) {
        textInputRef.current.value = "";
        mediaInputRef.current.value = null;
        setPreview(null);
      }
    } catch (error) {
      console.error(error.response?.message || error.message);
    }
  };
  return (
    <div className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-3 py-3 sm:px-4">
        <button
          type="button"
          aria-label="Attach an image"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-blue-600"
          onClick={handleMedia}
        >
          <GalleryHorizontal size={19} />
        </button>

        <input
          type="text"
          ref={textInputRef}
          placeholder="Write a message..."
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white"
          onFocus={() => {
            setTimeout(() => {
              chatContainerRef.current.scrollTop =
                chatContainerRef.current.scrollHeight;
            }, 200);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSentMessage();
            }
          }}
        />

        <input
          type="file"
          ref={mediaInputRef}
          onChange={handleFileChange}
          hidden
        />

        <button
          type="button"
          className="shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:bg-blue-800"
          onClick={handleSentMessage}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatInputs;
