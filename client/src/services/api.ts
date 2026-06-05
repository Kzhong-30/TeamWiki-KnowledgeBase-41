import axios from 'axios';
import type {
  User,
  Space,
  SpaceMember,
  DocumentNode,
  DocumentDetail,
  DocumentVersion,
  VersionDiff,
  SearchResult,
  MemberRole,
  DocumentType
} from '@/types';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export interface AuthResponse {
  token: string;
  user: User;
}

export const authApi = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post<AuthResponse>('/auth/register', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', data).then((r) => r.data),
  getMe: () => api.get<{ user: User }>('/auth/me').then((r) => r.data.user)
};

export const spaceApi = {
  getSpaces: () => api.get<Space[]>('/spaces').then((r) => r.data),
  getSpace: (id: string) => api.get<Space>(`/spaces/${id}`).then((r) => r.data),
  createSpace: (data: { name: string; description?: string; icon?: string; color?: string }) =>
    api.post<Space>('/spaces', data).then((r) => r.data),
  updateSpace: (id: string, data: Partial<Space>) =>
    api.put<Space>(`/spaces/${id}`, data).then((r) => r.data),
  deleteSpace: (id: string) => api.delete(`/spaces/${id}`).then((r) => r.data),
  getMembers: (spaceId: string) =>
    api.get<SpaceMember[]>(`/spaces/${spaceId}/members`).then((r) => r.data),
  addMember: (spaceId: string, data: { email: string; role: MemberRole }) =>
    api.post<SpaceMember>(`/spaces/${spaceId}/members`, data).then((r) => r.data),
  updateMember: (spaceId: string, memberId: string, role: MemberRole) =>
    api.put(`/spaces/${spaceId}/members/${memberId}`, { role }).then((r) => r.data),
  removeMember: (spaceId: string, memberId: string) =>
    api.delete(`/spaces/${spaceId}/members/${memberId}`).then((r) => r.data)
};

export const documentApi = {
  getTree: (spaceId: string) =>
    api.get<DocumentNode[]>(`/documents/space/${spaceId}/tree`).then((r) => r.data),
  getDocument: (id: string) =>
    api.get<DocumentDetail>(`/documents/${id}`).then((r) => r.data),
  createDocument: (data: {
    spaceId: string;
    parentId?: string | null;
    name?: string;
    type: DocumentType;
    content?: string;
  }) => api.post<DocumentDetail>('/documents', data).then((r) => r.data),
  updateDocument: (id: string, data: Partial<DocumentDetail> & { createVersion?: boolean }) =>
    api.put<DocumentDetail>(`/documents/${id}`, data).then((r) => r.data),
  deleteDocument: (id: string) => api.delete(`/documents/${id}`).then((r) => r.data),
  moveDocument: (data: {
    documentId: string;
    targetParentId?: string | null;
    targetOrder: number;
    targetSpaceId?: string;
  }) => api.post('/documents/move', data).then((r) => r.data),
  getVersions: (documentId: string) =>
    api.get<DocumentVersion[]>(`/documents/${documentId}/versions`).then((r) => r.data),
  getVersion: (documentId: string, versionId: string) =>
    api.get<DocumentVersion>(`/documents/${documentId}/versions/${versionId}`).then((r) => r.data),
  rollbackVersion: (documentId: string, versionId: string) =>
    api.post(`/documents/${documentId}/versions/${versionId}/rollback`).then((r) => r.data)
};

export const searchApi = {
  search: (query: string, spaceId?: string) =>
    api.get<SearchResult[]>('/search', { params: { q: query, spaceId } }).then((r) => r.data)
};

export const diffApi = {
  compare: (documentId: string, oldVersionId?: string, newVersionId?: string) =>
    api.get<VersionDiff>(`/diff/${documentId}/compare`, {
      params: { oldVersionId, newVersionId }
    }).then((r) => r.data)
};

export default api;
