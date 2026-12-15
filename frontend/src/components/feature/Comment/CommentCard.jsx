import React from "react";
import "./CommentCard.css";

function CommentCards({username, content, lastUpdated, imageURL}) {
  return (
    <div className="comment-card">
      <div className="comment-author">
        <img src={imageURL} alt="User profile picture" />
        <h4>{username}</h4>
      </div>
      <div>
        <p>{content}</p>
        <p>{lastUpdated}</p>
      </div>
    </div>
  );
}

export default CommentCards;
