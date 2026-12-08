import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import authRouter from './src/modules/auth/auth.routes.js';
import postRouter from './src/modules/post/post.routes.js';
import reactionRouter from './src/modules/reaction/reaction.routes.js';
import commentRouter from './src/modules/comment/comment.routes.js';
import postCommentRouter from './src/modules/comment/comment.routes.js';
import errorMiddleware from './src/middleware/error.middleware.js';

dotenv.config(); // loads environment variables from .env file
const app = express(); 

// Set up Express middleware.
app.use(express.json()); //Parse incoming request with JSON body
app.use(express.urlencoded({ extended: true })); // Parses URL-encoded form data (from HTML forms).
app.use(cookieParser());
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));

// Mounting routes
app.use('/api/auth', authRouter); // Log in, Log out, Register
app.use('/api/posts/:id/reaction', reactionRouter); // fetch posts
app.use("/api/posts/:id/comments", postCommentRouter);
app.use("/api/posts", postRouter);
app.use("/api/comments", commentRouter);

app.use(errorMiddleware);

export default app;
