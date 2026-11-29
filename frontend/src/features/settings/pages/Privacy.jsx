import React, { useEffect, useState } from "react";
import { Lock, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/features/auth/authContext";

import {
  SettingsCard,
  SettingsHeader,
  SettingsToggleRow,
} from "../components/SettingsUI";
import { updatePrivacy } from "../settings.service";

const defaults = {
  profileVisibility: "public",
  allowFriendRequests: true,
  messagePrivacy: "everyone",
};

const Privacy = () => {
  const { currentUser, setCurrentUser } = useAuth();
  const [privacy, setPrivacy] = useState(defaults);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPrivacy({
      ...defaults,
      ...(currentUser?.preferences?.privacy ?? {}),
    });
  }, [currentUser]);

  const handleSave = async () => {
    setSaving(true);

    try {
      const response = await updatePrivacy(privacy);
      setCurrentUser(response.data.user);
      toast.success("Privacy settings updated.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not save privacy settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-2xl">
      <SettingsHeader
        title="Privacy"
        description="Choose who can see your profile and contact you."
      />

      <div className="space-y-5">
        <SettingsCard
          title="Profile visibility"
          description="Friends-only profiles show your name, photo, and bio, but hide your posts and highlights from non-friends."
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-500">
              <Lock size={16} />
            </span>
            <Select
              value={privacy.profileVisibility}
              onValueChange={(value) =>
                setPrivacy((previous) => ({
                  ...previous,
                  profileVisibility: value,
                }))
              }
            >
              <SelectTrigger className="w-full sm:w-60">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="public">Public</SelectItem>
                <SelectItem value="friends">Friends only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </SettingsCard>

        <SettingsCard
          title="Connections"
          description="Control who can send you friend requests."
        >
          <SettingsToggleRow
            title="Allow friend requests"
            description="When off, other users cannot send you new friend requests."
            checked={privacy.allowFriendRequests}
            onCheckedChange={(value) =>
              setPrivacy((previous) => ({
                ...previous,
                allowFriendRequests: value,
              }))
            }
          />
        </SettingsCard>

        <SettingsCard
          title="Messages"
          description="Choose who is allowed to start a conversation with you."
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-500">
              <MessageCircle size={16} />
            </span>
            <Select
              value={privacy.messagePrivacy}
              onValueChange={(value) =>
                setPrivacy((previous) => ({
                  ...previous,
                  messagePrivacy: value,
                }))
              }
            >
              <SelectTrigger className="w-full sm:w-60">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="everyone">Everyone</SelectItem>
                <SelectItem value="friends">Friends only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </SettingsCard>

        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            disabled={saving}
            className="bg-blue-600 px-4 text-white hover:bg-blue-700"
            onClick={handleSave}
          >
            {saving ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Saving
              </>
            ) : (
              "Save privacy settings"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Privacy;
