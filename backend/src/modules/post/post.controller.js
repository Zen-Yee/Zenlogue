import * as postService from "./post.service.js";
import { httpError } from "../../utils/httpError.js";
import { isUuid, clean } from "../../utils/validators.js";
import { validatePostFields } from "./post.utils.js";

export const listPosts = async (req, res, next) => {

  const categorySlug = clean(req.query.category).toLowerCase() || null;
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

  try {
    const [posts, total] = await Promise.all([
      postService.findPublishedPosts(limit, offset, categorySlug),
      postService.getTotalPosts(categorySlug),
    ]);

    res.status(200).json({
      success: true,
      data: posts,
      total,
      limit,
      offset
    });
  } catch (err) {
    next(err);
  }
};

export const getPostById = (req, res) => {
  res.status(200).json({ success: true, postData: req.post });  // already loaded by the middleware
};

export const getPostBySlug = async (req, res, next) => {
  try {
    const postSlug = clean(req.params.slug).toLowerCase();
    if (!postSlug) throw httpError(404, "Post not found");

    const post = await postService.findPublishedPostBySlug(postSlug);
    if (!post) throw httpError(404, "Post not found");

    res.status(200).json({
      success: true,
      data: post
    });

  } catch (err) {
    next(err);
  }
};


export const createPost = async (req, res, next) => {
  try {
    const fields = validatePostFields(req.body);
    const newPost = await postService.createPost(req.user.userId, fields);

    res.status(201).json({
      success: true,
      data: newPost,
    });

  } catch (err) {
    next(err);
  }
};

export const updatePost = async (req, res, next) => {
  try {
    // requirePostOwner has already verified ownership and set req.post
    const fields = validatePostFields(req.body, { partial: true });
    const updatedPost = await postService.updatePost(req.post.post_id, fields);

    res.status(200).json({ success: true, data: updatedPost });
  } catch (err) {
    next(err);
  }
};

export const deletePost = async (req, res, next) => {
  try {
    await postService.deletePost(req.post.post_id);

    res.status(200).json({
      success: true,
      message: "Post deleted",
    });
  } catch (err) {
    next(err);
  }
};

export const getCategories = async (req, res, next) => {
  try {
    const categories = await postService.getCategoriesList();

    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (err) {
    next(err);
  }
};

export const searchPosts = async (req, res, next) => {
  try {
    const q = clean(req.query.q).slice(0, 100);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

    if (q.length < 2) {
      return res.status(200).json({ success: true, data: [], total: 0, limit, offset });
    }

    const { posts, total } = await postService.searchPublishedPosts(q, limit, offset);

    res.status(200).json({ success: true, data: posts, total, limit, offset });
  } catch (err) {
    next(err);
  }
};

export const publishPost = async (req, res, next) => {
  try {

    const { publish } = req.body;
    if (typeof publish !== "boolean") {
      throw httpError(400, "Publish must be true or false");
    }

    const post = await postService.updatePublish(req.post.post_id, publish);

    res.status(200).json({
      success: true,
      data: post,
    });
  } catch (err) {
    next(err);
  }
};
