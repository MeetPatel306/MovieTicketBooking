import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export const API_URL = `${API_BASE_URL}/api`;

export const TOKEN_KEY = 'token';

// Use this for every call to the back end. It adds the login token
// ("Authorization: Bearer ...") and sends the user back to the login page
// when the token is missing or has expired.
export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);
