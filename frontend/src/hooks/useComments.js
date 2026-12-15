import { useState, useEffect } from "react";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

function useComments({ postId, cursor = null, limit = 10 } = {}) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [error, setError] = useState(null);

  const cursorTime = cursor?.createdAt;
  const cursorId = cursor?.commentId;

  useEffect(() => {
    if (!postId) return; // post not loaded yet
    let ignore = false;

    const fetchComments = async () => {
      setLoading(true);
      try {
        const url = `${API_URL}/api/posts/${postId}/comments`;
        const response = await axios.get(url, {
          params: { limit, cursorTime, cursorId },
        });
        if (ignore) return;
        const { data, hasMore, nextCursor } = response.data;
        setComments((prev) => (cursorTime ? [...prev, ...data] : data));
        setHasMore(hasMore);
        setNextCursor(nextCursor);
        setError(null);
      } catch (err) {
        if (!ignore) setError(err.response?.data?.message || err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchComments();
    return () => { ignore = true; };   // runs when the inputs change or the component unmounts
  }, [postId, cursorTime, cursorId, limit]);

  return { comments, setComments, hasMore, nextCursor, error, loading };
}

export default useComments;
