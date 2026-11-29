import React, { useCallback, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import PostSkeleton from "@/components/Skeletons/PostSkeleton";
import { Button } from "@/components/ui/button";

import Post from "./components/Post";
import { deletePost, getSinglePost } from "./postService";

const PostDetailPage = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadPost = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await getSinglePost(postId);
        if (!cancelled) {
          setPost(response.data.post);
        }
      } catch (requestError) {
        if (!cancelled) {
          setPost(null);
          setError(
            requestError.response?.data?.message ||
              "This post could not be loaded.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadPost();

    return () => {
      cancelled = true;
    };
  }, [postId]);

  const handlePostDelete = useCallback(
    async (id) => {
      try {
        const response = await deletePost(id);
        if (response.status === 200) {
          toast.success("Post deleted");
          navigate("/home", { replace: true });
        }
      } catch (requestError) {
        toast.error(
          requestError.response?.data?.message || "Could not delete the post.",
        );
      }
    },
    [navigate],
  );

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1.5 px-2 text-gray-600"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} />
          Back
        </Button>
        <div className="h-5 w-px bg-gray-200" />
        <h1 className="text-lg font-semibold text-gray-900">Post</h1>
      </div>

      {loading && (
        <div className="space-y-4">
          <PostSkeleton />
          <PostSkeleton />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">
            Post unavailable
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">{error}</p>
          <Button
            asChild
            className="mt-5 bg-blue-600 text-white hover:bg-blue-700"
          >
            <Link to="/home">Back to feed</Link>
          </Button>
        </div>
      )}

      {!loading && !error && post && (
        <Post
          post={post}
          handlePostDelete={handlePostDelete}
          mediaLayout="stacked"
          onPostUpdated={setPost}
          inlineComments
        />
      )}
    </div>
  );
};

export default PostDetailPage;
