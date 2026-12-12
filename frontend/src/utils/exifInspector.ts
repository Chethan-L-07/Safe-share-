export interface ExifGpsCoords {
  lat: number;
  lng: number;
}

export interface ExifMetadataReport {
  hasMetadata: boolean;
  hasGps: boolean;
  gpsCoords?: ExifGpsCoords;
  deviceModel?: string;
  capturedAt?: string;
  rawTagsFound: string[];
}

const TYPE_SIZES: Record<number, number> = {
  1: 1, // BYTE
  2: 1, // ASCII
  3: 2, // SHORT
  4: 4, // LONG
  5: 8, // RATIONAL
  7: 1, // UNDEFINED
  9: 4, // SLONG
  10: 8, // SRATIONAL
};

function readAscii(view: DataView, start: number, length: number): string {
  const end = Math.min(view.byteLength, start + length);
  let out = '';
  for (let i = start; i < end; i++) {
    const code = view.getUint8(i);
    if (code === 0) break;
    if (code >= 32 && code <= 126) {
      out += String.fromCharCode(code);
    }
  }
  return out.trim();
}

function getValueOffset(
  view: DataView,
  tiffStart: number,
  entryOffset: number,
  type: number,
  count: number,
  littleEndian: boolean
): number | null {
  const unitSize = TYPE_SIZES[type];
  if (!unitSize || count <= 0) return null;
  const totalBytes = unitSize * count;
  if (totalBytes <= 4) {
    return entryOffset + 8;
  }
  if (entryOffset + 12 > view.byteLength) return null;
  const relOffset = view.getUint32(entryOffset + 8, littleEndian);
  const absOffset = tiffStart + relOffset;
  if (absOffset < tiffStart || absOffset + totalBytes > view.byteLength) {
    return null;
  }
  return absOffset;
}

function readRational(
  view: DataView,
  offset: number,
  littleEndian: boolean
): number | null {
  if (offset + 8 > view.byteLength) return null;
  const num = view.getUint32(offset, littleEndian);
  const den = view.getUint32(offset + 4, littleEndian);
  if (den === 0) return null;
  return num / den;
}

interface ParsedIfdResult {
  tags: Array<{
    tag: number;
    type: number;
    count: number;
    valueOffset: number | null;
    entryOffset: number;
  }>;
}

function readIfdEntries(
  view: DataView,
  tiffStart: number,
  ifdRelOffset: number,
  littleEndian: boolean,
  visited: Set<number>
): ParsedIfdResult | null {
  const absIfd = tiffStart + ifdRelOffset;
  if (
    ifdRelOffset <= 0 ||
    absIfd < tiffStart ||
    absIfd + 2 > view.byteLength ||
    visited.has(absIfd)
  ) {
    return null;
  }
  visited.add(absIfd);

  const count = view.getUint16(absIfd, littleEndian);
  if (count > 512) return null;

  const tags: ParsedIfdResult['tags'] = [];
  for (let i = 0; i < count; i++) {
    const entryOffset = absIfd + 2 + i * 12;
    if (entryOffset + 12 > view.byteLength) break;
    const tag = view.getUint16(entryOffset, littleEndian);
    const type = view.getUint16(entryOffset + 2, littleEndian);
    const valCount = view.getUint32(entryOffset + 4, littleEndian);
    const valueOffset = getValueOffset(
      view,
      tiffStart,
      entryOffset,
      type,
      valCount,
      littleEndian
    );
    tags.push({ tag, type, count: valCount, valueOffset, entryOffset });
  }
  return { tags };
}

export async function inspectImageMetadata(file: Blob): Promise<ExifMetadataReport> {
  void file;
  void readAscii;
  void readRational;
  void readIfdEntries;
  return { hasMetadata: false, hasGps: false, rawTagsFound: [] };
}
