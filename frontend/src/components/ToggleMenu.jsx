import { MoreHorizontal, Pencil, Trash2, X } from "lucide-react";
import React from "react";

const ToggleMenu = ({
  menuRef,
  setMenuOpen,
  isMenuOpen,
  handleDelete,
  id,
  setEditing,
  editLabel = "Edit post",
  deleteLabel = "Delete post",
}) => (
  <div className="relative" ref={menuRef}>
    <button
      type="button"
      aria-label="Open menu"
      aria-expanded={isMenuOpen}
      onClick={() => setMenuOpen((value) => !value)}
      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
        isMenuOpen
          ? "bg-gray-100 text-gray-700"
          : "text-gray-400 hover:bg-gray-100 hover:text-gray-700"
      }`}
    >
      {isMenuOpen ? <X size={15} /> : <MoreHorizontal size={17} />}
    </button>

    {isMenuOpen && (
      <div className="absolute right-0 top-10 z-50 w-44 rounded-xl border border-gray-100 bg-white p-1.5 shadow-lg">
        {typeof setEditing === "function" && (
          <>
            <button
              type="button"
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              onClick={() => {
                setMenuOpen(false);
                setEditing(id);
              }}
            >
              <Pencil size={13} className="text-gray-400" />
              {editLabel}
            </button>
            <div className="my-1 h-px bg-gray-100" />
          </>
        )}

        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-500 transition-colors hover:bg-red-50"
          onClick={() => {
            setMenuOpen(false);
            handleDelete(id);
          }}
        >
          <Trash2 size={13} className="text-red-400" />
          {deleteLabel}
        </button>
      </div>
    )}
  </div>
);

export default ToggleMenu;
