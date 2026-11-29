import React, { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { updateProfile } from "../profile.service";

const EditProfile = ({ setCurrentUser, currentUser, isEdit, setIsEdit }) => {
  const [formData, setFormData] = useState({
    name: "",
    bio: "",
    image: null,
  });

  const handleProfileUpdate = async () => {
    try {
      const form = new FormData();
      if (formData.name) form.append("name", formData.name);
      if (formData.bio) form.append("bio", formData.bio);
      if (formData.image) form.append("profile", formData.image);

      const res = await updateProfile(form);

      if (res.status === 200) {
        setCurrentUser(res.data.user);
        setIsEdit(false);
        setFormData({ name: "", bio: "", image: null });
        toast.success("Profile updated successfully");
      } else {
        toast.error("Something went wrong while updating your profile");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Something went wrong while updating your profile",
      );
    }
  };

  if (!isEdit) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl">
        <button
          type="button"
          aria-label="Close edit profile"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          onClick={() => setIsEdit(false)}
        >
          <X size={18} />
        </button>

        <h2 className="text-xl font-semibold text-slate-900">Edit profile</h2>
        <p className="mt-1 text-sm text-slate-500">
          Update how others see you.
        </p>

        <div className="mt-5 space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Name
            <Input
              type="text"
              className="mt-1.5 border-slate-200 bg-slate-50 text-slate-900 focus:border-blue-400 focus:bg-white"
              placeholder={currentUser?.name}
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Bio
            <Textarea
              className="mt-1.5 min-h-20 resize-none border-slate-200 bg-slate-50 text-slate-900 focus:border-blue-400 focus:bg-white"
              rows={3}
              placeholder={currentUser?.bio || "Write about yourself..."}
              value={formData.bio}
              onChange={(e) =>
                setFormData({ ...formData, bio: e.target.value })
              }
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Profile image
            <input
              type="file"
              accept="image/*"
              className="mt-1.5 block w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-l-xl file:border-0 file:bg-blue-50 file:px-3 file:py-2.5 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
              onChange={(e) =>
                setFormData({ ...formData, image: e.target.files[0] })
              }
            />
          </label>

          <Button
            type="button"
            onClick={handleProfileUpdate}
            className="mt-2 w-full bg-blue-600 text-white hover:bg-blue-700"
          >
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EditProfile;
