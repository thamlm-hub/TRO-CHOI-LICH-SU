const SESSION_KEY = "historyQuizAdminAuthenticated";
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "123456";

export function loginAdmin(username, password) {
  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) return false;
  try {
    sessionStorage.setItem(SESSION_KEY, "true");
    return true;
  } catch {
    return false;
  }
}

export function isAdminAuthenticated() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "true";
  } catch {
    return false;
  }
}

export function logoutAdmin() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // The user can still leave the management route.
  }
}
