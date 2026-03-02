import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, MessageSquare, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { StatusPost } from "../backend";
import {
  useCreateStatusPost,
  useDeleteStatusPost,
  useGetStatusPosts,
} from "../hooks/useQueries";

// ─── Helpers ───────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const AVATAR_COLORS = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-rose-500",
  "bg-amber-500",
  "bg-cyan-500",
  "bg-fuchsia-500",
  "bg-lime-600",
];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

/**
 * Convert nanoseconds (bigint) since epoch to a relative "time ago" string.
 */
function timeAgo(nanoseconds: bigint): string {
  const ms = Number(nanoseconds / BigInt(1_000_000));
  const diffMs = Date.now() - ms;
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  const diffWk = Math.floor(diffDay / 7);
  if (diffWk < 5) return `${diffWk}w ago`;
  const diffMo = Math.floor(diffDay / 30);
  if (diffMo < 12) return `${diffMo}mo ago`;
  return `${Math.floor(diffMo / 12)}y ago`;
}

const MAX_CHARS = 500;

// ─── Post Card ─────────────────────────────────────────────

function PostCard({
  post,
  index,
  canDelete,
  onDelete,
  isDeleting,
}: {
  post: StatusPost;
  index: number;
  canDelete: boolean;
  onDelete: (id: bigint) => void;
  isDeleting: boolean;
}) {
  const initials = getInitials(post.postedByUsername);
  const avatarBg = getAvatarColor(post.postedByUsername);

  const handleDelete = () => {
    if (
      !confirm(
        `Delete this status update by @${post.postedByUsername}? This cannot be undone.`,
      )
    )
      return;
    onDelete(post.id);
  };

  return (
    <div
      className="bg-card border border-border rounded-xl p-4 space-y-3"
      data-ocid={`wall.item.${index + 1}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Avatar className="w-8 h-8 shrink-0">
            <AvatarFallback
              className={`${avatarBg} text-white text-xs font-bold`}
            >
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-xs font-semibold text-foreground leading-none">
              @{post.postedByUsername}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {timeAgo(post.postedAt)}
            </p>
          </div>
        </div>

        {canDelete && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/8 transition-colors disabled:opacity-50"
            aria-label="Delete post"
            data-ocid={`wall.delete_button.${index + 1}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Content */}
      <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
        {post.content}
      </p>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────

interface PatientWallProps {
  patientId: bigint;
  isAdmin: boolean;
  currentUsername: string;
}

export function PatientWall({
  patientId,
  isAdmin,
  currentUsername,
}: PatientWallProps) {
  const [postContent, setPostContent] = useState("");

  const { data: rawPosts = [], isLoading } = useGetStatusPosts(patientId);
  const createPost = useCreateStatusPost();
  const deletePost = useDeleteStatusPost();

  // Sort newest first
  const posts = [...rawPosts].sort(
    (a, b) => Number(b.postedAt) - Number(a.postedAt),
  );

  const trimmedContent = postContent.trim();
  const charCount = postContent.length;
  const isOverLimit = charCount > MAX_CHARS;
  const canPost = trimmedContent.length > 0 && !isOverLimit;

  const handlePost = async () => {
    if (!canPost) return;
    try {
      await createPost.mutateAsync({
        patientId,
        content: trimmedContent,
        postedByUsername: currentUsername,
      });
      setPostContent("");
      toast.success("Status posted");
    } catch {
      toast.error("Failed to post status");
    }
  };

  const handleDelete = async (id: bigint) => {
    try {
      await deletePost.mutateAsync({ id, patientId });
      toast.success("Post deleted");
    } catch {
      toast.error("Failed to delete post");
    }
  };

  return (
    <div className="space-y-4">
      {/* Post input */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-3">
        <Textarea
          value={postContent}
          onChange={(e) => setPostContent(e.target.value)}
          placeholder="Write a status update for this patient..."
          className="resize-none text-sm min-h-[90px] bg-background"
          data-ocid="wall.textarea"
        />
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-[11px] font-mono tabular-nums ${
              isOverLimit
                ? "text-destructive font-semibold"
                : charCount > MAX_CHARS * 0.8
                  ? "text-amber-600"
                  : "text-muted-foreground"
            }`}
          >
            {charCount}/{MAX_CHARS}
          </span>
          <Button
            size="sm"
            onClick={handlePost}
            disabled={!canPost || createPost.isPending}
            className="h-8 px-4 text-xs font-semibold"
            data-ocid="wall.submit_button"
          >
            {createPost.isPending ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : null}
            {createPost.isPending ? "Posting…" : "Post"}
          </Button>
        </div>
      </div>

      {/* Posts list */}
      {isLoading ? (
        <div className="space-y-3" data-ocid="wall.loading_state">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-card border border-border rounded-xl p-4 space-y-2"
            >
              <div className="flex items-center gap-2.5">
                <Skeleton className="w-8 h-8 rounded-full" />
                <div className="space-y-1">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-2.5 w-16" />
                </div>
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-12 text-center"
          data-ocid="wall.empty_state"
        >
          <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mb-3">
            <MessageSquare className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">
            No status updates yet
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Add the first one above!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post, index) => {
            const canDelete =
              isAdmin || post.postedByUsername === currentUsername;
            return (
              <PostCard
                key={post.id.toString()}
                post={post}
                index={index}
                canDelete={canDelete}
                onDelete={handleDelete}
                isDeleting={deletePost.isPending}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
