import jwt from "jsonwebtoken";

const TOKEN_EXPIRY_MS = 60 * 60 * 1000;

export const setAuthCookie = (res, user) => {
  const token = jwt.sign(
    { userId: user.user_id },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY_MS / 1000 },
  );

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: TOKEN_EXPIRY_MS,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });
};

export const formatUser = (user) => ({
  id: user.user_id,
  username: user.username,
  displayName: user.display_name,
  avatarUrl: user.avatar_url,
  role: user.role,
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_]{3,30}$/;

export const isEmail = (value) => value.length <= 254 && EMAIL_RE.test(value);
export const isUsername = (value) => USERNAME_RE.test(value);
export const isPassword = (value) =>
  typeof value === "string" && value.length >= 8 && Buffer.byteLength(value) <= 72;