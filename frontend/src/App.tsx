import React, { useState, useRef, useEffect } from 'react';
import {
  StepKey,
  DetectedField,
  FieldVerifyResult,
  VerifyAttemptLog,
  MaskMethod,
  OnlineMatch,
  BoundingBox,
} from './types';
import { safeshareApi } from './services/api';
import { renderMaskedCanvas } from './utils/canvasMasker';
import { runClosedLoopBrowserVerification } from './utils/ocrVerifier';
import { downloadAuditReportPdf } from './utils/pdfAuditReport';
import {
  inspectImageMetadata,
  stripImageMetadata,
  ExifMetadataReport,
} from './utils/exifInspector';
import { Navbar } from './components/Navbar';
import { MaskCanvas } from './components/MaskCanvas';
import { OnlineCheckView } from './components/OnlineCheckView';
import { HistoryView } from './components/HistoryView';
import { SettingsModal } from './components/SettingsModal';
import { TakedownModal } from './components/TakedownModal';
import { JitterGeometryBackdrop } from './components/JitterGeometryBackdrop';
import { MetadataPrivacyBadge } from './components/MetadataPrivacyBadge';
import { AuthGate } from './components/AuthGate';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  DOCUMENT_THEMES,
  QuickMaskPreset,
  getDocumentTheme,
} from './utils/docThemes';
import {
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Trash2,
  ShieldCheck,
  Search,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const SERVERLESS_SAFE_BYTES = 3.5 * 1024 * 1024; // Stay under Vercel 4.5 MB body limit
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);

async function prepareServerUpload(
  file: File,
  objectUrl: string
): Promise<{ uploadFile: File; scaleX: number; scaleY: number }> {
  if (file.size <= SERVERLESS_SAFE_BYTES) {
    return { uploadFile: file, scaleX: 1, scaleY: 1 };
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to load image for upload.'));
    el.src = objectUrl;
  });

  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;
  const maxDim = Math.max(origW, origH);
  const scale = maxDim > 1800 ? 1800 / maxDim : 1;
  const targetW = Math.max(1, Math.round(origW * scale));
  const targetH = Math.max(1, Math.round(origH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { uploadFile: file, scaleX: 1, scaleY: 1 };
  }
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.88)
  );
  if (!blob || blob.size >= file.size) {
    return { uploadFile: file, scaleX: 1, scaleY: 1 };
  }

  const scaledFile = new File([blob], file.name, { type: 'image/jpeg' });
  return {
    uploadFile: scaledFile,
    scaleX: origW / targetW,
    scaleY: origH / targetH,
  };
}

