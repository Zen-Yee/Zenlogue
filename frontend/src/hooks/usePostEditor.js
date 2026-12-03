import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

export default function usePostEditor(post) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: post?.content ?? "",
    shouldRerenderOnTransaction: true,   // keeps the toolbar in sync
  });

  return editor;
}