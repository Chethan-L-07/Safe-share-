import axios from 'axios';
import { Scan, Finding, VerificationResult, Exposure, RemovalRequest } from '../types';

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
          // Ignore storage errors in restricted contexts
        }
        return normalized;
      }
    }
    try {
      const saved = window.sessionStorage.getItem('safeshare_api_origin');
      if (saved) return normalizeOrigin(saved);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }
  return normalizeOrigin(import.meta.env.VITE_API_URL);
}

export function resolveBackendUrl(path?: string | null): string {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  const origin = getApiOrigin();
  if (!origin) return path;
  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
}

const API_ORIGIN = getApiOrigin();
const API_BASE = API_ORIGIN ? `${API_ORIGIN}/api` : '/api';

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const scansApi = {
  uploadImage: async (file: File): Promise<{ scan_id: string; original_image_url: string; original_filename: string; width: number; height: number }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post('/scans', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  loadSampleDocument: async (sampleType: string): Promise<{ scan_id: string; original_image_url: string; original_filename: string; width: number; height: number }> => {
    const res = await apiClient.post(`/scans/sample/${sampleType}`);
    return res.data;
  },

  getScan: async (scanId: string): Promise<Scan> => {

    const res = await apiClient.get(`/scans/${scanId}`);
    return res.data;
  },

  analyzeImage: async (scanId: string): Promise<Finding[]> => {
    const res = await apiClient.post(`/scans/${scanId}/analyze`);
    return res.data;
  },

  submitConsent: async (scanId: string, decision: string, selectedFindingIds?: string[], customFindings?: Finding[]): Promise<Scan> => {
    const res = await apiClient.post(`/scans/${scanId}/consent`, {
      decision,
      selected_finding_ids: selectedFindingIds || [],
      custom_findings: customFindings || [],
    });
    return res.data;
  },

  protectAndVerify: async (scanId: string, defaultMethod = 'ADAPTIVE', defaultStrength = 'HIGH'): Promise<VerificationResult> => {
    const res = await apiClient.post(`/scans/${scanId}/protect`, {
      default_method: defaultMethod,
      default_strength: defaultStrength,
    });
    return res.data;
  },

  discoverExposure: async (scanId: string): Promise<Exposure[]> => {
    const res = await apiClient.post(`/scans/${scanId}/exposure-search`);
    return res.data;
  },

  getExposures: async (scanId: string): Promise<Exposure[]> => {
    const res = await apiClient.get(`/scans/${scanId}/exposures`);
    return res.data;
  },

  createRemovalRequest: async (exposureId: string, templateType: string, recipientEmail?: string, notes?: string): Promise<RemovalRequest> => {
    const res = await apiClient.post(`/exposures/${exposureId}/removal-request`, {
      template_type: templateType,
      recipient_email: recipientEmail,
      notes: notes,
    });
    return res.data;
  },

  updateRemovalRequest: async (requestId: string, status: string, notes?: string): Promise<RemovalRequest> => {
    const res = await apiClient.patch(`/removal-requests/${requestId}`, {
      status,
      notes,
    });
    return res.data;
  },

  generateReport: async (scanId: string): Promise<{ scan_id: string; pdf_report_url: string }> => {
    const res = await apiClient.post(`/scans/${scanId}/generate-report`);
    return res.data;
  },
};

export const benchmarkApi = {
  getLiteratureSummary: async (): Promise<any> => {
    const res = await apiClient.get('/benchmark/literature-summary');
    return res.data;
  },

  getLatestBenchmark: async (): Promise<any> => {
    const res = await apiClient.get('/benchmark/latest');
    return res.data;
  },

  runBenchmark: async (sampleCount: number = 5): Promise<any> => {
    const res = await apiClient.post('/benchmark/run', { sample_count: sampleCount });
    return res.data;
  },

  generateDataset: async (count: number = 10, addNoise: boolean = true): Promise<any> => {
    const res = await apiClient.post('/benchmark/generate-dataset', { count, add_noise: addNoise });
    return res.data;
  },
};

