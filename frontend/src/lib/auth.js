import Cookies from "js-cookie";

const cookieOptions = { expires: 1 / 24 };

export const saveAuth = ({ token, user, expiresAt }) => {
  Cookies.set("token", token, cookieOptions);
  Cookies.set("user", JSON.stringify(user), cookieOptions);
  if (expiresAt) {
    Cookies.set("expiresAt", expiresAt, cookieOptions);
  }
};

export const clearAuth = () => {
  Cookies.remove("token");
  Cookies.remove("user");
  Cookies.remove("expiresAt");
};

export const getStoredUser = () => {
  const raw = Cookies.get("user");
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const getToken = () => Cookies.get("token");
