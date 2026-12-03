import { useState } from "react";
import "./TagInput.css";

const TAG_RE = /^[\p{L}\p{N}_]{1,50}$/u;   // same rule as the backend
const normalize = (raw) => raw.trim().replace(/^#+/, "").toLowerCase();

function TagInput({ label = "Tags:", value, onChange, max = 5 }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const addTag = (raw) => {
    const tag = normalize(raw);
    if (!tag) return setText("");

    if (!TAG_RE.test(tag)) return setError("Use letters, numbers or underscore only");
    if (value.includes(tag)) { setText(""); return setError(""); }
    if (value.length >= max) return setError(`At most ${max} tags`);

    onChange([...value, tag]);
    setText("");
    setError("");
  };

  const removeTag = (tag) => onChange(value.filter((t) => t !== tag));

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === "," || e.key === " ") {
      e.preventDefault();               // Enter must not submit anything
      addTag(text);
    } else if (e.key === "Backspace" && text === "" && value.length > 0) {
      removeTag(value[value.length - 1]);   // backspace on an empty box removes the last pill
    }
  };

  return (
    <div className="tag-input">
      <label>
        {label}
        <div className="tag-input-box">
          {value.map((tag) => (
            <span key={tag} className="tag-pill">
              #{tag}
              <button type="button" onClick={() => removeTag(tag)} aria-label={`Remove tag ${tag}`}>
                ×
              </button>
            </span>
          ))}
          <input
            value={text}
            onChange={(e) => { setText(e.target.value); setError(""); }}
            onKeyDown={handleKeyDown}
            onBlur={() => addTag(text)}     // a half-typed tag isn't lost when clicking Submit
            placeholder={value.length < max ? "Add a tag" : ""}
            disabled={value.length >= max}
          />
        </div>
      </label>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export default TagInput;