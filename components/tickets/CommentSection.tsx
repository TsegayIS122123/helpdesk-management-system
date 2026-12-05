"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addCommentAction } from "@/app/actions/tickets";

interface CommentAuthor {
  name: string;
}

interface Comment {
  id: string;
  content: string;
  createdAt: string | Date;
  author: CommentAuthor;
}

interface CommentUser {
  id: string;
  role: string;
}

interface CommentTicket {
  assignedToId?: string | null;
  createdById?: string;
}

interface CommentSectionProps {
  ticketId: string;
  comments: Comment[];
  user: CommentUser;
  ticket: CommentTicket;
}

export default function CommentSection({
  ticketId,
  comments,
  user,
  ticket,
}: CommentSectionProps) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Role-based permission to comment
  const canComment =
    user.role === "MANAGER" ||
    (user.role === "TECHNICAL" && ticket.assignedToId === user.id) ||
    (user.role === "EMPLOYEE" && ticket.createdById === user.id);

  if (!canComment) {
    return (
      <div className="mt-8 border-t border-gray-200 pt-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Comments</h3>
        <div className="space-y-4">
          {comments.length === 0 ? (
            <p className="text-gray-500 text-sm">No comments yet</p>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-medium text-gray-900">
                      {comment.author.name}
                    </span>
                    <span className="text-xs text-gray-500 ml-2">
                      {new Date(comment.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
                <p className="text-gray-700 mt-2">{comment.content}</p>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError("");

    try {
      const result = await addCommentAction(ticketId, formData);

      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      if (result.success) {
        setContent("");
        router.refresh();
        setLoading(false);
      }
    } catch {
      setError("Failed to add comment");
      setLoading(false);
    }
  }

  return (
    <div className="mt-8 border-t border-gray-200 pt-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Comments</h3>

      <div className="space-y-4">
        {comments.length === 0 ? (
          <p className="text-gray-500 text-sm">No comments yet</p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-medium text-gray-900">
                    {comment.author.name}
                  </span>
                  <span className="text-xs text-gray-500 ml-2">
                    {new Date(comment.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
              <p className="text-gray-700 mt-2">{comment.content}</p>
            </div>
          ))
        )}
      </div>

      {/* Add Comment Form */}
      <form action={handleSubmit} className="mt-4">
        {error && (
          <div className="mb-2 p-2 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
            ❌ {error}
          </div>
        )}
        <textarea
          name="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={3}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-600 focus:border-transparent"
          placeholder={
            user.role === "MANAGER"
              ? "Add a comment (visible to all)..."
              : user.role === "TECHNICAL"
                ? "Add an update on this ticket..."
                : "Add a comment on your ticket..."
          }
          required
        />
        <button
          type="submit"
          disabled={loading || !content.trim()}
          className="mt-2 bg-brand-700 text-white px-4 py-2 rounded-lg hover:bg-brand-800 transition disabled:opacity-50"
        >
          {loading ? "Posting..." : "Post Comment"}
        </button>
      </form>
    </div>
  );
}
