import React, { useState } from 'react';
import { Exposure, RemovalRequest } from '../types';
import { scansApi } from '../services/api';
import { ShieldAlert, Copy, Check, Mail, Send, Clock, CheckCircle2 } from 'lucide-react';

interface RemovalRequestModalProps {
  exposure: Exposure;
  onClose: () => void;
  onSubmitted?: () => void;
}

export const RemovalRequestModal: React.FC<RemovalRequestModalProps> = ({ exposure, onClose, onSubmitted }) => {
  const [template, setTemplate] = useState('GDPR_ARTICLE_17');
  const [recipientEmail, setRecipientEmail] = useState(`privacy@${exposure.domain}`);
  const [createdRequest, setCreatedRequest] = useState<RemovalRequest | null>(null);
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const res = await scansApi.createRemovalRequest(exposure.exposure_id, template, recipientEmail);
      setCreatedRequest(res);
    } catch (e) {
      alert('Error generating takedown request');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleMarkSubmitted = async () => {
    if (!createdRequest) return;
    setIsSubmitting(true);
    try {
      const updated = await scansApi.updateRemovalRequest(createdRequest.request_id, 'SUBMITTED_BY_USER');
      setCreatedRequest(updated);
      if (onSubmitted) onSubmitted();
    } catch (e) {
      alert('Error recording notice submission');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToClipboard = () => {
    if (createdRequest) {
      const fullText = `Subject: ${createdRequest.subject}\nTo: ${createdRequest.recipient_email}\n\n${createdRequest.body_text}`;
      navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const mailtoHref = createdRequest
    ? `mailto:${encodeURIComponent(createdRequest.recipient_email || '')}?subject=${encodeURIComponent(createdRequest.subject || '')}&body=${encodeURIComponent(createdRequest.body_text || '')}`
    : '#';

  const isSubmitted = createdRequest?.status === 'SUBMITTED_BY_USER';

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto bg-white border border-slate-200 text-slate-800 rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-5 h-5 text-red-500" />
            <h3 className="font-bold text-slate-900 text-base">Generate Privacy Takedown Request</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 font-bold p-1 rounded-full hover:bg-slate-100">
            ✕
          </button>
        </div>

        {!createdRequest ? (
          <div className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Select Legal / Privacy Framework:</label>
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-900 font-medium focus:ring-1 focus:ring-[#1DB954] focus:outline-none"
              >
                <option value="DPDP_ACT_2023">DPDP Act 2023 (Section 12 Right to Erasure / India)</option>
                <option value="IT_ACT_INDIA">IT Act 2000 / IT Rules 2021 Takedown Notice (India)</option>
                <option value="GDPR_ARTICLE_17">GDPR Article 17 (Right to Erasure / EU)</option>
                <option value="CCPA_DELETION">CCPA Deletion Request (California, USA)</option>
                <option value="GENERAL_PRIVACY_REQUEST">General Formal Privacy Removal Request</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Recipient Contact / Webmaster Email:</label>
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-900 font-mono focus:ring-1 focus:ring-[#1DB954] focus:outline-none"
              />
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-700 space-y-1">
              <span className="font-semibold block text-slate-900">Target Public URL:</span>
              <p className="font-mono text-[11px] text-[#169c46] break-all">{exposure.source_url}</p>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="bg-red-600 hover:bg-red-500 text-white px-5 py-2 rounded-full font-bold transition shadow-sm"
              >
                {isGenerating ? 'Drafting...' : 'Generate Official Notice Draft'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {isSubmitted ? (
              <div className="p-3.5 bg-[#1DB954]/15 border border-[#1DB954]/30 rounded-xl text-[#169c46] space-y-1">
                <div className="flex items-center space-x-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-[#169c46]" />
                  <span>Removal Notice Officially Dispatched & Logged (Status: SUBMITTED_BY_USER)</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Statutory 24–36 hour compliance countdown activated under IT Rules 2021 / GDPR Article 17.
                </p>
              </div>
            ) : (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">Notice Drafted (Status: DRAFTED)</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">Choose an action below to send or record this takedown notice.</p>
                </div>
                <button
                  onClick={copyToClipboard}
                  className="bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 px-3.5 py-1.5 rounded-full font-bold flex items-center space-x-1.5 transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#169c46]" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                  <span>{copied ? 'Copied!' : 'Copy Notice'}</span>
                </button>
              </div>
            )}

            <div className="space-y-2">
              <div>
                <label className="text-slate-700 font-semibold block mb-1">Subject:</label>
                <div className="font-bold text-slate-900 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  {createdRequest.subject}
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Notice Body:</label>
                <textarea
                  readOnly
                  rows={8}
                  value={createdRequest.body_text}
                  className="w-full font-mono text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-200 focus:outline-none"
                />
              </div>
            </div>

            {/* Action Links & Submission Controls */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
              <span className="font-bold text-slate-900 block">Actions to Dispatch Request:</span>
              <div className="flex flex-wrap gap-2">
                {/* Mailto link to open email client */}
                <a
                  href={mailtoHref}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => {
                    if (!isSubmitted) handleMarkSubmitted();
                  }}
                  className="bg-[#1DB954] hover:bg-[#1ED760] text-black px-4 py-2 rounded-full font-bold flex items-center space-x-1.5 shadow-sm transition"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Open & Send via Email Client</span>
                </a>

                {/* Mark as Submitted button */}
                {!isSubmitted ? (
                  <button
                    onClick={handleMarkSubmitted}
                    disabled={isSubmitting}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 px-4 py-2 rounded-full font-bold flex items-center space-x-1.5 shadow-sm transition"
                  >
                    <Send className="w-3.5 h-3.5 text-[#169c46]" />
                    <span>{isSubmitting ? 'Logging...' : 'Mark as Sent / Track Takedown'}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center space-x-1 text-[#169c46] font-semibold px-2 py-1 text-xs">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Compliance Clock Active</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={onClose}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-5 py-2 rounded-full font-bold border border-slate-300 transition"
              >
                Close & Return
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
