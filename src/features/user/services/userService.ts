import { API_BASE_URL } from '@/shared/constants';
import { getAuthHeaders } from '@/shared/utils/auth';

async function request(endpoint: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const authHeaders = await getAuthHeaders();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const config: RequestInit = {
    credentials: 'include',
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...authHeaders,
      ...options.headers,
    } as HeadersInit,
  };

  const response = await fetch(url, config);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Đã xảy ra lỗi không xác định' }));
    throw new Error(errorData.error || errorData.message || `Lỗi máy chủ (${response.status})`);
  }

  return response.json();
}

export const userService = {
  getProfile: async () => {
    return request('/users/profile');
  },

  updateProfile: async (data: { firstName: string; lastName: string } | FormData) => {
    return request('/users/profile', {
      method: 'PUT',
      body: data instanceof FormData ? data : JSON.stringify(data),
    });
  },

  changePassword: async (data: { currentPassword?: string; newPassword?: string }) => {
    return request('/users/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getTestHistory: async () => {
    return request('/users/test-history');
  },
};
