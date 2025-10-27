import axios from 'axios';

const api = axios.create({
  baseURL: 'https://chat-app-production-5749.up.railway.app/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

export default api;

