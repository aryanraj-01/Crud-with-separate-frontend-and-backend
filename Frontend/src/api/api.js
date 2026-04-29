import axios from "axios";

// Using http port 11524 to avoid SSL certificate issues in development
const API = axios.create({
  baseURL: "http://localhost:11524/api",
});

API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.clear();
      window.location.replace("/");
    }
    return Promise.reject(error);
  }
);

export function saveSession(data) {
  localStorage.setItem("token",    data.accessToken);
  localStorage.setItem("refresh",  data.refreshToken);
  localStorage.setItem("role",     data.role     || "");
  localStorage.setItem("fullName", data.fullName || "");
  localStorage.setItem("email",    data.email    || "");
}

export function getRole()     { return localStorage.getItem("role")     || ""; }
export function getFullName() { return localStorage.getItem("fullName") || ""; }
export function getEmail()    { return localStorage.getItem("email")    || ""; }
export function isLoggedIn()  { return !!localStorage.getItem("token"); }

export function logout() {
  localStorage.clear();
  window.location.replace("/");
}

export default API;