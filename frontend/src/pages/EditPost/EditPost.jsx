import React, { useState } from "react";
import { useParams } from "react-router";
import Editor from "../../components/feature/Editor/Editor";
import "./EditPost.css";

import TwelveGrid from "../../components/layout/TwelveGrid/TwelveGrid";
import usePost from "../../hooks/usePost";

function EditPost() {
  const { slug } = useParams();
  const isEdit = Boolean(slug);
  const { post } = slug ? usePost(slug):"";

  if (isEdit && !post) return <p>Loading...</p>;

  return (
    <div className="full-page">
      <TwelveGrid>
        <Editor key={slug ?? "new"} post={post} isEdit={isEdit} postId={slug ? post.id : ""} />
      </TwelveGrid>
    </div>
  );
}

export default EditPost;
