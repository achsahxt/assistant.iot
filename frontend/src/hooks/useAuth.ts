import { useState } from "react";

import { login as loginRequest, signup as signupRequest } from "../api/client";
import type { UserPublic } from "../types/chat";

const TOKEN_KEY = "assistant_ai_token";
const USER_KEY = "assistant_ai_user";

export function useAuth() {
  const [accessToken, setAccessToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<UserPublic | null>(() => {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserPublic;
    } catch {
      localStorage.removeItem(USER_KEY);
      return null;
    }
  });

  async function login(email: string, password: string) {
    const response = await loginRequest(email, password);
    localStorage.setItem(TOKEN_KEY, response.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    setAccessToken(response.access_token);
    setUser(response.user);
  }

  async function signup(email: string, password: string, role: string) {
    const response = await signupRequest(email, password, role);
    localStorage.setItem(TOKEN_KEY, response.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    setAccessToken(response.access_token);
    setUser(response.user);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setAccessToken(null);
    setUser(null);
  }

  return {
    accessToken,
    user,
    login,
    signup,
    logout,
  };
}
