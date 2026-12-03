import {
  Bold,
  Italic,
  Strikethrough,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Undo,
  Redo,
} from "lucide-react";
import "./Menubar.css";

function Menubar({ editor }) {
  if (!editor) return null;

  const items = [
    {
      title: "Bold", icon: Bold, type: "bold",
      run: () => editor.chain().focus().toggleBold().run()
    },
    {
      title: "Italic", icon: Italic, type: "italic",
      run: () => editor.chain().focus().toggleItalic().run()
    },
    {
      title: "Strikethrough", icon: Strikethrough, type: "strike",
      run: () => editor.chain().focus().toggleStrike().run()
    },
    {
      title: "Heading", icon: Heading2, type: "heading", attrs: { level: 2 },
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run()
    },
    {
      title: "Bullet List", icon: List, type: "bulletList",
      run: () => editor.chain().focus().toggleBulletList().run()
    },
    {
      title: "Ordered List", icon: ListOrdered, type: "orderedList",
      run: () => editor.chain().focus().toggleOrderedList().run()
    },
    {
      title: "Quote", icon: Quote, type: "blockquote",
      run: () => editor.chain().focus().toggleBlockquote().run()
    },
  ];

  return (
    <div className="menu-bar">
      {items.map(({ title, icon: Icon, type, attrs, run }) => {
        const active = editor.isActive(type, attrs);
        return (
          <button
            key={title}
            type="button"
            onClick={run}
            className={`menu-btn ${active ? "active" : ""}`}
            title={title}
            aria-label={title}
            aria-pressed={active}
          >
            <Icon size={16} />
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => editor.chain().focus().undo().run()}
        className="menu-btn"
        disabled={!editor.can().undo()}
        title="Undo"
        aria-label="Undo"
      >
        <Undo size={16} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().redo().run()}
        className="menu-btn"
        disabled={!editor.can().redo()}
        title="Redo"
        aria-label="Redo"
      >
        <Redo size={16} />
      </button>
    </div>
  );
}

export default Menubar;
