import React, { useState } from 'react';
import { OnlineMatch } from '../types';
import { X, Copy, Check, Mail, ExternalLink } from 'lucide-react';

interface TakedownModalProps {
  match: OnlineMatch;
  documentType: string;
  onClose: () => void;
}

export const TakedownModal: React.FC<TakedownModalProps> = ({
  match,
  documentType,
  onClose,
}) => {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [copied, setCopied] = useState(false);

  const siteName = match.source || (() => {
    try {
      return new URL(match.link).hostname;
    } catch {
      return 'Website Administrator';
    }
  })();

  const subject = `Urgent Personal Data Removal Request — ${documentType} (${siteName})`;

  const body = `To the Grievance Officer / Administrator (${siteName}),

I am writing to request the immediate removal of an image containing my personal Indian identity document (${documentType}) currently accessible on your platform.

Infringing / Exposed Page Details:
- Site: ${siteName}
- Page URL: ${match.link}
- Document Type: ${documentType}

This document contains sensitive personal data and identity numbers published without my consent. Pursuant to:
1. India's Digital Personal Data Protection Act, 2023 (DPDP Act) — right to erasure and withdrawal of consent for personal data processing; and
2. Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 (Rule 3(2)) — mandatory takedown of unauthorized personal identity documents and non-consensual sensitive personal data,

please remove the image and purge any cached copies or thumbnails from your servers at the earliest, and confirm once completed.

Sincerely,
[Your Name]
[Your Contact Email]`;

  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    recipientEmail
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-lg max-w-2xl w-full overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-base font-semibold text-navy-900">
              Draft takedown request
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Review the email draft and open it in Gmail when ready. SafeShare never sends emails automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-navy-900 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Recipient / Grievance Officer email (optional)
            </label>
            <input
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="grievance@example.com"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-900/20 focus:border-navy-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Subject
            </label>
            <input
              type="text"
              readOnly
              value={subject}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Removal notice (DPDP Act 2023 &amp; IT Rules 2021)
            </label>
            <textarea
              readOnly
              rows={10}
              value={body}
              className="w-full px-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 leading-relaxed font-mono"
            />
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 flex items-center space-x-2 transition"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy email'}</span>
          </button>

          <a
            href={gmailUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg text-sm font-medium bg-navy-900 hover:bg-navy-800 text-white flex items-center space-x-2 transition"
          >
            <Mail className="w-4 h-4" />
            <span>Open in Gmail</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
