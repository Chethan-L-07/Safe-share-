import React from 'react';
import { MapPin, ShieldCheck, Camera, Info, Clock } from 'lucide-react';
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
  void strippedOnExport;
  if (!report) return null;

  if (!report.hasMetadata) {
    return (
      <div
        className={`bg-beige-50 rounded-xl border border-beige-300 shadow-sm px-4 py-3 text-left ${className}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Clean File — No Hidden EXIF/GPS Metadata</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-beige-50 rounded-xl border border-beige-300 shadow-sm px-4 py-3 text-left ${className}`}
    >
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

      <p className="mt-2 text-xs text-beige-700 italic">
        Will be automatically stripped on safe export.
      </p>
    </div>
  );
};
