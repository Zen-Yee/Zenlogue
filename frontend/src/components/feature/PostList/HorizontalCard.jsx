import ReactionBar from "../../ui/ReactionBar/ReactionBar";
import "./HorizontalCard.css";

import { Link } from "react-router-dom";

import { formatDate } from "../../../utils/date";

function HorizontalCard({
  id,
  title,
  slug,
  excerpt,
  imageURL,
  publishedDate,
  updatedDate,
  categoryName,
  categorySlug,
  authorID,
  author,
  tags,
  LikeCount = 0,
  DislikeCount = 0,
  CommentCount = 0,
}) {
  return (
    <div className="horizontal-card">
      <div className="card-image">
        <img src={imageURL} />
      </div>
      <div className="card-text">
        <h4>{categoryName}</h4>
        <div className="card-title">
          <Link to={`/post/${slug}`}>
            <h3>{title}</h3>
          </Link>
          <p>{formatDate(publishedDate)}</p>
        </div>
        <h4>{author}</h4>
        <div className="card-content">
          <p>{excerpt}</p>
          <Link to={`/post/${slug}`}>
            <p>Read More</p>
          </Link>
          <ReactionBar
            className=""
            LikeCount={LikeCount}
            DislikeCount={DislikeCount}
            CommentCount={CommentCount}
          />
        </div>
      </div>
    </div>
  );
}

export default HorizontalCard;
