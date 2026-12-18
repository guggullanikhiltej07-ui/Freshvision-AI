import axios from 'axios';
import type {
  AnalyticsSummary,
  AuthResponse,
  InspectionRecord,
  PredictionResponse,
  UserProfile,
} from '../../shared/types.ts';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (inMemoryAuthToken) {
    config.headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return config;
});

export interface HistoryQueryParams {
  search?: string;
  freshness?: string;
  produce?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface HistoryResponse {
  items: InspectionRecord[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  produce_categories: string[];
}

export async function loginUser(email: string, password: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/api/auth/login', { email, password });
  return data;
}

export async function registerUser(name: string, email: string, password: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/api/auth/register', { name, email, password });
  return data;
}

export async function startDemoSession(): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/api/auth/demo');
  return data;
}

export async function logoutUser(): Promise<void> {
  try {
    await apiClient.post('/api/auth/logout');
  } finally {
    setAuthToken(null);
  }
}

export async function updateProfile(payload: {
  name?: string;
  email?: string;
  role?: string;
  notifications?: UserProfile['notifications'];
}): Promise<{ user: UserProfile }> {
  const { data } = await apiClient.put<{ user: UserProfile }>('/api/auth/profile', payload);
  return data;
}

export async function updatePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
  const { data } = await apiClient.put<{ message: string }>('/api/auth/password', {
    currentPassword,
    newPassword,
  });
  return data;
}

export async function predictFreshness(
  imageFile: File | Blob,
  filename: string,
  source: 'upload' | 'camera',
): Promise<PredictionResponse> {
  const formData = new FormData();
  formData.append('image', imageFile, filename);
  formData.append('source', source);
  const { data } = await apiClient.post<PredictionResponse>('/api/predict', formData, {
    headers: { 'Content-Type': undefined },
  });
  return data;
}

export async function saveGradcamOverlay(inspectionId: string, heatmapDataUrl: string): Promise<{ gradcam_image: string }> {
  const { data } = await apiClient.post<{ gradcam_image: string }>('/api/gradcam', {
    inspection_id: inspectionId,
    heatmap_data_url: heatmapDataUrl,
  });
  return data;
}

export async function fetchHistory(params: HistoryQueryParams = {}): Promise<HistoryResponse> {
  const { data } = await apiClient.get<HistoryResponse>('/api/history', { params });
  return data;
}

export async function fetchInspectionById(id: string): Promise<InspectionRecord> {
  const { data } = await apiClient.get<InspectionRecord>(`/api/history/${encodeURIComponent(id)}`);
  return data;
}

export async function deleteInspection(id: string): Promise<{ success: boolean; deleted_id: string }> {
  const { data } = await apiClient.delete<{ success: boolean; deleted_id: string }>(
    `/api/history/${encodeURIComponent(id)}`,
  );
  return data;
}

export async function fetchAnalytics(): Promise<AnalyticsSummary> {
  const { data } = await apiClient.get<AnalyticsSummary>('/api/analytics');
  return data;
}

export async function downloadServerPdf(id: string): Promise<Blob> {
  const { data } = await apiClient.get<Blob>(`/api/reports/pdf/${encodeURIComponent(id)}`, {
    responseType: 'blob',
  });
  return data;
}

export async function downloadServerCsv(params: { freshness?: string; produce?: string; id?: string } = {}): Promise<Blob> {
  const { data } = await apiClient.get<Blob>('/api/reports/csv', {
    params,
    responseType: 'blob',
  });
  return data;
}

export function extractApiError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const serverMsg = error.response?.data?.error || error.response?.data?.detail;
    if (typeof serverMsg === 'string' && serverMsg.trim()) return serverMsg;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
