import { useState, useEffect } from "react";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

function usePost(slug, id) {
  const [post, setPost] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug || !id) return;

    const fetchPost = async () => {
      try {
        const response = await axios.get(slug ? `${API_URL}/api/posts/${slug}`: `${API_URL}/api/posts/${id}/edit`);
        setPost(response.data.data);
        setError(null);
      } catch (err) {
        setError(err.response?.data?.message || err.message);
      }
    };

    fetchPost();
  }, [slug]);

  return { post, error };
}

export default usePost;
