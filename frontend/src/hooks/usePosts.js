import { useState, useEffect } from "react";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

function usePosts({ page = 1, limit = 10, search = "" } = {}) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;

    const fetchPosts = async () => {
      setLoading(true);
      try {
        const url = search ? `${API_URL}/api/posts/search` : `${API_URL}/api/posts`;
        const response = await axios.get(url, {
          params: { offset: (page - 1) * limit, limit, ...(search && { q: search }) },
        });
        if (ignore) return;
        setPosts(response.data.data);
        setTotal(response.data.total);
        setError(null);
      } catch (err) {
        if (!ignore) setError(err.response?.data?.message || err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchPosts();
    return () => { ignore = true; };   // runs when the inputs change or the component unmounts
  }, [page, limit, search]);

  return { posts, total, error, loading };
}

export default usePosts;
