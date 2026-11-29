import { memo, useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { toast } from "sonner";

import { searchUsers } from "@/features/search/search.service";
import SearchUser from "../../features/search/SearchUser";

const NavSearch = ({ onNavigate }) => {
  const [searchText, setSearchText] = useState("");
  const [searchResult, setSearchResult] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const handleChange = (event) => {
    setSearchText(event.target.value);

    if (!event.target.value.trim()) {
      setOpen(false);
      setSearchResult([]);
    }
  };

  const handleSearch = async () => {
    if (!searchText.trim() || loading) {
      return;
    }

    setLoading(true);

    try {
      const response = await searchUsers(searchText);
      setSearchResult(
        Array.isArray(response.data)
          ? response.data
          : response.data.users || [],
      );
      setOpen(true);
    } catch (error) {
      toast.error(error.response?.data?.message || "Search failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setSearchText("");
    setOpen(false);
    setSearchResult([]);
    inputRef.current?.focus();
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div
      className="relative w-full md:w-[300px] lg:w-[340px]"
      ref={containerRef}
    >
      <div className="flex items-center gap-2 rounded-full border border-gray-200 bg-gray-100 px-3 py-2 transition focus-within:border-blue-300 focus-within:ring-2 focus-within:ring-blue-100">
        <button
          type="button"
          aria-label="Search people"
          className="text-gray-500 hover:text-blue-600"
          onClick={handleSearch}
        >
          <Search size={16} />
        </button>

        <input
          ref={inputRef}
          aria-label="Search people"
          placeholder="Search people..."
          className="w-full bg-transparent text-sm outline-none"
          value={searchText}
          onChange={handleChange}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              handleSearch();
            }
          }}
        />

        {searchText && !loading && (
          <button
            type="button"
            aria-label="Clear search"
            className="text-gray-500 hover:text-red-500"
            onClick={handleClear}
          >
            <X size={15} />
          </button>
        )}

        {loading && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" />
        )}
      </div>

      {open && (
        <div className="absolute top-full z-[95] mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl">
          {searchResult.length > 0 ? (
            searchResult.map((user) => (
              <SearchUser
                key={user._id}
                data={user}
                setOpen={setOpen}
                onNavigate={onNavigate}
              />
            ))
          ) : (
            <div className="p-4 text-center text-sm text-gray-500">
              No users found
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default memo(NavSearch);
