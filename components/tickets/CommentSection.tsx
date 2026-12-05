'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addCommentAction } from '@/app/actions/tickets';
import { roleLabels } from '@/lib/labels';
import { Button } from '@/components/ui/Button';
import type { Role } from '@prisma/client';

const MAX_LENGTH = 2000;

interface CommentAuthor {
  name: string;
  role?: Role;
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

function CommentList({ comments }: { comments: Comment[] }) {
  if (comments.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        No comments yet. Add the first update for everyone following this ticket.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {comments.map((comment) => (
        <article key={comment.id} className="rounded-lg border border-gray-100 bg-gray-50 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-900">{comment.author.name}</span>
              {comment.author.role && (
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-gray-600">
                  {roleLabels[comment.author.role]}
                </span>
              )}
            </div>
            <time
              dateTime={new Date(comment.createdAt).toISOString()}
              className="text-xs text-gray-500"
              title={new Date(comment.createdAt).toLocaleString()}
            >
              {new Date(comment.createdAt).toLocaleString()}
            </time>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">{comment.content}</p>
        </article>
      ))}
    </div>
  );
}

export default function CommentSection({
  ticketId,
  comments,
  user,
  ticket,
}: CommentSectionProps) {
  const router = useRouter();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const canComment =
    user.role === 'MANAGER' ||
    (user.role === 'TECHNICAL' && ticket.assignedToId === user.id) ||
    (user.role === 'EMPLOYEE' && ticket.createdById === user.id);

  function handleContentChange(value: string) {
    setContent(value);
    if (error) setError('');
    if (success) setSuccess('');
  }

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await addCommentAction(ticketId, formData);

      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      if (result.success) {
        setContent('');
        setSuccess('Comment posted.');
        router.refresh();
        setLoading(false);
      }
    } catch {
      setError('Failed to add comment. Please try again.');
      setLoading(false);
    }
  }

  const tooLong = content.length > MAX_LENGTH;
  const placeholder =
    user.role === 'MANAGER'
      ? 'Add a comment visible to everyone on this ticket...'
      : user.role === 'TECHNICAL'
        ? 'Add an update on this ticket...'
        : 'Add a comment on your ticket...';

  return (
    <div>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
        Comments ({comments.length})
      </h2>

      <div className="mt-4">
        <CommentList comments={comments} />
      </div>

      {canComment ? (
        <form action={handleSubmit} className="mt-5 border-t border-gray-100 pt-5">
          {error && (
            <div role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div role="status" className="mb-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {success}
            </div>
          )}

          <label htmlFor="comment-content" className="block text-sm font-medium text-ink">
            Add a comment
          </label>
          <textarea
            id="comment-content"
            name="content"
            value={content}
            onChange={(event) => handleContentChange(event.target.value)}
            rows={3}
            maxLength={MAX_LENGTH}
            className="mt-1.5 min-h-[112px] w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2 text-ink placeholder:text-gray-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            placeholder={placeholder}
            required
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className={tooLong ? 'text-xs text-red-600' : 'text-xs text-gray-500'}>
              {content.length} / {MAX_LENGTH} characters
            </p>
            <Button type="submit" loading={loading} disabled={!content.trim() || tooLong}>
              {loading ? 'Posting...' : 'Post comment'}
            </Button>
          </div>
        </form>
      ) : (
        <p className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-500">
          You do not have permission to comment on this ticket.
        </p>
      )}
    </div>
  );
}
