import React, { useState } from 'react';
import {
  MapPin,
  ShieldCheck,
  Camera,
  Info,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ExifMetadataReport } from '../utils/exifInspector';

interface MetadataPrivacyBadgeProps {
  report: ExifMetadataReport | null;
  strippedOnExport?: boolean;
  className?: string;
}

export const MetadataPrivacyBadge: React.FC<MetadataPrivacyBadgeProps> = ({
  report,
  strippedOnExport = false,
  className = '',
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!report) return null;

  if (!report.hasMetadata) {
    return (
      <div
        className={`bg-beige-50 rounded-xl border border-beige-300 shadow-sm px-4 py-3 text-left ${className}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Clean File — No Hidden EXIF/GPS Metadata</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 text-xs font-medium text-beige-700 hover:text-navy-900 transition"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Details</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {expanded && (
          <p className="mt-2.5 pt-2.5 border-t border-beige-200 text-xs text-beige-700">
            Client-side binary inspection checked for JPEG EXIF APP1 (0xFFE1), PNG eXIf chunks, GPS coordinates, and camera tags. None were found.
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`bg-beige-50 rounded-xl border border-beige-300 shadow-sm px-4 py-3 text-left ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <Info className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Hidden Photo Metadata Detected</span>
          </span>

          {report.hasGps && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-beige-100 text-navy-900 border border-beige-300">
              <MapPin className="w-3 h-3 text-amber-700" />
              <span>
                {report.gpsCoords
                  ? `GPS: ${report.gpsCoords.lat.toFixed(4)}, ${report.gpsCoords.lng.toFixed(4)}`
                  : 'GPS Location'}
              </span>
            </span>
          )}

          {report.deviceModel && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-beige-100 text-navy-900 border border-beige-300">
              <Camera className="w-3 h-3 text-navy-800" />
              <span>{report.deviceModel}</span>
            </span>
          )}

          {report.capturedAt && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-beige-100 text-navy-900 border border-beige-300">
              <Clock className="w-3 h-3 text-navy-800" />
              <span>{report.capturedAt}</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1 text-xs font-medium text-navy-900 hover:text-navy-950 px-2 py-1 rounded-lg hover:bg-beige-200/70 transition"
        >
          <span>{expanded ? 'Hide tags' : `Inspect (${report.rawTagsFound.length})`}</span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        {strippedOnExport ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-800 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>EXIF &amp; GPS metadata stripped on exported PNG.</span>
          </span>
        ) : (
          <p className="text-beige-700 italic">
            Will be automatically stripped on safe export.
          </p>
        )}
      </div>

      {expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-beige-200 space-y-2 text-xs">
          {report.gpsCoords && (
            <p className="text-navy-900">
              <span className="font-semibold">Embedded GPS Coordinates:</span>{' '}
              <span className="font-mono">
                {report.gpsCoords.lat}, {report.gpsCoords.lng}
              </span>
            </p>
          )}
          {report.deviceModel && (
            <p className="text-navy-900">
              <span className="font-semibold">Camera / Device:</span> {report.deviceModel}
            </p>
          )}
          {report.capturedAt && (
            <p className="text-navy-900">
              <span className="font-semibold">Original Timestamp:</span>{' '}
              <span className="font-mono">{report.capturedAt}</span>
            </p>
          )}
          {report.rawTagsFound.length > 0 && (
            <div>
              <p className="font-semibold text-navy-900 mb-1">Detected Metadata Tags:</p>
              <div className="flex flex-wrap gap-1.5">
                {report.rawTagsFound.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded bg-beige-200/80 text-navy-950 border border-beige-300 font-mono text-[11px]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
