import React from 'react';
import { X, Shield, FileText, RefreshCcw, Cookie, Building } from 'lucide-react';

export type PolicyModalType = 'privacy' | 'terms' | 'cookies' | 'refund' | 'legal' | null;

interface LegalModalProps {
  modalType: PolicyModalType;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ modalType, onClose }) => {
  if (!modalType) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="w-full max-w-3xl bg-white shadow-2xl rounded-2xl border border-slate-200 text-slate-800 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-slate-50 text-slate-900 p-5 flex items-center justify-between border-b border-slate-200">
          <div className="flex items-center space-x-2.5">
            {modalType === 'privacy' && <Shield className="w-5 h-5 text-[#169c46]" />}
            {modalType === 'terms' && <FileText className="w-5 h-5 text-[#169c46]" />}
            {modalType === 'cookies' && <Cookie className="w-5 h-5 text-amber-500" />}
            {modalType === 'refund' && <RefreshCcw className="w-5 h-5 text-[#169c46]" />}
            {modalType === 'legal' && <Building className="w-5 h-5 text-[#169c46]" />}
            <h2 id="modal-title" className="text-base font-bold text-slate-900 tracking-tight">
              {modalType === 'privacy' && 'Privacy Policy & India DPDP Act 2023 Compliance'}
              {modalType === 'terms' && 'Terms and Conditions of Use'}
              {modalType === 'cookies' && 'Cookie Policy & Local Storage Notice'}
              {modalType === 'refund' && 'Cancellation & Refund Policy'}
              {modalType === 'legal' && 'Entity Details, Disclaimer & Grievance Redressal'}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close legal modal"
            className="text-slate-400 hover:text-slate-700 rounded-full p-1.5 hover:bg-slate-200 transition focus:outline-none"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 max-h-[72vh] overflow-y-auto space-y-5 text-xs text-slate-600 leading-relaxed font-sans">
          {/* PRIVACY POLICY */}
          {modalType === 'privacy' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-800">
                <p className="font-semibold text-[#169c46]">Compliance Scope: India Digital Personal Data Protection (DPDP) Act 2023, IT Act 2000, and GDPR principles.</p>
                <p className="text-[11px] text-slate-500 mt-1">Last Updated: October 2026 &bull; Data Fiduciary: SafeShare Research Project Team</p>
              </div>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">1. Data Minimization & Collection</h3>
                <p>
                  SafeShare adheres to strict data minimization. We only collect and process the exact image file submitted by you for the express purpose of privacy evaluation, redaction verification, and exposure assessment.
                </p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li><strong className="text-slate-900">Target Images:</strong> Temporarily processed to identify sensitive entities (Faces, ID numbers, OCR text).</li>
                  <li><strong className="text-slate-900">Consent Logs:</strong> Your explicit consent decision (Protect All, Protect Selected, or Share Original).</li>
                  <li><strong className="text-slate-900">Temporary Diagnostic Metadata:</strong> Image dimensions, MIME type, and processed hash values.</li>
                  <li><strong className="text-slate-900">No Third-Party Analytics:</strong> We do not deploy third-party trackers, Google Analytics, Meta pixels, or advertising beacons.</li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">2. Rights of Data Principals (Under DPDP Act 2023)</h3>
                <p>As a Data Principal under India's Digital Personal Data Protection Act, 2023, you have the following rights:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li><strong className="text-slate-900">Right to Access Information:</strong> Summary of personal data processed and processing activities.</li>
                  <li><strong className="text-slate-900">Right to Correction & Erasure:</strong> Right to have uploaded media and extracted artifacts purged upon scan completion or after 24 hours.</li>
                  <li><strong className="text-slate-900">Right of Grievance Redressal:</strong> Direct escalation to the Grievance Officer listed in our business details.</li>
                  <li><strong className="text-slate-900">Right to Nominate:</strong> Designate a representative in case of incapacity.</li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">3. Retention & Automatic Deletion Schedule</h3>
                <p>
                  In compliance with our automated file retention policy, all raw uploaded images and intermediate detection files are scheduled for automatic purge within 24 hours from local storage.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">4. Data Fiduciary Contact & Grievance Officer</h3>
                <p>
                  For inquiries or DPDP grievance redressal, contact our designated Grievance Officer:<br />
                  <strong className="text-slate-900">Name:</strong> SafeShare Data Protection Officer / Team Lead<br />
                  <strong className="text-slate-900">Institution:</strong> BMS Institute of Technology and Management, Bengaluru, Karnataka, India<br />
                  <strong className="text-slate-900">Email:</strong> privacy@safeshare.local
                </p>
              </section>
            </div>
          )}

          {/* TERMS AND CONDITIONS */}
          {modalType === 'terms' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-900">
                <p className="font-semibold text-[#169c46]">Permitted Use & Academic Demonstration Disclaimer</p>
                <p className="text-[11px] text-slate-500 mt-1">Please read these terms carefully before utilizing the SafeShare application.</p>
              </div>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">1. Nature of the Service</h3>
                <p>
                  SafeShare is an AI-assisted research and utility system designed to detect sensitive information, simulate adversarial reconstruction, and draft privacy takedown notices. It serves as an assistive utility and does not constitute formal legal counsel.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">2. User Warranties & Lawful Use</h3>
                <p>By uploading content, you warrant that:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>You possess lawful rights, ownership, or authorization to scan and anonymize the submitted image.</li>
                  <li>You will not use the system to process unlawfully acquired images, non-consensual personal imagery, or contraband material.</li>
                  <li>You will not misrepresent generated takedown requests or submit fraudulent claims.</li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">3. Limitation of Liability & No Warranty</h3>
                <p>
                  While SafeShare employs multi-modal models and defensive attack loops to verify redaction efficacy, no automated privacy tool guarantees 100% detection of all unforeseen visual entities under adversarial conditions. The software is provided "as is" without warranty of any kind.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">4. Governing Law & Jurisdiction</h3>
                <p>
                  These terms are governed by the laws of India. Any disputes arising hereunder shall be subject to the exclusive jurisdiction of the courts located in Bengaluru, Karnataka, India.
                </p>
              </section>
            </div>
          )}

          {/* COOKIE POLICY */}
          {modalType === 'cookies' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-900">
                <p className="font-semibold text-amber-600">Zero Advertising / Tracking Cookies Policy</p>
                <p className="text-[11px] text-slate-500 mt-1">SafeShare operates with maximum respect for user telemetry and digital privacy.</p>
              </div>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">1. Does SafeShare Use Cookies?</h3>
                <p>
                  <strong className="text-slate-900">No marketing or tracking cookies are used.</strong> SafeShare does not store third-party profiling cookies, cross-site tracking beacons, or behavioral analytics cookies.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">2. Essential Local Storage Usage</h3>
                <p>
                  The application exclusively utilizes temporary browser <code>localStorage</code> / <code>sessionStorage</code> solely for strictly necessary functional operations:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li><code>safeshare_cookie_consent</code>: Stores your cookie & telemetry preference (so you are not re-prompted).</li>
                  <li>Active scan session identification across the multi-step lifecycle steps.</li>
                </ul>
                <p className="text-slate-500 mt-1">
                  Because only strictly necessary local functional storage is used, no non-essential tracking consent banner is legally required under ePrivacy Directive / GDPR, but we provide this explicit choice and documentation for transparent governance.
                </p>
              </section>
            </div>
          )}

          {/* REFUND & CANCELLATION POLICY */}
          {modalType === 'refund' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-900">
                <p className="font-semibold text-[#169c46]">Fee Structure & Service Nature</p>
                <p className="text-[11px] text-slate-500 mt-1">Clear financial terms and zero billing liabilities.</p>
              </div>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">1. Free Academic & Research Access</h3>
                <p>
                  SafeShare is currently provided as a <strong className="text-slate-900">free, open-access academic research and demonstration system</strong> for educational, non-commercial, and privacy preservation purposes.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">2. No Financial Charges / No Recurring Subscriptions</h3>
                <p>
                  No payment cards, billing details, or financial accounts are collected or charged by this platform. Consequently, monetary refund claims do not apply.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">3. Future Commercial Services</h3>
                <p>
                  In the event premium enterprise integrations or dedicated SLA cloud clusters are introduced in subsequent versions, a prorated 14-day cancellation and refund schedule will be explicitly instituted prior to payment processing.
                </p>
              </section>
            </div>
          )}

          {/* BUSINESS DETAILS & DISCLAIMER */}
          {modalType === 'legal' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-900">
                <p className="font-semibold text-[#169c46]">Institutional Affiliation & Project Identity</p>
                <p className="text-[11px] text-slate-500 mt-1">Official identification and project governance records.</p>
              </div>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">Institutional Details</h3>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1 font-mono text-[11px] text-slate-700">
                  <div><strong className="text-slate-900">Institution:</strong> BMS Institute of Technology and Management (BMSIT&M)</div>
                  <div><strong className="text-slate-900">Department:</strong> Artificial Intelligence and Machine Learning (AIML)</div>
                  <div><strong className="text-slate-900">Location:</strong> Doddaballapur Main Road, Avalahalli, Yelahanka, Bengaluru, Karnataka 560064, India</div>
                  <div><strong className="text-slate-900">Academic Year:</strong> 2026–2027</div>
                  <div><strong className="text-slate-900">Faculty Guide:</strong> Prof. Pramila S</div>
                  <div><strong className="text-slate-900">Development Team:</strong> Chethan L, Vinay Kumar G, Nitin Gopal Kalal, Pavan Suresh Sonnad</div>
                  <div><strong className="text-slate-900">Official Inquiries:</strong> contact@safeshare.local</div>
                </div>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">Honest & Supported Claims Notice</h3>
                <p>
                  SafeShare is built on verified empirical detection methods (YOLOv8 deep vision, OCR entity recognition, and adversarial reconstruction testing). We deliberately make <strong className="text-slate-900">no unsubstantiated claims of 100% unbreachable perfection</strong>, and we host <strong className="text-slate-900">no synthetic or fake customer reviews</strong>. Every scan provides verifiable cryptographic proof (SHA-256) and raw inspection metrics.
                </p>
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="bg-white hover:bg-slate-100 text-slate-800 px-6 py-2.5 rounded-full text-xs font-bold border border-slate-300 shadow-sm transition"
          >
            I Understand & Close
          </button>
        </div>
      </div>
    </div>
  );
};
