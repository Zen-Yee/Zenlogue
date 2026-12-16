import { useState } from "react"
import "./CommentList.css";
import CommentCard from "./CommentCard";
import CommentForm from "./CommentForm";
import { useAuth } from '../../../context/AuthContext';
import useComments from "../../../hooks/useComments";

function CommentList({ classname = "", postId }) {
  const { user } = useAuth();
  const [cursor, setCursor] = useState(null);
  const { comments, setComments, hasMore, nextCursor, loading, error } =
    useComments({ postId, cursor });

  const handleCommentAdded = (comment) => {
    setComments((prev) => [
      { ...comment, author_name: user.displayName, avatar_url: user.avatarUrl },
      ...prev,                           // newest first, so it goes on top
    ]);
  };

  const handleLoadMore = () => {
    if (hasMore && !loading) setCursor(nextCursor);   // changing the cursor triggers the next fetch
  };

  return (
    <div className={`comment-list ${classname}`}>
      <h3>Comments</h3>
      {user ? (
        <CommentForm
          displayname={user?.display_name}
          userImageURL={user?.avatar_url}
          postId={postId}
          onCommentAdded={handleCommentAdded}
        />
      ) : (
        <p>You need to log in to comment.</p>
      )
      }

      {comments.map((x) => (
        <CommentCard
          key={x.comment_id}
          id={x.comment_id}
          username={x.author_name}
          content={x.content}
          lastUpdated={x.updated_at}
          imageURL={x.avatar_url}
        />
      ))}

      {!loading && !error && comments.length === 0 && <p>No comments yet.</p>}
      {error && <p className="error">{error}</p>}

      {hasMore && (
        <button type="button" onClick={handleLoadMore} disabled={loading}>
          {loading ? "Loading..." : "Load more"}
        </button>
      )}

    </div>
  );
}

export default CommentList;
