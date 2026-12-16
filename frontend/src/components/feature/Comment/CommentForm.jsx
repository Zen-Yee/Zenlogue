import "./CommentForm.css";
import { useState } from 'react';
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

function CommentForm({ displayname, userImageURL, postId, onCommentAdded }) {
    const [content, setContent] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting || !content.trim()) return;
        setSubmitting(true);
        try {
            const res = await axios.post(
                `${API_URL}/api/posts/${postId}/comments`,
                { content },
                { withCredentials: true }
            );
            onCommentAdded(res.data.data);   // hand the saved comment to the parent
            setContent("");
        } catch (error) {
            console.error(error.response?.data?.message || error.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="comment-card">
            <div className="comment-author">
                <img src={userImageURL} alt="User profile picture" />
                <h4>{displayname}</h4>
            </div>
            <form onSubmit={handleSubmit}>
                <textarea
                    name="commentInput"
                    placeholder="Write a comment..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                />

                <button type="submit">Comment</button>
            </form>
        </div>
    );
}

export default CommentForm;
