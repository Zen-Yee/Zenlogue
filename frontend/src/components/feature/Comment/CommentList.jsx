import "./CommentList.css";
import CommentCards from "./CommentCard";

function CommentList({ classname="", comments }) {
  return (
    <div className={`comment-list ${classname}`}>
      <h3>Comments</h3>
      {comments.map((x) => (
        <CommentCards
          username={x.author_name}
          content={x.content}
          lastUpdated={x.updated_at}
          imageURL={x.avatar_url}
        />
      ))}
    </div>
  );
}

export default CommentList;
