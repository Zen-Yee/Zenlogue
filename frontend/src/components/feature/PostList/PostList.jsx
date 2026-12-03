import "./PostList.css";
import HorizontalCard from "./HorizontalCard";

function PostList({ posts, className = "" }) {
  return (
    <div className={`postfeed-container ${className}`}>
      {posts.map((post) => (
        <HorizontalCard
          className="postfeed-cards"
          key={post.post_id}
          id={post.post_id}
          title={post.title}
          slug={post.slug}
          excerpt={post.excerpt}
          imageURL={post.cover_image_url}
          publishedDate={post.published_at}
          updatedDate={post.updated_at}
          categoryName={post.category_name}
          categorySlug={post.cover_image_url}
          authorID={post.author_id}
          author={post.author_name}
          tags={post.tags}
          LikeCount={post.like_count}
          DislikeCount={post.dislike_count}
        />
      ))}
    </div>
  );
}

export default PostList;
