import axios from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ? `${process.env.NEXT_PUBLIC_API_URL}/api` : 'http://localhost:4000/api',
});

api.interceptors.response.use(
  r => r,
  async err => {
    if (err.response?.status === 401) {
      if (typeof window !== 'undefined') {
        const { useAuthStore } = await import('@/store/auth');
        const store = useAuthStore.getState();
        if (store.refreshToken) {
          try {
            const res = await axios.post(`${api.defaults.baseURL}/auth/refresh`, { refreshToken: store.refreshToken });
            store.setAuth(res.data.accessToken, res.data.refreshToken, store.user);
            err.config.headers['Authorization'] = `Bearer ${res.data.accessToken}`;
            return api.request(err.config);
          } catch { store.logout(); }
        }
      }
    }
    return Promise.reject(err);
  }
);
