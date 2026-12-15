import { useState, useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { PencilLine, Trash } from "lucide-react";
import axios from "axios";
import { formatDate } from "../../utils/date";

import { renderPostHTML } from "../../utils/tiptap";

import TwelveGrid from "../../components/layout/TwelveGrid/TwelveGrid";
import ReactionBar from "../../components/ui/ReactionBar/ReactionBar";
import CommentsList from "../../components/features/Comments/CommentsList";

import { useAuth } from "../../context/AuthContext";
import usePost from "../../hooks/usePost";
import useComments from "../../hooks/useComments";

import "./Displaypage.css";

const API_URL = import.meta.env.VITE_API_URL;

function Displaypage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { post } = usePost(slug);
  const { comments } = post ? useComments(post.post_id):null;
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const isAuthor = post && user?.user_id === post.author_id;

  const postContent = useMemo(() => {
    if (!post?.content) return "";
    return renderPostHTML(post?.content);
  }, [post?.content]);

  const deletePost = async () => {
    try {
      const response = await axios.delete(`${API_URL}/api/posts/${post.post_id}`, {
        withCredentials: true,
      });
      navigate("/post");
    } catch (err) {
      console.error(err.response?.data || err.message);
      setError(err.message);
    }
  };

  function handleDelete() {
    // placeholder for loading & pop up
    deletePost();
  }

  return (
    <div className="full-page display-page">
      <TwelveGrid>
        <div className="post-container full-width">
          <div className="post-header">
            <div className="post-information">
              <h3>{post?.category_name}</h3>
              <h2>{post?.title}</h2>
              <h3>{post?.author_name}</h3>
              <p>Published: {formatDate(post?.published_at)}</p>
              <p>Last Updated: {formatDate(post?.updated_at)}</p>
            </div>

            {isAuthor && (
              <div className="post-control">
                <Link
                  className="post-control-item"
                  to={`/post/${post.post_id}/edit`}
                >
                  <PencilLine />
                </Link>
                <button className="post-control-item" onClick={handleDelete}>
                  <Trash />
                </button>
              </div>
            )}
          </div>

          {error && <p className="error">{error}</p>}

          <div
            className="post-content"
            dangerouslySetInnerHTML={{ __html: postContent }}
          />
        </div>
        <ReactionBar
          className="post-reaction  full-width"
          LikeCount={post?.like_count}
        />
        <CommentsList
          className="post-comments full-width"
          comments={comments}
        />
      </TwelveGrid>
    </div>
  );
}

export default Displaypage;
