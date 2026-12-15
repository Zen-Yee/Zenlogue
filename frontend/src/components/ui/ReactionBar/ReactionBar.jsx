import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import IconButton from "../Button/IconButton/IconButton";
import "./ReactionBar.css";
import { ThumbsUp, MessageCircle } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL;

function ReactionBar({
  postId,
  slug,
  className = "",
  LikeCount = 0,
  CommentCount = 0,
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [active, setActive] = useState(false);
  const [likeCount, setLikeCount] = useState(LikeCount);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!user) {
      setActive(false);          // a visitor has no like to show
      return;
    }

    const fetchLike = async () => {
      try {
        const url = `${API_URL}/api/posts/${postId}/reaction`;
        const response = await axios.get(url, {
          withCredentials: true,
        });
        setActive(Boolean(response.data.data.liked));
      } catch (err) {
        console.error(err.response?.data?.message || err.message);
      }
    }
    fetchLike();
  }, [postId, user?.id]);

  const handleReaction = (active) => async () => {
    if (pending) return;
    setPending(true);
    try {
      const url = `${API_URL}/api/posts/${postId}/reaction`;
      if (active) {
        await axios.delete(url, { withCredentials: true });
        setLikeCount((n) => Math.max(n - 1, 0));
      } else {
        await axios.put(url, null, { withCredentials: true });
        setLikeCount((n) => n + 1);
      }
      setActive(!active);
    } catch (err) {
      console.error(err.response?.data || err.message);
    } finally {
      setPending(false);
    }
  };

  const handleCommentClick = () => {
    navigate(`/post/${slug}`);
  };

  return (
    <div className={`reaction-bar ${className}`}>
      {user ? (
        <>
          <div>
            <IconButton
              className={`reaction-button ${active && "active"}`}
              icon={ThumbsUp}
              size="20"
              color="var(--color-text)"
              onClick={handleReaction(active)}
            />
            <p>{LikeCount}</p>
          </div>

          <div>
            <IconButton
              className="reaction-button"
              icon={MessageCircle}
              size="20"
              color="var(--color-text)"
              onClick={handleCommentClick}
            />
            <p>{CommentCount}</p>
          </div>
        </>) : (<p>You need to log in to like this post.</p>)
      }
    </div>
  );
}

export default ReactionBar;
