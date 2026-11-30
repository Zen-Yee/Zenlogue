import db from "../../config/pool.js";
import bcrypt from "bcrypt";
import { httpError } from "../../utils/httpError.js";

export const createUser = async (username, email, password) => {
  const passwordHash = await bcrypt.hash(password, 10);

  const query = `
  INSERT INTO users ( email, username, password_hash, display_name ) 
  VALUES ($1, $2, $3, $2) 
  RETURNING user_id, email, username, display_name, avatar_url, role, status
  `;

  try {
    const result = await db.query(query, [
      email,
      username,
      passwordHash,
    ]);

    return result.rows[0];
  } catch (err) {
    if (err.code === "23505") throw httpError(409, "Email or username already exists");
  }
};

export const loginUser = async (email, password) => {

  const query = `
  SELECT user_id, email, username, password_hash, display_name, avatar_url, role, status FROM users 
  WHERE email = $1
  `;

  const result = await db.query(query, [email]);
  if (result.rows.length === 0) throw httpError(401,"Invalid credentials");
  
  const user = result.rows[0];
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) throw httpError(401,"Invalid credentials");

  if (user.status !== "active") throw httpError(403, "Account is unavailable");

  const { password_hash, ...safeUser } = user;
  return safeUser;

};

export const getUserForAuth = async (userId) => {
  const query = `
    SELECT user_id, role, status
    FROM users
    WHERE user_id = $1
    AND deleted_at IS NULL
  `;

  const result = await db.query(query, [userId]);

  return result.rows[0] ?? null;
};