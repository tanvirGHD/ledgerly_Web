import { createContext, useContext, useEffect, useState } from "react";
import api, { GOOGLE_AUTH_URL } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Sessions live in an httpOnly cookie now; remove any legacy token.
    localStorage.removeItem("ledgerly_token");
    api
      .get("/auth/me")
      .then((res) => setUser(res.data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function signIn(email, password) {
    const res = await api.post("/auth/signin", { email, password });
    setUser(res.data.user);
    return res.data.user;
  }

  async function signUp(displayName, email, password) {
    const res = await api.post("/auth/signup", { displayName, email, password });
    setUser(res.data.user);
    return res.data.user;
  }

  async function signOut() {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
    }
  }

  function signInWithGoogle() {
    window.location.href = GOOGLE_AUTH_URL;
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, signIn, signUp, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
