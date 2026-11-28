import axios from 'axios';
export const api = axios.create({baseURL:'http://localhost:3333'});
api.interceptors.request.use(config => {
  const token = localStorage.getItem('cafeteria_token');
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && error.config?.url !== '/auth/login'
      && localStorage.getItem('cafeteria_token')) {
    localStorage.removeItem('cafeteria_token');
    window.location.reload();
  }
  return Promise.reject(error);
});
