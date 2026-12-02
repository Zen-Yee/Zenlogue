import { createContext, useContext, useState } from "react";
import Spinner from "../components/ui/Spinner/Spinner";

const API_URL = import.meta.env.VITE_API_URL;
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // null = not logged in
  const [loading, setLoading] = useState(false);

  // Restore the session from the cookie on page load
  useEffect(() => {
    let ignore = false;

    const loadUser = async () => {
      try {
        const res = await fetch(`${API_URL}/api/auth/me`, { credentials: "include" });
        if (!ignore) setUser(res.ok ? (await res.json()).user : null);
      } catch {
        if (!ignore) setUser(null);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadUser();
    return () => { ignore = true; };
  }, []);

  const logout = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) console.error("Logout failed");
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext value={{ user, setUser, logout }}>
      {loading ? (
        <div>
          <Spinner />
        </div>
      ) : (
        children
      )}
    </AuthContext>
  );
};

export const useAuth = () => useContext(AuthContext);
