import axios from 'axios';

const api = axios.create({
  // Use dynamic hostname to support mobile access on local network
  baseURL: `http://${window.location.hostname}/cp-kominfo/backend/api`, 
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to add JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('jwt_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export default api;
