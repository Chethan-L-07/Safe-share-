export interface QuickMaskPreset {
  id: string;
  label: string;
  categories: string[] | 'ALL';
}

export interface DocumentThemeConfig {
  id: 'aadhaar' | 'pan' | 'dl' | 'passport' | 'voter' | 'gst' | 'default';
  label: string;
  badgeText: string;
  guidanceTitle: string;
  guidanceText: string;
  cssVars: {
    '--doc-primary': string;
    '--doc-primary-hover': string;
    '--doc-accent': string;
    '--doc-soft': string;
    '--doc-border': string;
    '--doc-chip-bg': string;
    '--doc-chip-text': string;
  };
  presets: QuickMaskPreset[];
}

export const DOCUMENT_THEMES: Record<DocumentThemeConfig['id'], DocumentThemeConfig> = {
  aadhaar: {
    id: 'aadhaar',
    label: 'Aadhaar Card',
    badgeText: 'UIDAI Masked Aadhaar Standard',
    guidanceTitle: 'UIDAI Official Privacy Guideline',
    guidanceText:
      'UIDAI regulations require masking the first 8 digits of Aadhaar and securing the QR code before sharing with private entities.',
    cssVars: {
      '--doc-primary': '#101D38',
      '--doc-primary-hover': '#192E59',
      '--doc-accent': '#D97706',
      '--doc-soft': '#FEF7E8',
      '--doc-border': '#E7C582',
      '--doc-chip-bg': '#FEF3C7',
      '--doc-chip-text': '#92400E',
    },
    presets: [
      {
        id: 'aadhaar-qr-num',
        label: 'Mask QR Code & Aadhaar No.',
        categories: ['Aadhaar Number', 'QR Code', 'Barcode'],
      },
      {
        id: 'aadhaar-identity',
        label: 'Mask Photo & Address',
        categories: ['Photo', 'Address', 'Date of Birth', 'Phone Number'],
      },
      { id: 'all', label: 'Mask All Fields', categories: 'ALL' },
    ],
  },
  pan: {
    id: 'pan',
    label: 'PAN Card',
    badgeText: 'ITD / NSDL Security Palette',
    guidanceTitle: 'Income Tax Department Privacy Advisory',
    guidanceText:
      'Mask your 10-character PAN identifier, handwritten signature, and QR code unless strictly required for statutory tax verification.',
    cssVars: {
      '--doc-primary': '#1E1B4B',
      '--doc-primary-hover': '#312E81',
      '--doc-accent': '#9A6324',
      '--doc-soft': '#F7F3EC',
      '--doc-border': '#C8B294',
      '--doc-chip-bg': '#EDE9FE',
      '--doc-chip-text': '#3730A3',
    },
    presets: [
      {
        id: 'pan-sig',
        label: 'Mask PAN & Signature',
        categories: ['PAN Number', 'Signature', 'QR Code'],
      },
      {
        id: 'pan-personal',
        label: 'Mask DOB & Father Name',
        categories: ['Date of Birth', 'Father Name', 'Photo'],
      },
      { id: 'all', label: 'Mask All Fields', categories: 'ALL' },
    ],
  },
  dl: {
    id: 'dl',
    label: 'Driving Licence',
    badgeText: 'MoRTH / Parivahan Security',
    guidanceTitle: 'Parivahan Document Redaction Guidance',
    guidanceText:
      'Parivahan / MoRTH guidelines recommend masking your driving licence number, date of birth, address, and photograph for non-traffic checks.',
    cssVars: {
      '--doc-primary': '#14532D',
      '--doc-primary-hover': '#166534',
      '--doc-accent': '#A16207',
      '--doc-soft': '#F2F7F3',
      '--doc-border': '#9CC5A9',
      '--doc-chip-bg': '#DCFCE7',
      '--doc-chip-text': '#14532D',
    },
    presets: [
      {
        id: 'dl-core',
        label: 'Mask DL No. & DOB',
        categories: ['Driving Licence Number', 'Vehicle Number', 'Date of Birth', 'QR Code'],
      },
      {
        id: 'dl-photo-addr',
        label: 'Mask Photo & Address',
        categories: ['Photo', 'Address', 'Signature'],
      },
      { id: 'all', label: 'Mask All Fields', categories: 'ALL' },
    ],
  },
  passport: {
    id: 'passport',
    label: 'Passport',
    badgeText: 'Sovereign Indian Passport',
    guidanceTitle: 'MEA Sovereign Passport Protection',
    guidanceText:
      'Mask passport number, machine-readable zones, biometric photo, and home address to prevent cross-border identity impersonation.',
    cssVars: {
      '--doc-primary': '#0F172A',
      '--doc-primary-hover': '#1E293B',
      '--doc-accent': '#B45309',
      '--doc-soft': '#F8F5EE',
      '--doc-border': '#D4B987',
      '--doc-chip-bg': '#FEF3C7',
      '--doc-chip-text': '#78350F',
    },
    presets: [
      {
        id: 'passport-id',
        label: 'Mask Passport No. & Photo',
        categories: ['Passport Number', 'Photo', 'Signature', 'Barcode'],
      },
      {
        id: 'passport-bio',
        label: 'Mask Address & DOB',
        categories: ['Address', 'Date of Birth', 'Father Name'],
      },
      { id: 'all', label: 'Mask All Fields', categories: 'ALL' },
    ],
  },
  voter: {
    id: 'voter',
    label: 'Voter ID',
    badgeText: 'Election Commission (EPIC)',
    guidanceTitle: 'Election Commission Identity Notice',
    guidanceText:
      'Redact your EPIC voter number, relative name, and constituency address before sharing voter cards with third-party platforms.',
    cssVars: {
      '--doc-primary': '#0E7490',
      '--doc-primary-hover': '#155E75',
      '--doc-accent': '#1D4ED8',
      '--doc-soft': '#F0F9FB',
      '--doc-border': '#99D5E0',
      '--doc-chip-bg': '#CFFAFE',
      '--doc-chip-text': '#155E75',
    },
    presets: [
      {
        id: 'voter-num',
        label: 'Mask EPIC & Address',
        categories: ['Voter ID Number', 'Address', 'QR Code', 'Barcode'],
      },
      {
        id: 'voter-bio',
        label: 'Mask Photo & DOB',
        categories: ['Photo', 'Date of Birth', 'Father Name'],
      },
      { id: 'all', label: 'Mask All Fields', categories: 'ALL' },
    ],
  },
  gst: {
    id: 'gst',
    label: 'GST / E-Way Commerce',
    badgeText: 'GSTN Commerce Security',
    guidanceTitle: 'GSTIN Commercial Privacy Standard',
    guidanceText:
      'Mask 15-character GSTIN tax identifiers, QR codes, vehicle numbers, and address blocks prior to external invoice sharing.',
    cssVars: {
      '--doc-primary': '#0F766E',
      '--doc-primary-hover': '#115E59',
      '--doc-accent': '#1E40AF',
      '--doc-soft': '#F1F9F8',
      '--doc-border': '#97CFC9',
      '--doc-chip-bg': '#CCFBF1',
      '--doc-chip-text': '#115E59',
    },
    presets: [
      {
        id: 'gst-tax',
        label: 'Mask GSTIN & QR Code',
        categories: ['GSTIN', 'Document Number', 'QR Code', 'Barcode'],
      },
      {
        id: 'gst-party',
        label: 'Mask Address & Names',
        categories: ['Address', 'Full Name', 'Vehicle Number'],
      },
      { id: 'all', label: 'Mask All Fields', categories: 'ALL' },
    ],
  },
  default: {
    id: 'default',
    label: 'SafeShare Default',
    badgeText: 'Indian Document Privacy',
    guidanceTitle: 'Sensitive Document Privacy Check',
    guidanceText:
      'Review detected identity numbers, contact details, addresses, and QR/barcodes before generating your protected copy.',
    cssVars: {
      '--doc-primary': '#101D38',
      '--doc-primary-hover': '#1A2D55',
      '--doc-accent': '#786B55',
      '--doc-soft': '#FCF8F0',
      '--doc-border': '#DDD1BC',
      '--doc-chip-bg': '#EAE1D0',
      '--doc-chip-text': '#5A503F',
    },
    presets: [
      {
        id: 'default-ids',
        label: 'Mask IDs & QR Codes',
        categories: ['PAN Number', 'Aadhaar Number', 'GSTIN', 'Document Number', 'QR Code', 'Barcode'],
      },
      {
        id: 'default-pii',
        label: 'Mask Contact & Address',
        categories: ['Full Name', 'Phone Number', 'Email Address', 'Address', 'Photo'],
      },
      { id: 'all', label: 'Mask All Fields', categories: 'ALL' },
    ],
  },
};

