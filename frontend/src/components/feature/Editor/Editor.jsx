import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { EditorContent } from "@tiptap/react";

import Menubar from "./Menubar";
import TagInput from "./TagInput";
import CoverImageUploader from "./CoverImageUploader"
import useCategories from "../../../hooks/useCategories";
import usePostEditor from "../../../hooks/usePostEditor";

import './Editor.css'

const API_URL = import.meta.env.VITE_API_URL;

function Editor({ post, isEdit, postId }) {
  const navigate = useNavigate();

  // Title
  const [title, setTitle] = useState(post?.title ?? "");

  // Category
  const [categoryId, setCategoryId] = useState(post?.category_id ?? "");
  const { categories, loading } = useCategories();

  // Content
  const editor = usePostEditor(post);

  // Cover Image URL
  const [uploading, setUploading] = useState(false);
  const [coverImageUrl, setCoverImageUrl] = useState(
    post?.cover_image_url || null
  );

  // Published
  const [isPublished, setIsPublished] = useState(post?.status === "published");

  // Tags
  const [tags, setTags] = useState(post?.tags ?? []);

  if (!editor) return null;

  // Event Handling
  const handleSubmit = async () => {
    // placeholder for loading
    if (!title.trim()) return console.error("Title is required");
    if (!categoryId) return console.error("Please select a category");

    const body = {
      title,
      category_id: categoryId,
      content: editor.getJSON(),
      published: isPublished,
      tags,
      cover_image_url:coverImageUrl
    };

    const res = await fetch(
      isEdit ? `${API_URL}/api/posts/${postId}` : `${API_URL}/api/posts`,
      {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      },
    );
    if (!res.ok) return console.error("Failed to save post");

    const saved = (await res.json()).data;
    navigate(
      saved.status === "published"
        ? `/post/${saved.slug}`
        : `/post/${saved.post_id}/edit`,
    );
  };

  const handleCancel = () =>
    navigate(
      isEdit && post.status === "published" ? `/post/${post.slug}` : "/",
    );

  return (
    <div className="editor-container">

      <CoverImageUploader
        initialPreviewUrl={coverImageUrl}
        onUploadSuccess={(url) => setCoverImageUrl(url)}
        onRemove={() => setCoverImageUrl(null)}
        onUploadingChange={setUploading} 
      />

      <label className="one-line-input">
        <span className="field-label">Title : </span>
        <input
          className="field-input"
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>

      <label>
        Category :
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          disabled={loading}
        >
          <option value="" disabled>
            Please Select
          </option>
          {categories.map((item) => (
            <option key={item.category_id} value={item.category_id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>

      <TagInput value={tags} onChange={setTags} />

      <Menubar editor={editor} />
      <EditorContent className="edit-space" editor={editor} />

      <label>
        Published :
        <input
          type="checkbox"
          checked={isPublished}
          onChange={(e) => setIsPublished(e.target.checked)}
        />
      </label>

      <button onClick={handleCancel}>Cancel</button>
      <button onClick={handleSubmit} disabled={uploading}>Submit</button>
    </div>
  );
}
export default Editor;
