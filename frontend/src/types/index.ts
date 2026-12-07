export type StepKey = 'UPLOAD' | 'DETECT' | 'MASK' | 'VERIFY' | 'DOWNLOAD' | 'ONLINE_CHECK';

export type MaskMethod = 'black' | 'blur' | 'pixelate';

export type FormatStatus = 'Format verified' | 'Needs review' | 'Detected';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectedField {
  id: string;
  category: string;
  printed_label: string;
  format_status: FormatStatus;
  validation_note: string;
  redacted_preview: string;
  confidence: number;
  bbox: BoundingBox;
  anchor_bbox?: BoundingBox;
  masked: boolean;
  mask_method: MaskMethod;
  is_manual?: boolean;
}

export interface FieldVerifyResult {
  field_id: string;
  category: string;
  printed_label: string;
  masked: boolean;
  mask_method: MaskMethod;
  status: 'PASS' | 'FAIL' | 'UNMASKED';
  detail: string;
  escalated?: boolean;
}

export interface VerifyAttemptLog {
  iteration: number;
  checkedCount: number;
  failedCount: number;
  action: string;
}

export interface OnlineMatch {
  position: number;
  title: string;
  source: string;
  link: string;
  thumbnail: string;
}

export interface DetectResponse {
  image_hash: string;
  document_type: string;
  provider_used: string;
  width: number;
  height: number;
  fields: Omit<DetectedField, 'masked' | 'mask_method'>[];
  cached_online_matches: OnlineMatch[] | null;
}

export interface HistoryRecord {
  id: string;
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
  created_at: string;
  online_matches: OnlineMatch[] | null;
}

export interface AISettingsState {
  primary_provider: string;
  primary_configured: boolean;
  gemini_fallback_enabled: boolean;
  gemini_configured: boolean;
  serpapi_configured: boolean;
}
