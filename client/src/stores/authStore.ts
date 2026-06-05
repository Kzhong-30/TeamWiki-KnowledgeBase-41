import { makeAutoObservable } from 'mobx';
import type { User } from '@/types';
import { authApi } from '@/services/api';

class AuthStore {
  user: User | null = null;
  token: string | null = null;
  loading = false;

  constructor() {
    makeAutoObservable(this);
    this.loadFromStorage();
  }

  private loadFromStorage() {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (token && userStr) {
      this.token = token;
      this.user = JSON.parse(userStr);
    }
  }

  async register(username: string, email: string, password: string) {
    this.loading = true;
    try {
      const result = await authApi.register({ username, email, password });
      this.setAuth(result.token, result.user);
      return result;
    } finally {
      this.loading = false;
    }
  }

  async login(email: string, password: string) {
    this.loading = true;
    try {
      const result = await authApi.login({ email, password });
      this.setAuth(result.token, result.user);
      return result;
    } finally {
      this.loading = false;
    }
  }

  private setAuth(token: string, user: User) {
    this.token = token;
    this.user = user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  }

  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  async fetchMe() {
    try {
      const user = await authApi.getMe();
      this.user = user;
      localStorage.setItem('user', JSON.stringify(user));
    } catch (error) {
      this.logout();
    }
  }

  get isAuthenticated() {
    return !!this.token && !!this.user;
  }
}

export const authStore = new AuthStore();