export function getDocumentTheme(documentType?: string | null): DocumentThemeConfig {
  const norm = (documentType || '').toLowerCase();
  if (norm.includes('aadhaar')) return DOCUMENT_THEMES.aadhaar;
  if (norm.includes('pan')) return DOCUMENT_THEMES.pan;
  if (norm.includes('driving') || norm.includes('licence') || norm.includes('license') || norm.includes('rc')) {
    return DOCUMENT_THEMES.dl;
  }
  if (norm.includes('passport')) return DOCUMENT_THEMES.passport;
  if (norm.includes('voter') || norm.includes('epic')) return DOCUMENT_THEMES.voter;
  if (norm.includes('gst') || norm.includes('e-way') || norm.includes('eway')) return DOCUMENT_THEMES.gst;
  return DOCUMENT_THEMES.default;
}

export interface UploadWireframeCardSpec {
  themeId: DocumentThemeConfig['id'];
  title: string;
  subtitle: string;
  redactedFields: string[];
}

export const UPLOAD_CARD_SPECS: UploadWireframeCardSpec[] = [
  {
    themeId: 'aadhaar',
    title: 'Aadhaar Card',
    subtitle: 'UIDAI 12-digit + QR',
    redactedFields: ['Aadhaar Number (first 8 / full)', 'QR Code', 'Photo', 'Date of Birth', 'Address'],
  },
  {
    themeId: 'pan',
    title: 'PAN Card',
    subtitle: 'ITD / NSDL Tax ID',
    redactedFields: ['PAN Number', 'Signature', 'Photo', 'Father Name', 'Date of Birth'],
  },
  {
    themeId: 'dl',
    title: 'Driving Licence',
    subtitle: 'Parivahan / MoRTH',
    redactedFields: ['Licence Number', 'Date of Birth', 'Photo', 'Address', 'Signature'],
  },
  {
    themeId: 'passport',
    title: 'Passport',
    subtitle: 'MEA Identity Booklet',
    redactedFields: ['Passport Number', 'Photo', 'Date of Birth', 'Address', 'Barcode / MRZ'],
  },
];
