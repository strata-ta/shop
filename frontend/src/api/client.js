import axios from 'axios';

// Single axios instance used by the whole app.
// VITE_API_URL lets us point at localhost during development
// and at the AWS backend URL in production without code changes.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  withCredentials: true, // sends the guest session cookie
});

// Attach the JWT (if the user is logged in) to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
