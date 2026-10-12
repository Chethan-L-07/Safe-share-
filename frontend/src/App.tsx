import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { ProgressStepper, StepKey } from './components/ProgressStepper';
import { ImageCanvas } from './components/ImageCanvas';
import { FindingsPanel } from './components/FindingsPanel';
import { ConsentView } from './components/ConsentView';
import { ProtectionWorkspace } from './components/ProtectionWorkspace';
import { ExposureResultsView } from './components/ExposureResultsView';
import { RemovalRequestModal } from './components/RemovalRequestModal';
import { FinalResultsView } from './components/FinalResultsView';
import { LegalModal, PolicyModalType } from './components/LegalModal';
import { CookieBanner } from './components/CookieBanner';
import { BenchmarkLabView } from './components/BenchmarkLabView';
import { scansApi } from './services/api';
import { Scan, Finding, VerificationResult, Exposure, BoundingBox } from './types';
import {
  Upload,
  AlertTriangle,
  ArrowRight,
  Loader2,
  FlaskConical,
  ShieldCheck,
  Lock,

  Scale,
  Zap,
  Globe,
  FileText,
  CreditCard,
  GraduationCap,
  Bus,
} from 'lucide-react';


export const App: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<StepKey>('UPLOAD');
  const [scan, setScan] = useState<Scan | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [exposures, setExposures] = useState<Exposure[]>([]);
  const [selectedExposureForModal, setSelectedExposureForModal] = useState<Exposure | null>(null);

  // Legal Modal & Policy State
  const [activeLegalModal, setActiveLegalModal] = useState<PolicyModalType>(null);
  const [uploadConsentAgreed, setUploadConsentAgreed] = useState(true);
  const [isBenchmarkOpen, setIsBenchmarkOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. File Upload Handler
  const handleFileUpload = async (file: File) => {
    if (!uploadConsentAgreed) {
      setErrorMsg('Please confirm processing consent before submitting an image.');
      return;
    }
    setIsLoading(true);
    setLoadingMsg('Ingesting image & computing multi-spectral color matrix...');
    setErrorMsg(null);
    try {
      const uploadRes = await scansApi.uploadImage(file);
      const scanData = await scansApi.getScan(uploadRes.scan_id);
      setScan(scanData);
      setCurrentStep('ANALYZE');
      await triggerAnalysis(uploadRes.scan_id);
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || 'Failed to upload image.');
      setCurrentStep('UPLOAD');
    } finally {
      setIsLoading(false);
    }
  };

  // 2. 1-Click Instant Demo Sample Document Loader
  const handleLoadSample = async (sampleType: string) => {
    setIsLoading(true);
    setLoadingMsg(`Synthesizing ground-truth sample (${sampleType.replace('_', ' ')}) document...`);
    setErrorMsg(null);
    try {
      const uploadRes = await scansApi.loadSampleDocument(sampleType);
      const scanData = await scansApi.getScan(uploadRes.scan_id);
      setScan(scanData);
      setCurrentStep('ANALYZE');
      await triggerAnalysis(uploadRes.scan_id);
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || 'Failed to generate sample document.');
      setCurrentStep('UPLOAD');
    } finally {
      setIsLoading(false);
    }
  };

  // 3. AI Analysis Trigger
  const triggerAnalysis = async (scanId: string) => {
    setIsLoading(true);
    setLoadingMsg('Running Windows Media OCR, Saturation Boundary Filters & Entity Risk Engines...');
    try {
      const resultFindings = await scansApi.analyzeImage(scanId);
      setFindings(resultFindings);
      const updatedScan = await scansApi.getScan(scanId);
      setScan(updatedScan);
      if (resultFindings.length > 0) {
        setSelectedFindingId(resultFindings[0].finding_id);
      }
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || 'AI Analysis encountered an issue.');
    } finally {
      setIsLoading(false);
    }
  };

  // Custom Finding Addition & Deletion Handlers
  const handleAddCustomFinding = (bbox: BoundingBox, category = 'custom_redaction') => {
    const newFinding: Finding = {
      finding_id: 'custom-' + Date.now(),
      scan_id: scan?.scan_id || '',
      category,
      confidence: 1.0,
      risk_level: 'HIGH',
      bbox,
      explanation: 'User manually annotated privacy protection region.',
      recommended_action: 'STRONG_MASK',
      selected_for_protection: true,
    };
    setFindings((prev) => [...prev, newFinding]);
    setSelectedFindingId(newFinding.finding_id);
  };

  const handleDeleteFinding = (findingId: string) => {
    setFindings((prev) => prev.filter((f) => f.finding_id !== findingId));
    if (selectedFindingId === findingId) {
      setSelectedFindingId(null);
    }
  };

  // 4. User Consent Choice
  const handleConsentChoice = async (
    decision: 'PROTECT_ALL' | 'PROTECT_SELECTED' | 'SHARE_ORIGINAL',
    selectedIds: string[]
  ) => {
    if (!scan) return;
    setIsLoading(true);
    setLoadingMsg('Recording explicit DPDP consent & running multi-pass defensive verification...');
    try {
      const customFindings = findings.filter((f) => f.finding_id.startsWith('custom-'));
      await scansApi.submitConsent(scan.scan_id, decision, selectedIds, customFindings);
      setCurrentStep('PROTECT');
      await runProtectionAndVerification(scan.scan_id, 'ADAPTIVE', 'HIGH');
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || 'Consent recording failed.');
    } finally {
      setIsLoading(false);
    }
  };

  // 5. Protection & Defensive Verification Loop
  const runProtectionAndVerification = async (scanId: string, method: string, strength: string) => {
    setIsLoading(true);
    setLoadingMsg('Applying solid charcoal masks & executing multi-scale adversarial OCR attacks...');
    try {
      const result = await scansApi.protectAndVerify(scanId, method, strength);
      setVerificationResult(result);
      const updatedScan = await scansApi.getScan(scanId);
      setScan(updatedScan);
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || 'Protection verification failed.');
    } finally {
      setIsLoading(false);
    }
  };

  // 6. Exposure Reconnaissance
  const handleStartExposureSearch = async () => {
    if (!scan) return;
    setCurrentStep('EXPOSURE');
    setIsLoading(true);
    setLoadingMsg('Querying supported public sources & cross-verifying perceptual hashes...');
    try {
      const results = await scansApi.discoverExposure(scan.scan_id);
      setExposures(results);
      const updatedScan = await scansApi.getScan(scan.scan_id);
      setScan(updatedScan);
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || 'Exposure discovery encountered an error.');
    } finally {
      setIsLoading(false);
    }
  };

  // 7. Generate PDF Report & Finalize
  const handleGenerateFinalReport = async () => {
    if (!scan) return;
    setIsLoading(true);
    setLoadingMsg('Compiling Digital Footprint & Privacy Audit Report PDF with SHA-256 seal...');
    try {
      await scansApi.generateReport(scan.scan_id);
      const updatedScan = await scansApi.getScan(scan.scan_id);
      setScan(updatedScan);
      setCurrentStep('COMPLETE');
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || 'Report generation failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setScan(null);
    setFindings([]);
    setSelectedFindingId(null);
    setVerificationResult(null);
    setExposures([]);
    setCurrentStep('UPLOAD');
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-[#1DB954] selection:text-black relative overflow-x-hidden">
      {/* Subtle Ambient Glow */}
      <div className="absolute top-20 left-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute top-80 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-[150px] pointer-events-none" />

      <Navbar
        currentStep={currentStep}
        onReset={scan ? handleReset : undefined}
        onOpenPolicy={(t) => setActiveLegalModal(t)}
        onOpenBenchmark={() => setIsBenchmarkOpen((prev) => !prev)}
        isBenchmarkOpen={isBenchmarkOpen}
      />

      {isBenchmarkOpen ? (
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 relative z-10">
          <BenchmarkLabView onClose={() => setIsBenchmarkOpen(false)} />
        </main>
      ) : (
        <>
          <ProgressStepper currentStep={currentStep} />

          <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 relative z-10">
            {/* Error Alert */}
            {errorMsg && (
              <div
                role="alert"
                className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl flex items-center justify-between text-xs shadow-sm"
              >
                <div className="flex items-center space-x-2.5">
                  <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" aria-hidden="true" />
                  <span className="font-medium">{errorMsg}</span>
                </div>
                <button
                  onClick={() => setErrorMsg(null)}
                  aria-label="Dismiss error message"
                  className="font-bold text-red-500 hover:text-red-700 px-2 py-1 rounded"
                >
                  ✕
                </button>
              </div>
            )}

            {/* HUD Loading Overlay */}
            {isLoading && (
              <div
                role="status"
                aria-live="polite"
                className="p-8 text-center my-12 max-w-md mx-auto shadow-xl rounded-2xl bg-white border border-slate-200 relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-[#1DB954]/5 animate-pulse" />
                <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 mx-auto flex items-center justify-center text-[#169c46] mb-4 shadow-sm relative">
                  <Loader2 className="w-8 h-8 animate-spin" aria-hidden="true" />
                  <div className="absolute inset-0 rounded-full ring-2 ring-[#1DB954]/40 animate-ping opacity-25" />
                </div>
                <p className="font-extrabold text-base text-slate-900 tracking-tight">{loadingMsg}</p>
                <p className="text-xs text-slate-500 mt-2 font-mono">
                  Executing SafeShare Closed-Loop Verification Engine...
                </p>
                <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-center space-x-2 text-[10px] font-mono text-[#169c46]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1DB954] animate-pulse" />
                  <span>NIST SP 800-88 &bull; DPDP ACT 2023 COMPLIANT</span>
                </div>
              </div>
            )}

            {!isLoading && (
              <>
                {/* STEP 1: MODERN HERO & INGESTION HUB */}
                {currentStep === 'UPLOAD' && (
                  <div className="space-y-10">
                    {/* Professional Header */}
                    <div className="text-center space-y-2 pt-2 max-w-2xl mx-auto">
                      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                        Image Privacy & Sensitive Data Anonymization
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                        Securely detect, mask, and redact sensitive personal information from your documents and photographs.
                      </p>
                    </div>

                    {/* 1-Click Interactive Instant Demo Strip */}
                    <div className="p-5 rounded-2xl bg-white border border-slate-200 max-w-3xl mx-auto space-y-3 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                          <Zap className="w-3.5 h-3.5 text-[#169c46]" />
                          <span>INSTANT 1-CLICK TEST SAMPLES (NO FILE NEEDED)</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          Synthetic &bull; Non-Production Data
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleLoadSample('aadhaar')}
                          className="p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-[#1DB954] text-left transition group shadow-sm"
                        >
                          <CreditCard className="w-4 h-4 text-[#169c46] mb-1.5 group-hover:scale-110 transition" />
                          <span className="font-bold text-xs text-slate-900 block">National ID</span>
                          <span className="text-[10px] text-slate-500 block font-mono">Aadhaar Card</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleLoadSample('bus_pass')}
                          className="p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-[#1DB954] text-left transition group shadow-sm"
                        >
                          <Bus className="w-4 h-4 text-[#169c46] mb-1.5 group-hover:scale-110 transition" />
                          <span className="font-bold text-xs text-slate-900 block">Bus Pass App</span>
                          <span className="text-[10px] text-slate-500 block font-mono">SATS & Signatures</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleLoadSample('pan_card')}
                          className="p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-[#1DB954] text-left transition group shadow-sm"
                        >
                          <FileText className="w-4 h-4 text-[#169c46] mb-1.5 group-hover:scale-110 transition" />
                          <span className="font-bold text-xs text-slate-900 block">Tax PAN Card</span>
                          <span className="text-[10px] text-slate-500 block font-mono">Alphanumeric PII</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleLoadSample('admission_form')}
                          className="p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-[#1DB954] text-left transition group shadow-sm"
                        >
                          <GraduationCap className="w-4 h-4 text-[#169c46] mb-1.5 group-hover:scale-110 transition" />
                          <span className="font-bold text-xs text-slate-900 block">Admission Form</span>
                          <span className="text-[10px] text-slate-500 block font-mono">Academic Record</span>
                        </button>
                      </div>
                    </div>

                    {/* Drag & Drop File Upload Zone */}
                    <div className="max-w-3xl mx-auto space-y-4">
                      <div className="p-8 sm:p-10 bg-white border-2 border-dashed border-slate-300 hover:border-[#1DB954] rounded-2xl transition duration-300 text-center group focus-within:ring-2 focus-within:ring-[#1DB954] relative overflow-hidden shadow-sm">
                        <input
                          type="file"
                          id="fileInput"
                          aria-label="Upload target image file"
                          accept="image/png,image/jpeg,image/webp,image/jpg"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleFileUpload(e.target.files[0]);
                            }
                          }}
                          className="sr-only"
                        />
                        <label
                          htmlFor="fileInput"
                          className="cursor-pointer block space-y-4 focus:outline-none"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              document.getElementById('fileInput')?.click();
                            }
                          }}
                        >
                          <div className="w-16 h-16 rounded-full bg-emerald-50 group-hover:bg-emerald-100 text-[#169c46] mx-auto flex items-center justify-center border border-emerald-200 transition group-hover:scale-105 duration-300 shadow-sm">
                            <Upload className="w-7 h-7" aria-hidden="true" />
                          </div>
                          <div>
                            <span className="font-bold text-base text-slate-900 block">
                              Click to upload or drag & drop confidential image
                            </span>
                            <span className="text-xs text-slate-500 mt-1 block">
                              PNG, JPEG, WebP (up to 20MB) &bull; Keyboard accessible (Enter / Space)
                            </span>
                          </div>
                        </label>
                      </div>

                      {/* DPDP Act Explicit Consent Notice */}
                      <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
                        <label className="flex items-start space-x-3 cursor-pointer text-xs">
                          <input
                            type="checkbox"
                            checked={uploadConsentAgreed}
                            onChange={(e) => setUploadConsentAgreed(e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 bg-white text-[#1DB954] accent-[#1DB954] focus:ring-[#1DB954] w-4 h-4 cursor-pointer"
                          />
                          <span className="text-slate-600 leading-normal">
                            <strong className="text-slate-900">Explicit Processing Authorization:</strong> I consent to SafeShare processing this file solely for privacy inspection, redaction testing, and exposure lookup under the{' '}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                setActiveLegalModal('privacy');
                              }}
                              className="text-[#169c46] hover:text-emerald-700 underline font-semibold focus:outline-none"
                            >
                              Privacy Policy (DPDP Act 2023)
                            </button>{' '}
                            and{' '}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                setActiveLegalModal('terms');
                              }}
                              className="text-[#169c46] hover:text-emerald-700 underline font-semibold focus:outline-none"
                            >
                              Terms of Service
                            </button>. All uploaded media is cryptographically purged within 24 hours.
                          </span>
                        </label>
                      </div>
                    </div>

                    {/* Academic Benchmark Lab Callout Banner */}
                    <div className="max-w-3xl mx-auto p-5 rounded-2xl bg-white border border-slate-200 hover:border-[#1DB954]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm transition">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="text-[10px] bg-emerald-50 text-[#169c46] border border-emerald-200 px-2 py-0.5 rounded-full font-mono font-bold">
                            ACADEMIC RESEARCH LAB
                          </span>
                          <span className="text-xs text-slate-900 font-semibold">SafeShare vs Single-Pass Baseline</span>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          Inspect our 8-metric comparative evaluation, 2025/2026 literature survey matrix, and synthetic dataset synthesis engine.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsBenchmarkOpen(true)}
                        className="self-start sm:self-center bg-[#1DB954] hover:bg-[#1ED760] text-black text-xs px-5 py-2.5 rounded-full font-bold transition flex items-center space-x-2 shadow-sm hover:scale-105 flex-shrink-0"
                      >
                        <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Explore Benchmark Lab</span>
                      </button>
                    </div>

                    {/* Key Architectural Pillars */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 max-w-5xl mx-auto pt-4">
                      <div className="p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition space-y-1.5 shadow-sm">
                        <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 text-[#169c46] flex items-center justify-center mb-2">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        <h4 className="font-bold text-xs text-slate-900">Multi-Modal Ingestion</h4>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Combines Windows Media OCR with HSV saturation passport photo contours and QR scanners.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition space-y-1.5 shadow-sm">
                        <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 text-[#169c46] flex items-center justify-center mb-2">
                          <Lock className="w-4 h-4" />
                        </div>
                        <h4 className="font-bold text-xs text-slate-900">Defensive Re-Analysis</h4>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Closed-loop multi-scale OCR attack simulation eliminates boundary edge residual leaks.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition space-y-1.5 shadow-sm">
                        <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 text-[#169c46] flex items-center justify-center mb-2">
                          <Globe className="w-4 h-4" />
                        </div>
                        <h4 className="font-bold text-xs text-slate-900">Digital Exposure Recon</h4>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Searches public sources and cross-verifies visual embeddings with cryptographic hash seals.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition space-y-1.5 shadow-sm">
                        <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 text-[#169c46] flex items-center justify-center mb-2">
                          <Scale className="w-4 h-4" />
                        </div>
                        <h4 className="font-bold text-xs text-slate-900">DPDP 2023 Takedowns</h4>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Pre-compiled Section 12 erasure notices for swift remediation against unauthorized data fiduciaries.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: ANALYZE */}
                {currentStep === 'ANALYZE' && scan && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                      <div>
                        <h2 className="text-xl font-bold text-slate-900 tracking-tight">AI Privacy Risk Scan Results</h2>
                        <p className="text-xs text-slate-600 mt-0.5">
                          File: <strong className="text-slate-900">{scan.original_filename}</strong> &bull; Risk Score:{' '}
                          <strong className="text-red-600">{scan.risk_score || 'CRITICAL'}</strong>
                        </p>
                      </div>
                      <button
                        onClick={() => setCurrentStep('CONSENT')}
                        className="bg-[#1DB954] hover:bg-[#1ED760] text-black font-bold text-xs py-2.5 px-5 rounded-full shadow-lg shadow-[#1DB954]/25 hover:scale-105 flex items-center space-x-2 transition"
                      >
                        <span>Proceed to Consent Directive</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-7 flex justify-center">
                        <ImageCanvas
                          imageUrl={scan.original_image_url || ''}
                          findings={findings}
                          selectedFindingId={selectedFindingId}
                          onSelectFinding={setSelectedFindingId}
                          onDeleteFinding={handleDeleteFinding}
                          onAddFinding={handleAddCustomFinding}
                          showBoxes={true}
                        />
                      </div>
                      <div className="lg:col-span-5">
                        <div className="mb-2.5 font-mono text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                          <span>Detected Findings ({findings.length})</span>
                          <span className="text-[10px] text-[#169c46] font-semibold">Click to locate on canvas</span>
                        </div>
                        <FindingsPanel
                          findings={findings}
                          selectedFindingId={selectedFindingId}
                          onSelectFinding={setSelectedFindingId}
                          onDeleteFinding={handleDeleteFinding}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3: CONSENT */}
                {currentStep === 'CONSENT' && (
                  <div className="space-y-6">
                    <ConsentView findings={findings} onConsentChoice={handleConsentChoice} />
                  </div>
                )}

                {/* STEP 4: DEFENSE & VERIFICATION */}
                {currentStep === 'PROTECT' && scan && (
                  <div className="space-y-6">
                    <ProtectionWorkspace
                      originalImageUrl={scan.original_image_url || ''}
                      protectedImageUrl={scan.protected_image_url || verificationResult?.protected_image_url}
                      findings={findings}
                      verificationResult={verificationResult}
                      isVerifying={isLoading}
                      onReverify={(m, s) => runProtectionAndVerification(scan.scan_id, m, s)}
                      onProceedToExposure={handleStartExposureSearch}
                    />
                  </div>
                )}

                {/* STEP 5: EXPOSURE RECON */}
                {currentStep === 'EXPOSURE' && (
                  <div className="space-y-6">
                    <ExposureResultsView
                      exposures={exposures}
                      onOpenRemovalModal={setSelectedExposureForModal}
                      onProceedToReport={handleGenerateFinalReport}
                    />
                  </div>
                )}

                {/* STEP 6: VERIFIED REPORT ARTIFACTS */}
                {currentStep === 'COMPLETE' && scan && (
                  <div className="space-y-6">
                    <FinalResultsView scan={scan} onNewScan={handleReset} />
                  </div>
                )}
              </>
            )}

            {/* Removal Request Modal */}
            {selectedExposureForModal && (
              <RemovalRequestModal
                exposure={selectedExposureForModal}
                onClose={() => setSelectedExposureForModal(null)}
                onSubmitted={async () => {
                  if (scan) {
                    try {
                      const refreshed = await scansApi.getExposures(scan.scan_id);
                      setExposures(refreshed);
                    } catch (e) {
                      console.error('Failed to refresh exposures', e);
                    }
                  }
                }}
              />
            )}

            {/* Legal Policies Modal */}
            <LegalModal
              modalType={activeLegalModal}
              onClose={() => setActiveLegalModal(null)}
            />
          </main>
        </>
      )}

      {/* Cookie & Telemetry Banner */}
      <CookieBanner onOpenPolicy={(t) => setActiveLegalModal(t)} />

      {/* Institutional Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-4 sm:px-6 lg:px-8 text-xs text-slate-600 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center md:text-left">
            <p className="font-semibold text-slate-900">
              SafeShare: Verification-Driven Image Privacy Risk, Protection, and Exposure Management System
            </p>
            <p className="text-[11px] text-slate-500">
              Department of Artificial Intelligence and Machine Learning &bull; BMS Institute of Technology and Management &bull; Bengaluru, India
            </p>
          </div>
          <div className="flex items-center space-x-4 text-[11px] text-slate-500">
            <span>DPDP Act 2023 Compliant</span>
            <span>&bull;</span>
            <span>NIST SP 800-88</span>
            <span>&bull;</span>
            <span>24h Auto-Purge</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;

