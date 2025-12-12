import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Don't redirect on 401 - let individual pages handle auth requirements
    // Public pages (auctions) should be accessible without login
    return Promise.reject(error);
  }
);

export default api;
