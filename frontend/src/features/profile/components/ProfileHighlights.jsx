import React, { useCallback, useEffect, useState } from "react";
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

import { deleteHighlight, getHighlights } from "../profile.service";
import CreateHighlightDialog from "./CreateHighlightDialog";
import HighlightRow from "./HighlightRow";
import HighlightViewer from "./HighlightViewer";

const ProfileHighlights = ({ myPost }) => {
  const { currentUser } = useAuth();
  const [highlights, setHighlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchHighlights = useCallback(async () => {
    setLoading(true);

    try {
      const response = await getHighlights();
      setHighlights(response.data.highlights ?? []);
    } catch (error) {
      setHighlights([]);

      if (error.response?.status !== 404) {
        toast.error(
          error.response?.data?.message || "Could not load highlights.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHighlights();
  }, [fetchHighlights]);

  const removeHighlightById = async (highlightId) => {
    try {
      await deleteHighlight(highlightId);
      setHighlights((previous) =>
        previous.filter((highlight) => highlight.id !== highlightId),
      );
      setPendingDelete(null);
      toast.success("Highlight deleted.");
      return true;
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Could not delete the highlight. Please try again.",
      );
      return false;
    }
  };

  const handleRowDelete = async () => {
    if (!pendingDelete?.id) {
      return;
    }

    setDeleting(true);
    await removeHighlightById(pendingDelete.id);
    setDeleting(false);
  };

  return (
    <>
      <HighlightRow
        highlights={highlights}
        isOwn
        loading={loading}
        onAdd={() => setCreateOpen(true)}
        onOpen={(index) => {
          setViewerIndex(index);
          setViewerOpen(true);
        }}
        onDeleteRequest={setPendingDelete}
      />

      <CreateHighlightDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        myPost={myPost}
        onCreated={fetchHighlights}
      />

      <HighlightViewer
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        highlights={highlights}
        initialIndex={viewerIndex}
        user={currentUser}
        isOwn
        onDelete={removeHighlightById}
      />

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setPendingDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this highlight?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes “{pendingDelete?.memo || "Highlight"}” from your
              profile. The original post and media are not deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={(event) => {
                event.preventDefault();
                void handleRowDelete();
              }}
            >
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default ProfileHighlights;
