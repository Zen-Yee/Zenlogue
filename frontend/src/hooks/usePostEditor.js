import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

export default function usePostEditor(post) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: post?.content ?? "",
  });

  return editor;
}