export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Finding {
  finding_id: string;
  scan_id: string;
  category: string;
  sub_category?: string;
  confidence: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  bbox: BoundingBox;
  ocr_text_reference?: string;
  explanation: string;
  recommended_action: string;
  selected_for_protection: boolean;
  applied_protection_method?: string;
}

export interface AttackStep {
  attack_name: string;
  description: string;
  residual_detected: boolean;
  details?: string;
}

export interface VerificationResult {
  scan_id: string;
  total_iterations: number;
  initial_sensitive_regions: number;
  residual_sensitive_regions: number;
  status: 'PRIVACY_VERIFIED' | 'VERIFICATION_INCOMPLETE';
  attack_steps: AttackStep[];
  protected_image_url?: string;
}

export interface Evidence {
  evidence_id: string;
  exposure_id: string;
  screenshot_url?: string;
  matched_image_url?: string;
  metrics: Record<string, any>;
  evidence_hash: string;
  created_at: string;
}

export interface Exposure {
  exposure_id: string;
  scan_id: string;
  source_url: string;
  domain: string;
  direct_image_url?: string;
  similarity_score: number;
  ocr_similarity?: number;
  match_classification: 'HIGH_CONFIDENCE' | 'PROBABLE' | 'POSSIBLE';
  exposed_categories?: string[];
  status: string;
  first_detected_at: string;
  evidence?: Evidence;
}

export interface Scan {
  scan_id: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  width: number;
  height: number;
  status: string;
  final_status?: string;
  consent_decision?: string;
  risk_score?: string;
  original_image_url?: string;
  protected_image_url?: string;
  pdf_report_url?: string;
  created_at: string;
  findings?: Finding[];
  exposures?: Exposure[];
}

export interface RemovalRequest {
  request_id: string;
  exposure_id: string;
  template_type: string;
  recipient_email?: string;
  subject: string;
  body_text: string;
  status: string;
  submitted_at?: string;
  notes?: string;
}

export interface BenchmarkMetricRow {
  metric: string;
  single_pass: string;
  safeshare: string;
  unit: string;
  improvement: string;
}

export interface BenchmarkSampleDetail {
  doc_id: string;
  doc_type: string;
  total_pii: number;
  single_pass_residuals: number;
  safeshare_residuals: number;
  safeshare_iterations: number;
  time_single_ms: number;
  time_safeshare_ms: number;
}

export interface BenchmarkResult {
  status: string;
  samples_evaluated: number;
  comparison_table: BenchmarkMetricRow[];
  sample_details: BenchmarkSampleDetail[];
  dataset_dir: string;
}

export interface LiteraturePaper {
  id: string;
  title: string;
  venue: string;
  authors: string;
  key_takeaway: string;
}

export interface CoreMetricInfo {
  code: string;
  name: string;
  description: string;
}

export interface LiteratureSummary {
  title: string;
  research_gap: string;
  literature_survey: LiteraturePaper[];
  core_metrics: CoreMetricInfo[];
}

