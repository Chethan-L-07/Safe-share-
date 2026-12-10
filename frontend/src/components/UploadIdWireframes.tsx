import React from 'react';
import { UPLOAD_CARD_SPECS, DOCUMENT_THEMES, DocumentThemeConfig } from '../utils/docThemes';
import { Upload } from 'lucide-react';

interface UploadIdWireframesProps {
  selectedThemeId: DocumentThemeConfig['id'] | null;
  onSelectCard: (themeId: DocumentThemeConfig['id']) => void;
  onDirectUpload: (themeId: DocumentThemeConfig['id']) => void;
}

const WireframeSvg: React.FC<{
  type: DocumentThemeConfig['id'];
  accent: string;
  active: boolean;
}> = ({ type, accent, active }) => {
  const maskFill = active ? accent : '#101D38';
  if (type === 'aadhaar') {
    return (
      <svg viewBox="0 0 120 74" className="w-full h-16 rounded border border-beige-300 bg-white">
        <rect x="0" y="0" width="120" height="10" fill="#EAE1D0" />
        <rect x="8" y="16" width="22" height="28" rx="2" fill={maskFill} fillOpacity={active ? 0.85 : 0.25} />
        <rect x="36" y="18" width="44" height="5" rx="1" fill="#C7B89C" />
        <rect x="36" y="27" width="34" height="5" rx="1" fill={maskFill} fillOpacity={active ? 0.85 : 0.25} />
        <rect x="36" y="36" width="40" height="5" rx="1" fill="#DDD1BC" />
        <rect x="86" y="16" width="26" height="26" rx="2" fill={maskFill} fillOpacity={active ? 0.85 : 0.25} />
        <rect x="26" y="54" width="68" height="9" rx="2" fill={maskFill} fillOpacity={active ? 0.9 : 0.3} />
      </svg>
    );
  }
  if (type === 'pan') {
    return (
      <svg viewBox="0 0 120 74" className="w-full h-16 rounded border border-beige-300 bg-white">
        <rect x="0" y="0" width="120" height="12" fill="#E6E1EE" />
        <rect x="8" y="18" width="22" height="26" rx="2" fill={maskFill} fillOpacity={active ? 0.85 : 0.25} />
        <rect x="36" y="18" width="42" height="7" rx="1.5" fill={maskFill} fillOpacity={active ? 0.9 : 0.3} />
        <rect x="36" y="30" width="48" height="5" rx="1" fill="#C7B89C" />
        <rect x="36" y="39" width="38" height="5" rx="1" fill={maskFill} fillOpacity={active ? 0.8 : 0.25} />
        <rect x="8" y="53" width="48" height="9" rx="1.5" fill={maskFill} fillOpacity={active ? 0.85 : 0.25} />
        <rect x="90" y="42" width="22" height="22" rx="2" fill="#DDD1BC" />
      </svg>
    );
  }
  if (type === 'dl') {
    return (
      <svg viewBox="0 0 120 74" className="w-full h-16 rounded border border-beige-300 bg-white">
        <rect x="0" y="0" width="120" height="11" fill="#E3EFE6" />
        <rect x="8" y="17" width="48" height="6" rx="1.5" fill={maskFill} fillOpacity={active ? 0.9 : 0.3} />
        <rect x="8" y="27" width="36" height="5" rx="1" fill={maskFill} fillOpacity={active ? 0.8 : 0.25} />
        <rect x="8" y="36" width="54" height="5" rx="1" fill="#C7B89C" />
        <rect x="8" y="45" width="60" height="10" rx="1.5" fill={maskFill} fillOpacity={active ? 0.8 : 0.25} />
        <rect x="86" y="17" width="24" height="29" rx="2" fill={maskFill} fillOpacity={active ? 0.85 : 0.25} />
        <rect x="86" y="52" width="24" height="9" rx="1.5" fill={maskFill} fillOpacity={active ? 0.8 : 0.25} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 74" className="w-full h-16 rounded border border-beige-300 bg-white">
      <rect x="0" y="0" width="120" height="10" fill="#E5E9F0" />
      <rect x="8" y="16" width="24" height="30" rx="2" fill={maskFill} fillOpacity={active ? 0.85 : 0.25} />
      <rect x="38" y="16" width="44" height="6" rx="1.5" fill={maskFill} fillOpacity={active ? 0.9 : 0.3} />
      <rect x="38" y="26" width="52" height="5" rx="1" fill="#C7B89C" />
      <rect x="38" y="35" width="36" height="5" rx="1" fill={maskFill} fillOpacity={active ? 0.8 : 0.25} />
      <rect x="8" y="53" width="104" height="11" rx="1.5" fill={maskFill} fillOpacity={active ? 0.85 : 0.25} />
    </svg>
  );
};

export const UploadIdWireframes: React.FC<UploadIdWireframesProps> = ({
  selectedThemeId,
  onSelectCard,
  onDirectUpload,
}) => {
  const activeSpec = UPLOAD_CARD_SPECS.find((c) => c.themeId === selectedThemeId);
  const activeTheme = selectedThemeId ? DOCUMENT_THEMES[selectedThemeId] : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-beige-600">
          Supported Indian ID formats
        </span>
        <span className="text-[11px] text-beige-600">
          Tap a card to preview redacted fields
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {UPLOAD_CARD_SPECS.map((card) => {
          const isSelected = selectedThemeId === card.themeId;
          const theme = DOCUMENT_THEMES[card.themeId];
          return (
            <button
              key={card.themeId}
              type="button"
              onClick={() => onSelectCard(card.themeId)}
              style={
                isSelected
                  ? {
                      borderColor: theme.cssVars['--doc-primary'],
                      backgroundColor: theme.cssVars['--doc-soft'],
                    }
                  : undefined
              }
              className={`text-left p-3 rounded-xl border transition-all duration-300 ${
                isSelected
                  ? 'shadow-sm ring-1 ring-inset'
                  : 'border-beige-300 bg-beige-50 hover:bg-beige-100'
              }`}
            >
              <WireframeSvg
                type={card.themeId}
                accent={theme.cssVars['--doc-primary']}
                active={isSelected}
              />
              <p className="text-xs font-semibold text-navy-900 mt-2 truncate">
                {card.title}
              </p>
              <p className="text-[11px] text-beige-600 truncate">
                {card.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {activeSpec && activeTheme && (
        <div
          style={{
            backgroundColor: activeTheme.cssVars['--doc-soft'],
            borderColor: activeTheme.cssVars['--doc-border'],
          }}
          className="p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 transition-colors duration-300"
        >
          <div className="space-y-1">
            <p className="text-xs font-semibold text-navy-900">
              {activeSpec.title} auto-redacts:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {activeSpec.redactedFields.map((f) => (
                <span
                  key={f}
                  style={{
                    backgroundColor: activeTheme.cssVars['--doc-chip-bg'],
                    color: activeTheme.cssVars['--doc-chip-text'],
                  }}
                  className="px-2 py-0.5 rounded-md text-[11px] font-medium"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onDirectUpload(activeSpec.themeId)}
            style={{ backgroundColor: activeTheme.cssVars['--doc-primary'] }}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-white flex items-center space-x-1.5 hover:opacity-95 transition"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Select {activeSpec.title}</span>
          </button>
        </div>
      )}
    </div>
  );
};