const AppContent: React.FC = () => {
  const { user, logout } = useAuth();
  const [activePage, setActivePage] = useState<'protect' | 'history'>('protect');
  const [showSettings, setShowSettings] = useState(false);

  // Core flow state (original image remains strictly in browser memory)
  const [step, setStep] = useState<StepKey>('UPLOAD');

  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string>('');
  const [imageHash, setImageHash] = useState<string>('');
  const [documentType, setDocumentType] = useState<string>('');
  const [providerUsed, setProviderUsed] = useState<string>('');

  const [fields, setFields] = useState<DetectedField[]>([]);
  const fieldsRef = useRef<DetectedField[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [globalMethod, setGlobalMethod] = useState<MaskMethod>('black');

  const [maskedDataUrl, setMaskedDataUrl] = useState<string | null>(null);
  const [verifyResults, setVerifyResults] = useState<FieldVerifyResult[]>([]);
  const [verifyAttempts, setVerifyAttempts] = useState<VerifyAttemptLog[]>([]);
  const [verifyProgress, setVerifyProgress] = useState<string>('');
  const [historySaved, setHistorySaved] = useState<boolean>(false);
  const [exifReport, setExifReport] = useState<ExifMetadataReport | null>(null);
  const [metadataStripped, setMetadataStripped] = useState<boolean>(false);
  const exifCheckIdRef = useRef<number>(0);

  const [onlineMatches, setOnlineMatches] = useState<OnlineMatch[] | null>(null);
  const [onlineCached, setOnlineCached] = useState<boolean>(false);
  const [onlineLoading, setOnlineLoading] = useState<boolean>(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [takedownTarget, setTakedownTarget] = useState<{
    match: OnlineMatch;
    documentType: string;
  } | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [hoverTilt, setHoverTilt] = useState<{ x: number; y: number; px: number; py: number } | null>(null);
  const [tapRipple, setTapRipple] = useState<{ x: number; y: number; key: number } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
    };
  }, [originalUrl]);

  const updateFields = (updater: (prev: DetectedField[]) => DetectedField[]) => {
    const next = updater(fieldsRef.current);
    fieldsRef.current = next;
    setFields(next);
    return next;
  };

  const resetAll = () => {
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    setOriginalFile(null);
    setOriginalUrl('');
    setImageHash('');
    setDocumentType('');
    setProviderUsed('');
    fieldsRef.current = [];
    setFields([]);
    setSelectedFieldId(null);
    setGlobalMethod('black');
    setMaskedDataUrl(null);
    setVerifyResults([]);
    setVerifyAttempts([]);
    setVerifyProgress('');
    setHistorySaved(false);
    exifCheckIdRef.current += 1;
    setExifReport(null);
    setMetadataStripped(false);
    setOnlineMatches(null);
    setOnlineCached(false);
    setOnlineLoading(false);
    setOnlineError(null);
    setErrorMsg(null);
    setStep('UPLOAD');
  };

  const handleUploadFile = async (file: File) => {
    setErrorMsg(null);

    if (!ACCEPTED_TYPES.has(file.type.toLowerCase())) {
      setErrorMsg('Please upload a JPG or PNG image.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrorMsg('File exceeds the 10 MB maximum size limit.');
      return;
    }

    if (originalUrl) URL.revokeObjectURL(originalUrl);
    const localUrl = URL.createObjectURL(file);

    setOriginalFile(file);
    setOriginalUrl(localUrl);
    setMaskedDataUrl(null);
    setVerifyResults([]);
    setHistorySaved(false);
    setExifReport(null);
    setMetadataStripped(false);
    setOnlineMatches(null);

    const checkId = ++exifCheckIdRef.current;
    void inspectImageMetadata(file)
      .then((report) => {
        if (exifCheckIdRef.current === checkId) {
          setExifReport(report);
        }
      })
      .catch(() => {
        if (exifCheckIdRef.current === checkId) {
          setExifReport(null);
        }
      });

    setStep('DETECT');
    setIsBusy(true);

    try {
      const { uploadFile, scaleX, scaleY } = await prepareServerUpload(file, localUrl);
      setOriginalFile(uploadFile);

      const res = await safeshareApi.detectDocument(uploadFile);
      setImageHash(res.image_hash);
      setDocumentType(res.document_type);
      setProviderUsed(res.provider_used);
      setOnlineMatches(res.cached_online_matches || null);
      setOnlineCached(Boolean(res.cached_online_matches));
      setOnlineError(null);

      const initializedFields: DetectedField[] = res.fields.map((f) => {
        const scaledBox: BoundingBox =
          scaleX === 1 && scaleY === 1
            ? { ...f.bbox }
            : {
                x: Math.round(f.bbox.x * scaleX),
                y: Math.round(f.bbox.y * scaleY),
                width: Math.round(f.bbox.width * scaleX),
                height: Math.round(f.bbox.height * scaleY),
              };
        return {
          ...f,
          bbox: scaledBox,
          anchor_bbox: { ...scaledBox },
          masked: true,
          mask_method: 'black',
        };
      });

      fieldsRef.current = initializedFields;
      setFields(initializedFields);
      setSelectedFieldId(initializedFields[0]?.id || null);
      setStep('MASK');
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      const status = err.response?.status;
      const fallbackMsg =
        status === 413
          ? 'Image exceeds serverless upload size limit (4.5 MB). Please try a smaller image.'
          : status
          ? `Document analysis failed (HTTP ${status}). Check Settings or retry.`
          : err.message || 'Document analysis failed. Check Settings or server logs.';
      setErrorMsg(detail || fallbackMsg);
      setStep('UPLOAD');
    } finally {
      setIsBusy(false);
    }
  };

  // Re-generate live preview whenever mask configuration changes in Mask step
  useEffect(() => {
    if (step !== 'MASK' || !originalUrl) return;
    let cancelled = false;
    renderMaskedCanvas(originalUrl, fields)
      .then(({ dataUrl }) => {
        if (!cancelled) setMaskedDataUrl(dataUrl);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [step, originalUrl, fields]);

  const handleToggleMask = (id: string) => {
    updateFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, masked: !f.masked } : f))
    );
  };

  const handleFieldMethodChange = (id: string, method: MaskMethod) => {
    updateFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, mask_method: method, masked: true } : f))
    );
  };

  const handleGlobalMethodChange = (method: MaskMethod) => {
    setGlobalMethod(method);
    updateFields((prev) => prev.map((f) => ({ ...f, mask_method: method })));
  };

  const applyQuickMaskPreset = (preset: QuickMaskPreset) => {
    if (preset.categories === 'ALL') {
      updateFields((prev) => prev.map((f) => ({ ...f, masked: true })));
      return;
    }
    const targets = new Set(preset.categories);
    updateFields((prev) =>
      prev.map((f) => ({
        ...f,
        masked: targets.has(f.category),
      }))
    );
  };

  const handleUpdateBox = (id: string, bbox: BoundingBox) => {
    updateFields((prev) => prev.map((f) => (f.id === id ? { ...f, bbox } : f)));
  };

  const handleRemoveBox = (id: string) => {
    updateFields((prev) => prev.filter((f) => f.id !== id));
    if (selectedFieldId === id) setSelectedFieldId(null);
  };

  const handleAddManualBox = (bbox: BoundingBox) => {
    const newId = `manual-${Date.now()}`;
    const manualField: DetectedField = {
      id: newId,
      category: 'Manual region',
      printed_label: 'User selected region',
      format_status: 'Detected',
      validation_note: 'Manually added by user.',
      redacted_preview: '[Manual box]',
      confidence: 1.0,
      bbox,
      masked: true,
      mask_method: globalMethod,
      is_manual: true,
    };
    updateFields((prev) => [...prev, manualField]);
    setSelectedFieldId(newId);
  };

  const runMaskAndVerify = async (maskAllOverride?: boolean) => {
    const latestFields = fieldsRef.current;
    const targetFields = maskAllOverride
      ? latestFields.map((f) => ({ ...f, masked: true }))
      : latestFields;

    if (maskAllOverride) {
      fieldsRef.current = targetFields;
      setFields(targetFields);
    }

    setErrorMsg(null);
    setStep('VERIFY');
    setIsBusy(true);
    setVerifyAttempts([]);
    setVerifyProgress('Running browser OCR attack verification loop...');

    try {
      const loopResult = await runClosedLoopBrowserVerification(
        originalUrl,
        targetFields,
        (message) => setVerifyProgress(message),
        4
      );

      fieldsRef.current = loopResult.finalFields;
      setFields(loopResult.finalFields);
      setMaskedDataUrl(loopResult.finalDataUrl);
      setVerifyResults(loopResult.results);
      setVerifyAttempts(loopResult.attempts);

      // Save non-PII summary to History DB once closed-loop verification completes
      const maskedResults = loopResult.results.filter((r) => r.masked);
      const passedCount = maskedResults.filter((r) => r.status === 'PASS').length;
      const overallStatus =
        maskedResults.length > 0 && passedCount === maskedResults.length
          ? 'PASS'
          : 'NEEDS_REVIEW';

      const resultMap = new Map(loopResult.results.map((r) => [r.field_id, r]));

      try {
        await safeshareApi.saveHistory({
          image_hash: imageHash,
          filename: originalFile?.name || 'document',
          document_type: documentType,
          provider_used: providerUsed || 'vision',
          fields: loopResult.finalFields.map((f) => ({
            id: f.id,
            category: f.category,
            printed_label: f.printed_label,
            format_status: f.format_status,
            masked: f.masked,
            mask_method: f.mask_method,
            verify_status: resultMap.get(f.id)?.status || 'UNMASKED',
          })),
          verify_status: overallStatus,
          verify_passed: passedCount,
          verify_total: maskedResults.length,
        });
        setHistorySaved(true);
      } catch {
        // Do not block download if history write fails
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Verification failed.');
    } finally {
      setIsBusy(false);
      setVerifyProgress('');
    }
  };

  const handleDownloadProtectedPng = async () => {
    if (!maskedDataUrl) return;
    const baseName = (originalFile?.name || 'document').replace(/\.[^/.]+$/, '');
    try {
      const strippedBlob = await stripImageMetadata(maskedDataUrl);
      const blobUrl = URL.createObjectURL(strippedBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `SafeShare_Protected_${baseName}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      setMetadataStripped(true);
    } catch {
      const link = document.createElement('a');
      link.href = maskedDataUrl;
      link.download = `SafeShare_Protected_${baseName}.png`;
      link.click();
      setMetadataStripped(true);
    }
  };

  const handleDownloadAuditPdf = () => {
    downloadAuditReportPdf({
      documentType,
      imageHash,
      fields,
      verifyResults,
    });
  };

  const runOnlineCheck = async (forceRefresh = false) => {
    if (onlineLoading || (!imageHash && !originalFile)) return;
    setOnlineLoading(true);
    setOnlineError(null);
    try {
      const res = await safeshareApi.checkOnline({
        imageHash,
        documentType,
        forceRefresh,
        file: originalFile,
      });
      setOnlineMatches(res.matches || []);
      setOnlineCached(res.cached);
    } catch (err: any) {
      setOnlineError(err.response?.data?.detail || 'Online check failed.');
    } finally {
      setOnlineLoading(false);
    }
  };

  const openOnlineCheck = () => {
    setStep('ONLINE_CHECK');
    if (onlineMatches === null && !onlineLoading) {
      runOnlineCheck(false);
    }
  };

  const maskedResults = verifyResults.filter((r) => r.masked);
  const passedCount = maskedResults.filter((r) => r.status === 'PASS').length;
  const failedCount = maskedResults.filter((r) => r.status === 'FAIL').length;

  const activeTheme = documentType
    ? getDocumentTheme(documentType)
    : DOCUMENT_THEMES.default;

  const handleSignOut = () => {
    resetAll();
    setActivePage('protect');
    setShowSettings(false);
    setTakedownTarget(null);
    logout();
  };

  return (
    <div
      style={activeTheme.cssVars as React.CSSProperties}
      className="relative min-h-screen flex flex-col bg-beige-100 text-navy-900 transition-colors duration-500"
    >
      <JitterGeometryBackdrop />

      {!user ? (
        <AuthGate />
      ) : (
        <>
          <Navbar
            activePage={activePage}
            onNavigate={setActivePage}
            onOpenSettings={() => setShowSettings(true)}
            onNewScan={resetAll}
            showNewScan={step !== 'UPLOAD'}
            onSignOut={handleSignOut}
          />

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {activePage === 'history' ? (
          <HistoryView
            onDraftTakedown={(match, docType) =>
              setTakedownTarget({ match, documentType: docType })
            }
          />
        ) : (
          <div key={step} className="animate-step-enter">
            {errorMsg && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center space-x-2.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
                {errorMsg.toLowerCase().includes('settings') && (
                  <button
                    type="button"
                    onClick={() => setShowSettings(true)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-navy-900 text-white hover:bg-navy-800 transition"
                  >
                    Open Settings
                  </button>
                )}
              </div>
            )}

            {/* STEP 1: UPLOAD */}
            {step === 'UPLOAD' && (
              <div className="max-w-xl mx-auto mt-6">
                <div className="bg-beige-50 rounded-xl border border-beige-300 shadow-sm p-8 space-y-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-beige-600 mb-1">
                      Upload your document
                    </p>
                    <h1 className="text-xl font-semibold text-navy-900">
                      Upload document
                    </h1>
                    <p className="text-sm text-beige-700 mt-1">
                      Select an Indian identity or financial document to detect and mask sensitive fields before sharing. Original images are never stored.
                    </p>
                  </div>

                  <div
                    data-micron="bounce"
                    data-micron-duration="0.45"
                    data-micron-bind="true"
                    data-micron-id="upload-icon-badge"
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleUploadFile(file);
                    }}
                    onPointerMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const relX = e.clientX - rect.left;
                      const relY = e.clientY - rect.top;
                      setHoverTilt({
                        x: (relX / rect.width - 0.5) * 2,
                        y: (relY / rect.height - 0.5) * 2,
                        px: relX,
                        py: relY,
                      });
                    }}
                    onPointerLeave={() => {
                      setIsPressed(false);
                      setHoverTilt(null);
                    }}
                    onPointerDown={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setIsPressed(true);
                      setTapRipple({
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                        key: Date.now(),
                      });
                    }}
                    onPointerUp={() => setIsPressed(false)}
                    onClick={() => fileInputRef.current?.click()}
                    className={`group relative overflow-hidden border-2 border-dashed rounded-xl p-10 text-center cursor-pointer select-none transition-all duration-300 ease-out ${
                      isPressed
                        ? 'scale-[0.98] border-navy-900 bg-beige-200 shadow-inner'
                        : isDragging
                        ? 'scale-[1.01] border-navy-900 bg-beige-200 shadow-md'
                        : 'border-beige-400 bg-beige-100 hover:border-navy-700 hover:bg-beige-200/70 hover:shadow-sm'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadFile(file);
                      }}
                    />

                    {/* Subtle pointer/touch spotlight */}
                    {hoverTilt && (
                      <div
                        style={{
                          left: `${hoverTilt.px}px`,
                          top: `${hoverTilt.py}px`,
                          transform: 'translate(-50%, -50%)',
                        }}
                        className="pointer-events-none absolute w-52 h-52 rounded-full bg-navy-900/[0.04] blur-xl transition-opacity duration-300"
                      />
                    )}

                    {/* Touch / click expanding ripple */}
                    {tapRipple && (
                      <span
                        key={tapRipple.key}
                        style={{
                          left: `${tapRipple.x}px`,
                          top: `${tapRipple.y}px`,
                        }}
                        className="pointer-events-none absolute w-24 h-24 rounded-full bg-navy-900/20 animate-touch-ripple"
                      />
                    )}

                    {/* Viewfinder corner brackets that expand on hover/drag & snap on press */}
                    <span
                      className={`pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t-2 border-l-2 rounded-tl transition-all duration-300 ${
                        isPressed
                          ? 'translate-x-1 translate-y-1 border-navy-900'
                          : isDragging
                          ? '-translate-x-0.5 -translate-y-0.5 border-navy-900'
                          : 'border-beige-500/60 group-hover:border-navy-800 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5'
                      }`}
                    />
                    <span
                      className={`pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t-2 border-r-2 rounded-tr transition-all duration-300 ${
                        isPressed
                          ? '-translate-x-1 translate-y-1 border-navy-900'
                          : isDragging
                          ? 'translate-x-0.5 -translate-y-0.5 border-navy-900'
                          : 'border-beige-500/60 group-hover:border-navy-800 group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                      }`}
                    />
                    <span
                      className={`pointer-events-none absolute bottom-3 left-3 w-3.5 h-3.5 border-b-2 border-l-2 rounded-bl transition-all duration-300 ${
                        isPressed
                          ? 'translate-x-1 -translate-y-1 border-navy-900'
                          : isDragging
                          ? '-translate-x-0.5 translate-y-0.5 border-navy-900'
                          : 'border-beige-500/60 group-hover:border-navy-800 group-hover:-translate-x-0.5 group-hover:translate-y-0.5'
                      }`}
                    />
                    <span
                      className={`pointer-events-none absolute bottom-3 right-3 w-3.5 h-3.5 border-b-2 border-r-2 rounded-br transition-all duration-300 ${
                        isPressed
                          ? '-translate-x-1 -translate-y-1 border-navy-900'
                          : isDragging
                          ? 'translate-x-0.5 translate-y-0.5 border-navy-900'
                          : 'border-beige-500/60 group-hover:border-navy-800 group-hover:translate-x-0.5 group-hover:translate-y-0.5'
                      }`}
                    />

                    {/* Active scanline sweep when dragging a file over */}
                    {isDragging && (
                      <div className="pointer-events-none absolute left-4 right-4 h-0.5 bg-navy-900/40 animate-scanline" />
                    )}

                    <div
                      id="upload-icon-badge"
                      style={{
                        transform: hoverTilt
                          ? `translate3d(${(hoverTilt.x * 5).toFixed(1)}px, ${(hoverTilt.y * 5).toFixed(1)}px, 0) scale(${isPressed ? 0.92 : isDragging ? 1.1 : 1.04})`
                          : isPressed
                          ? 'scale(0.92)'
                          : isDragging
                          ? 'scale(1.1)'
                          : undefined,
                      }}
                      className="relative z-10 w-12 h-12 rounded-xl bg-beige-50 border border-beige-300 text-navy-900 mx-auto flex items-center justify-center mb-4 shadow-sm transition-transform duration-200 ease-out animate-float-gentle"
                    >
                      <Upload className="w-5 h-5 transition-transform duration-200 group-hover:-translate-y-0.5" />
                    </div>
                    <p className="relative z-10 text-sm font-medium text-navy-900">
                      Drop document image here, or click to browse
                    </p>
                    <p className="relative z-10 text-xs text-beige-600 mt-1.5">
                      JPG or PNG, up to 10 MB
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: DETECTING */}
            {step === 'DETECT' && (
              <div className="max-w-lg mx-auto mt-6 space-y-4">
                <div className="bg-beige-50 rounded-xl border border-beige-300 shadow-sm p-8 text-center space-y-4">
                  <div className="flex items-center justify-center space-x-2">
                    <Loader2
                      style={{ color: 'var(--doc-primary)' }}
                      className="w-5 h-5 animate-spin"
                    />
                    <p className="text-xs font-semibold uppercase tracking-wider text-beige-600">
                      Detecting
                    </p>
                  </div>
                  <h2 className="text-base font-semibold text-navy-900">
                    Classifying document and detecting fields
                  </h2>
                  <p className="text-sm text-beige-700">
                    Validating Indian ID formats and citing printed field labels.
                  </p>

                  {originalUrl && (
                    <div className="relative inline-block overflow-hidden rounded-lg border border-beige-300 bg-white mt-2">
                      <img
                        src={originalUrl}
                        alt="Scanning document"
                        className="max-h-64 w-auto object-contain block opacity-90"
                      />
                      <div
                        style={{ backgroundColor: 'var(--doc-accent)' }}
                        className="animate-scanline absolute left-0 right-0 h-0.5 shadow-sm pointer-events-none"
                      />
                    </div>
                  )}
                </div>

                <MetadataPrivacyBadge
                  report={exifReport}
                  strippedOnExport={metadataStripped}
                />
              </div>
            )}

            {/* STEP 3: DETECTED + MASK */}
            {step === 'MASK' && (
              <div className="space-y-5">
                {/* Document Type Banner */}
                <div
                  style={{ borderColor: 'var(--doc-border)' }}
                  className="bg-beige-50 rounded-xl border shadow-sm px-6 py-4 flex flex-wrap items-center justify-between gap-4 transition-colors duration-500"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-beige-600">
                        Mask sensitive fields
                      </p>
                      <span
                        style={{
                          backgroundColor: activeTheme.cssVars['--doc-chip-bg'],
                          color: activeTheme.cssVars['--doc-chip-text'],
                        }}
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                      >
                        {activeTheme.badgeText}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2.5">
                      <h2 className="text-lg font-semibold text-navy-900">
                        Detected: {documentType}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-beige-200 text-beige-800 border border-beige-300">
                        {fields.length} fields found
                      </span>
                    </div>
                    <p className="text-xs text-beige-600">
                      Review boxes, adjust or draw missing regions on the image, then mask and verify.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      data-micron="pop"
                      data-micron-duration="0.35"
                      onClick={() => runMaskAndVerify(false)}
                      className="px-4 py-2 rounded-lg text-sm font-medium border border-beige-300 bg-beige-100 text-navy-900 hover:bg-beige-200 transition"
                    >
                      Mask selected ({fields.filter((f) => f.masked).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => runMaskAndVerify(true)}
                      style={{ backgroundColor: 'var(--doc-primary)' }}
                      className="jitter-btn px-5 py-2 text-sm font-medium text-beige-50 flex items-center space-x-1.5 transition"
                    >
                      <span>Mask all</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Official Regulatory Guidance Banner */}
                <div
                  style={{
                    backgroundColor: activeTheme.cssVars['--doc-soft'],
                    borderColor: activeTheme.cssVars['--doc-border'],
                  }}
                  className="rounded-xl border px-5 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors duration-500"
                >
                  <div className="text-xs space-y-0.5">
                    <p className="font-semibold text-navy-900">{activeTheme.guidanceTitle}</p>
                    <p className="text-beige-800">{activeTheme.guidanceText}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-beige-700 mr-1">
                      Quick presets:
                    </span>
                    {activeTheme.presets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyQuickMaskPreset(preset)}
                        style={{
                          borderColor: activeTheme.cssVars['--doc-border'],
                          color: 'var(--doc-primary)',
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium border bg-white hover:bg-beige-100 transition"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Interactive Canvas */}
                  <div className="lg:col-span-7">
                    <MaskCanvas
                      imageUrl={originalUrl}
                      maskedPreviewUrl={maskedDataUrl}
                      fields={fields}
                      selectedFieldId={selectedFieldId}
                      onSelectField={setSelectedFieldId}
                      onUpdateBox={handleUpdateBox}
                      onRemoveBox={handleRemoveBox}
                      onAddManualBox={handleAddManualBox}
                      editable={true}
                    />
                  </div>

                  {/* Right: Field Checklist & Mask Options */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* Mask Style Control Card */}
                    <div className="bg-beige-50 rounded-xl border border-beige-300 shadow-sm p-4 space-y-2.5">
                      <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wide">
                        Masking method (all fields)
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'black', label: 'Solid black box' },
                            { id: 'blur', label: 'Blur' },
                            { id: 'pixelate', label: 'Pixelate' },
                          ] as { id: MaskMethod; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleGlobalMethodChange(opt.id)}
                            className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition ${
                              globalMethod === opt.id
                                ? 'bg-navy-900 text-beige-50 border-navy-900'
                                : 'bg-beige-100 text-beige-800 border-beige-300 hover:bg-beige-200'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-beige-700">
                        Solid black box is the safest — blur and pixelate can sometimes leave partial shapes.
                      </p>
                    </div>

                    {/* Field List */}
                    <div className="bg-beige-50 rounded-xl border border-beige-300 shadow-sm divide-y divide-beige-200 max-h-[500px] overflow-y-auto">
                      {fields.length === 0 ? (
                        <div className="p-6 text-center text-sm text-beige-600">
                          No fields detected. Use &ldquo;Draw manual box&rdquo; on the image to select areas to mask.
                        </div>
                      ) : (
                        fields.map((field) => {
                          const isSelected = field.id === selectedFieldId;
                          return (
                            <div
                              key={field.id}
                              onClick={() => setSelectedFieldId(field.id)}
                              className={`p-4 cursor-pointer transition space-y-2 ${
                                isSelected ? 'bg-beige-200/60' : 'hover:bg-beige-100/70'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <label
                                  className="flex items-start space-x-2.5 cursor-pointer"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <input
                                    type="checkbox"
                                    checked={field.masked}
                                    onChange={() => handleToggleMask(field.id)}
                                    className="mt-0.5 rounded border-beige-400 text-navy-900 focus:ring-navy-900"
                                  />
                                  <div>
                                    <span className="text-sm font-medium text-navy-900 block">
                                      {field.category}
                                    </span>
                                    <span className="text-xs text-beige-600 block">
                                      Printed label: {field.printed_label}
                                    </span>
                                  </div>
                                </label>

                                <div className="flex items-center space-x-1.5 flex-shrink-0">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                                      field.format_status === 'Format verified'
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                        : field.format_status === 'Needs review'
                                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                                        : 'bg-beige-200 text-beige-800 border-beige-300'
                                    }`}
                                  >
                                    {field.format_status}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemoveBox(field.id);
                                    }}
                                    className="p-1 text-beige-500 hover:text-red-600 rounded"
                                    title="Remove field"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pl-6 pt-1 text-xs">
                                <span className="text-beige-600 font-mono">
                                  {field.redacted_preview}
                                </span>
                                <select
                                  value={field.mask_method}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) =>
                                    handleFieldMethodChange(field.id, e.target.value as MaskMethod)
                                  }
                                  className="border border-beige-300 rounded px-2 py-1 text-xs bg-white text-navy-900"
                                >
                                  <option value="black">Solid black box</option>
                                  <option value="blur">Blur</option>
                                  <option value="pixelate">Pixelate</option>
                                </select>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: VERIFY (IN-BROWSER OCR ATTACK TEST) */}
            {step === 'VERIFY' && (
              <div className="space-y-6">
                {isBusy ? (
                  <div className="max-w-lg mx-auto mt-6 bg-beige-50 rounded-xl border border-beige-300 shadow-sm p-8 text-center space-y-4">
                    <div className="flex items-center justify-center space-x-2">
                      <Loader2
                        style={{ color: 'var(--doc-primary)' }}
                        className="w-5 h-5 animate-spin"
                      />
                      <p className="text-xs font-semibold uppercase tracking-wider text-beige-600">
                        Verifying
                      </p>
                    </div>
                    <h2 className="text-base font-semibold text-navy-900">
                      Running browser OCR attack test
                    </h2>
                    <p className="text-sm text-beige-700">
                      {verifyProgress || 'Reading masked regions to ensure zero characters can be recovered.'}
                    </p>
                    {(maskedDataUrl || originalUrl) && (
                      <div className="relative inline-block overflow-hidden rounded-lg border border-beige-300 bg-white">
                        <img
                          src={maskedDataUrl || originalUrl}
                          alt="Running OCR attack verification"
                          className="max-h-64 w-auto object-contain block"
                        />
                        <div
                          style={{ backgroundColor: 'var(--doc-accent)' }}
                          className="animate-scanline absolute left-0 right-0 h-0.5 shadow-sm pointer-events-none"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="bg-beige-50 rounded-xl border border-beige-300 shadow-sm px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center border ${
                            failedCount === 0
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-amber-50 border-amber-200 text-amber-700'
                          }`}
                        >
                          <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-beige-600">
                            Verification result
                          </p>
                          <h2 className="text-base font-semibold text-navy-900">
                            {failedCount === 0
                              ? `OCR attack test passed (${passedCount}/${maskedResults.length} masked fields verified)`
                              : `Verification needs attention (${failedCount} field failed)`}
                          </h2>
                          <p className="text-xs text-beige-700">
                            Verified directly in your browser using contrast-enhanced Tesseract OCR.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2.5">
                        <button
                          type="button"
                          onClick={() => setStep('MASK')}
                          className="px-4 py-2 rounded-lg text-sm font-medium border border-beige-300 bg-beige-100 text-beige-800 hover:bg-beige-200 flex items-center space-x-1.5"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Adjust masks</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStep('DOWNLOAD');
                          }}
                          style={{ backgroundColor: 'var(--doc-primary)' }}
                          className="jitter-btn px-5 py-2 text-sm font-medium text-beige-50 flex items-center space-x-1.5 transition"
                        >
                          <span>Proceed to Download</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <MetadataPrivacyBadge
                      report={exifReport}
                      strippedOnExport={metadataStripped}
                    />

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-6 space-y-2">
                        <MaskCanvas
                          imageUrl={originalUrl}
                          maskedPreviewUrl={maskedDataUrl}
                          fields={fields}
                          selectedFieldId={selectedFieldId}
                          onSelectField={setSelectedFieldId}
                          onUpdateBox={handleUpdateBox}
                          onRemoveBox={(id) => {
                            handleRemoveBox(id);
                            setTimeout(() => runMaskAndVerify(false), 0);
                          }}
                          onAddManualBox={handleAddManualBox}
                          onBoxCommit={() => runMaskAndVerify(false)}
                          initialShowMaskedPreview={true}
                          editable={true}
                        />
                        <p className="text-xs text-beige-600">
                          Click &ldquo;Show original&rdquo; or &ldquo;Draw manual box&rdquo; to adjust any region — SafeShare automatically re-tests and auto-masks any failed fields on release.
                        </p>
                      </div>

                      <div className="lg:col-span-6 bg-beige-50 rounded-xl border border-beige-300 shadow-sm overflow-hidden">
                        <div className="px-5 py-3.5 border-b border-beige-300">
                          <h3 className="text-sm font-semibold text-navy-900">
                            Attack test result per field
                          </h3>
                        </div>
                        <div className="divide-y divide-beige-200 max-h-[500px] overflow-y-auto">
                          {verifyResults.map((res) => (
                            <div key={res.field_id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-medium text-navy-900">{res.category}</p>
                                <p className="text-xs text-beige-600 mt-0.5">{res.detail}</p>
                              </div>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-medium border flex-shrink-0 ${
                                  res.status === 'PASS'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : res.status === 'FAIL'
                                    ? 'bg-red-50 text-red-800 border-red-200'
                                    : 'bg-beige-200 text-beige-700 border-beige-300'
                                }`}
                              >
                                {res.status === 'PASS'
                                  ? 'Pass'
                                  : res.status === 'FAIL'
                                  ? 'Fail'
                                  : 'Unmasked'}
                              </span>
                            </div>
                          ))}
                        </div>

                        {verifyAttempts.length > 0 && (
                          <div className="px-5 py-3.5 bg-beige-100 border-t border-beige-300 space-y-1.5">
                            <p className="text-xs font-semibold text-navy-900">
                              Automatic verification log ({verifyAttempts.length} pass{verifyAttempts.length > 1 ? 'es' : ''})
                            </p>
                            {verifyAttempts.map((att) => (
                              <p key={att.iteration} className="text-xs text-beige-700">
                                Pass {att.iteration}: {att.action}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 5: DOWNLOAD */}
            {step === 'DOWNLOAD' && (
              <div className="max-w-3xl mx-auto space-y-6">
                <div className="bg-beige-50 rounded-xl border border-beige-300 shadow-sm p-6 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-beige-300 pb-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-beige-600 mb-1">
                        Download protected files
                      </p>
                      <h2 className="text-xl font-semibold text-navy-900">
                        Ready to download
                      </h2>
                      <p className="text-sm text-beige-700 mt-1">
                        Document type: <strong className="text-navy-900">{documentType}</strong> · {passedCount}/{maskedResults.length} masked regions passed OCR attack verification.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {metadataStripped && (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>EXIF &amp; GPS Metadata Stripped</span>
                        </span>
                      )}
                      {historySaved && (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Metadata saved to History</span>
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setStep('VERIFY')}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-beige-300 bg-beige-100 text-beige-800 hover:bg-beige-200 transition"
                      >
                        Back to Verify
                      </button>
                    </div>
                  </div>

                  <MetadataPrivacyBadge
                    report={exifReport}
                    strippedOnExport={metadataStripped}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="p-5 rounded-xl border border-beige-300 bg-beige-100 flex flex-col justify-between space-y-4">
                      <div>
                        <h3 className="text-sm font-semibold text-navy-900">Protected PNG</h3>
                        <p className="text-xs text-beige-700 mt-1">
                          Clean PNG exported directly from your browser canvas with selected masks baked into pixels.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadProtectedPng}
                        style={{ backgroundColor: 'var(--doc-primary)' }}
                        className="jitter-btn w-full px-5 py-2.5 text-sm font-medium text-beige-50 flex items-center justify-center space-x-2 transition"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download Protected PNG</span>
                      </button>
                    </div>

                    <div className="p-5 rounded-xl border border-beige-300 bg-beige-100 flex flex-col justify-between space-y-4">
                      <div>
                        <h3 className="text-sm font-semibold text-navy-900">Audit Report PDF</h3>
                        <p className="text-xs text-beige-700 mt-1">
                          One-page compliance report showing document type, format checks, masks applied, and OCR results. Never contains raw sensitive values.
                        </p>
                      </div>
                      <button
                        type="button"
                        data-micron="pop"
                        data-micron-duration="0.4"
                        onClick={handleDownloadAuditPdf}
                        className="w-full px-4 py-2.5 rounded-lg text-sm font-medium border border-beige-300 bg-beige-50 hover:bg-beige-200 text-navy-900 flex items-center justify-center space-x-2 transition"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Download Audit PDF</span>
                      </button>
                    </div>
                  </div>

                  {/* Step 6: Online Check */}
                  <div className="pt-2 border-t border-beige-300 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-navy-900">
                        Check if this document is exposed online
                      </p>
                      <p className="text-xs text-beige-600">
                        Run a reverse image check via SerpApi Google Lens or manual links and draft takedown emails.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openOnlineCheck}
                      className="px-4 py-2 rounded-lg text-sm font-medium border border-navy-900 text-navy-900 hover:bg-beige-200 flex items-center space-x-2 transition"
                    >
                      <Search className="w-4 h-4" />
                      <span>Online Check</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 6: ONLINE CHECK */}
            {step === 'ONLINE_CHECK' && (
              <OnlineCheckView
                matches={onlineMatches}
                cached={onlineCached}
                loading={onlineLoading}
                errorMsg={onlineError}
                onRunSearch={runOnlineCheck}
                onDraftTakedown={(match) =>
                  setTakedownTarget({ match, documentType })
                }
                onBack={() => setStep('DOWNLOAD')}
              />
            )}
          </div>
        )}
      </main>

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {takedownTarget && (
        <TakedownModal
          match={takedownTarget.match}
          documentType={takedownTarget.documentType}
          onClose={() => setTakedownTarget(null)}
        />
      )}
        </>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <AuthProvider>
    <AppContent />
  </AuthProvider>
);

export default App;
