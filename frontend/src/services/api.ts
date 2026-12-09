import axios from 'axios';
import {
  AISettingsState,
  DetectResponse,
  HistoryRecord,
  OnlineMatch,
} from '../types';

function normalizeOrigin(raw?: string | null): string {
  if (!raw) return '';
  return raw.trim().replace(/\/+$/, '').replace(/\/api$/, '');
}

export function getApiOrigin(): string {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const paramApi = params.get('api');
    if (paramApi) {
      const normalized = normalizeOrigin(paramApi);
      if (normalized) {
        try {
          window.sessionStorage.setItem('safeshare_api_origin', normalized);
        } catch {
          // Ignore restricted storage errors
        }
        return normalized;
      }
    }
    try {
      const saved = window.sessionStorage.getItem('safeshare_api_origin');
      if (saved) return normalizeOrigin(saved);
    } catch {
      // Ignore restricted storage errors
    }
  }
  return normalizeOrigin(import.meta.env.VITE_API_URL);
}

const API_ORIGIN = getApiOrigin();
const API_BASE = API_ORIGIN ? `${API_ORIGIN}/api/v2` : '/api/v2';

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const safeshareApi = {
  detectDocument: async (file: File): Promise<DetectResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<DetectResponse>('/detect', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  getSettings: async (): Promise<AISettingsState> => {
    const res = await apiClient.get<AISettingsState>('/settings');
    return res.data;
  },

  updateSettings: async (geminiFallbackEnabled: boolean): Promise<AISettingsState> => {
    const res = await apiClient.patch<AISettingsState>('/settings', {
      gemini_fallback_enabled: geminiFallbackEnabled,
    });
    return res.data;
  },

  getHistory: async (): Promise<HistoryRecord[]> => {
    const res = await apiClient.get<HistoryRecord[]>('/history');
    return res.data;
  },

  saveHistory: async (payload: {
    image_hash: string;
    filename: string;
    document_type: string;
    provider_used: string;
    fields: {
      id: string;
      category: string;
      printed_label: string;
      format_status: string;
      masked: boolean;
      mask_method: string;
      verify_status: string;
    }[];
    verify_status: string;
    verify_passed: number;
    verify_total: number;
  }): Promise<{ id: string; status: string }> => {
    const res = await apiClient.post('/history', payload);
    return res.data;
  },

  deleteHistory: async (id: string): Promise<void> => {
    await apiClient.delete(`/history/${id}`);
  },

  checkOnline: async (params: {
    imageHash: string;
    documentType: string;
    publicImageUrl?: string;
    forceRefresh?: boolean;
    file?: File | null;
  }): Promise<{
    image_hash: string;
    cached: boolean;
    requires_public_url?: boolean;
    message?: string;
    matches: OnlineMatch[];
  }> => {
    const formData = new FormData();
    formData.append('image_hash', params.imageHash);
    formData.append('document_type', params.documentType);
    if (params.publicImageUrl) {
      formData.append('public_image_url', params.publicImageUrl);
    }
    if (params.forceRefresh) {
      formData.append('force_refresh', 'true');
    }
    if (params.file) {
      formData.append('file', params.file);
    }
    const res = await apiClient.post('/online-check', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};
