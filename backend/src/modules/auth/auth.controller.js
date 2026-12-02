import * as authService from "./auth.service.js";
import { setAuthCookie, formatUser, isEmail, isUsername, isPassword } from "./auth.utils.js";
import { httpError } from "../../utils/httpError.js";
import {clean}  from "../../utils/validators.js";

export const signupSubmit = async (req, res, next) => {
  try {
    const username = clean(req.body.username);
    const email = clean(req.body.email).toLowerCase();
    const { password, confirmPassword } = req.body;

    if (!username || !email || !password || !confirmPassword) return next(httpError(400, "All fields are required"));
    if (typeof password !== "string" || typeof confirmPassword !== "string") return next(httpError(400, "Invalid password"));
    if (password !== confirmPassword) return next(httpError(400, "Passwords do not match"))
    if (!isEmail(email)) return next(httpError(400, "Invalid email address"));
    if (!isUsername(username)) return next(httpError(400, "Username must be 3-30 letters, numbers or underscores"));
    if (!isPassword(password)) return next(httpError(400, "Password must be 8-72 characters"));

    const user = await authService.createUser(username, email, password);

    setAuthCookie(res, user);

    res.status(201).json({
      success: true,
      message: "Register Success",
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

export const loginSubmit = async (req, res, next) => {
  try {
    const email = clean(req.body.email).toLowerCase();
    const { password } = req.body;

    if (!email || !password) return next(httpError(400, "All fields are required"));

    const user = await authService.loginUser(email, password);

    setAuthCookie(res, user);

    res.status(200).json({
      success: true,
      message: "Login Success",
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

export const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};