import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import "./Postpage.css";

import TwelveGrid from "../../components/layout/TwelveGrid/TwelveGrid";
import PostList from "../../components/feature/PostList/PostList";
import Pagination from "../../components/feature/PostList/Pagination";
import Spinner from "../../components/ui/Spinner/Spinner";
import usePosts from "../../hooks/usePosts";

function Postpage() {
  const [searchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";

  return <PostResults key={search} search={search} />;
}

function PostResults({ search }) {
  const limit = 10;
  const [page, setPage] = useState(1);
  const { posts, total, loading, error } = usePosts({ page, limit, search });
  const pagesCount = Math.ceil(total / limit);

  if (loading && !posts?.length)
    return (
      <div className="full-page full-width centered-container">
        <Spinner 
         isLoading={loading}
        />
      </div>
    );
  if (!posts?.length)
    return <p className="full-page full-width warning">No post found.</p>;

  return (
    <div className="post-page full-page ">
      <TwelveGrid>
        <PostList posts={posts} className="full-width" />
        <Pagination
          currentPage={page}
          totalPages={pagesCount}
          onSelect={setPage}
        />
      </TwelveGrid>
    </div>
  );
}

export default Postpage;
