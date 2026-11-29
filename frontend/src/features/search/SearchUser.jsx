import { useNavigate } from "react-router-dom";

import { useAuth } from "@/features/auth/authContext";

const SearchUser = ({ data, setOpen, onNavigate }) => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const isOwnProfile = String(currentUser?.userId) === String(data._id);

  return (
    <button
      type="button"
      className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-gray-50"
      onClick={() => {
        setOpen(false);
        onNavigate?.();
        navigate(isOwnProfile ? "/profile" : `/user/profile/${data._id}`);
      }}
    >
      <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gray-200">
        {data.imageUrl ? (
          <img
            src={data.imageUrl}
            alt={data.name || "User"}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-sm font-semibold text-gray-600">
            {data.name?.[0]?.toUpperCase() || "U"}
          </span>
        )}
      </span>

      <span className="truncate text-sm font-medium text-gray-800">
        {data.name}
      </span>
    </button>
  );
};

export default SearchUser;
