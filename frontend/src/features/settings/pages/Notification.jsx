import React, { useEffect, useState } from "react";
import { Bell, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/authContext";

import {
  SettingsCard,
  SettingsHeader,
  SettingsToggleRow,
} from "../components/SettingsUI";
import { updateNotifications } from "../settings.service";

const defaults = {
  likes: true,
  comments: true,
};

const Notification = () => {
  const { currentUser, setCurrentUser } = useAuth();
  const [notifications, setNotifications] = useState(defaults);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNotifications({
      ...defaults,
      ...(currentUser?.preferences?.notifications ?? {}),
    });
  }, [currentUser]);

  const handleSave = async () => {
    setSaving(true);

    try {
      const response = await updateNotifications(notifications);
      setCurrentUser(response.data.user);
      toast.success("Notification settings updated.");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Could not save notification settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-2xl">
      <SettingsHeader
        title="Notifications"
        description="Choose which in-app activity should notify you."
      />

      <SettingsCard
        title="Activity notifications"
        description="These settings control notifications created for likes and comments on your posts."
        footer={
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
              "Save notification settings"
            )}
          </Button>
        }
      >
        <div className="divide-y divide-gray-100">
          <SettingsToggleRow
            title="Likes"
            description="Notify me when someone likes my post."
            checked={notifications.likes}
            onCheckedChange={(value) =>
              setNotifications((previous) => ({
                ...previous,
                likes: value,
              }))
            }
          />
          <SettingsToggleRow
            title="Comments"
            description="Notify me when someone comments on my post."
            checked={notifications.comments}
            onCheckedChange={(value) =>
              setNotifications((previous) => ({
                ...previous,
                comments: value,
              }))
            }
          />
        </div>
      </SettingsCard>

      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-gray-200 bg-white p-4">
        <Bell className="mt-0.5 shrink-0 text-gray-400" size={17} />
        <p className="text-xs leading-relaxed text-gray-500">
          Notifications are currently in-app only. Message and call notification
          preferences will be added when those notifications are persisted.
        </p>
      </div>
    </div>
  );
};

export default Notification;
