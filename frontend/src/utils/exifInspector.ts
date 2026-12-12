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

function readGpsDms(
  view: DataView,
  offset: number,
  littleEndian: boolean
): number | null {
  const deg = readRational(view, offset, littleEndian);
  const min = readRational(view, offset + 8, littleEndian);
  const sec = readRational(view, offset + 16, littleEndian);
  if (deg === null || min === null || sec === null) return null;
  const decimal = deg + min / 60 + sec / 3600;
  return Number.isFinite(decimal) ? decimal : null;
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

function parseTiffBlock(
  view: DataView,
  tiffStart: number,
  rawTags: Set<string>
): Omit<ExifMetadataReport, 'rawTagsFound'> {
  if (tiffStart + 8 > view.byteLength) {
    return { hasMetadata: false, hasGps: false };
  }

  const byteOrder = view.getUint16(tiffStart, false);
  let littleEndian: boolean;
  if (byteOrder === 0x4949) {
    littleEndian = true;
  } else if (byteOrder === 0x4d4d) {
    littleEndian = false;
  } else {
    return { hasMetadata: false, hasGps: false };
  }

  const magic = view.getUint16(tiffStart + 2, littleEndian);
  if (magic !== 42) {
    return { hasMetadata: false, hasGps: false };
  }

  const ifd0Offset = view.getUint32(tiffStart + 4, littleEndian);
  const visited = new Set<number>();
  const ifd0 = readIfdEntries(view, tiffStart, ifd0Offset, littleEndian, visited);
  if (!ifd0) {
    return { hasMetadata: false, hasGps: false };
  }

  let make = '';
  let model = '';
  let software = '';
  let dateTime = '';
  let dateTimeOriginal = '';
  let exifIfdRelOffset: number | null = null;
  let gpsIfdRelOffset: number | null = null;

  for (const entry of ifd0.tags) {
    if (entry.valueOffset === null) continue;
    switch (entry.tag) {
      case 0x010f: {
        const val = readAscii(view, entry.valueOffset, entry.count);
        if (val) {
          make = val;
          rawTags.add('Make');
        }
        break;
      }
      case 0x0110: {
        const val = readAscii(view, entry.valueOffset, entry.count);
        if (val) {
          model = val;
          rawTags.add('Model');
        }
        break;
      }
      case 0x0131: {
        const val = readAscii(view, entry.valueOffset, entry.count);
        if (val) {
          software = val;
          rawTags.add(`Software (${val})`);
        }
        break;
      }
      case 0x0132: {
        const val = readAscii(view, entry.valueOffset, entry.count);
        if (val) {
          dateTime = val;
          rawTags.add('DateTime');
        }
        break;
      }
      case 0x8769: {
        exifIfdRelOffset = view.getUint32(entry.valueOffset, littleEndian);
        rawTags.add('ExifIFD');
        break;
      }
      case 0x8825: {
        gpsIfdRelOffset = view.getUint32(entry.valueOffset, littleEndian);
        rawTags.add('GPSIFD');
        break;
      }
      default:
        break;
    }
  }

  if (exifIfdRelOffset !== null) {
    const exifIfd = readIfdEntries(view, tiffStart, exifIfdRelOffset, littleEndian, visited);
    if (exifIfd) {
      for (const entry of exifIfd.tags) {
        if (entry.valueOffset === null) continue;
        if (entry.tag === 0x9003) {
          const val = readAscii(view, entry.valueOffset, entry.count);
          if (val) {
            dateTimeOriginal = val;
            rawTags.add('DateTimeOriginal');
          }
        } else if (entry.tag === 0x9004) {
          const val = readAscii(view, entry.valueOffset, entry.count);
          if (val && !dateTimeOriginal) {
            dateTimeOriginal = val;
          }
          if (val) rawTags.add('DateTimeDigitized');
        } else if (entry.tag === 0xa434) {
          const val = readAscii(view, entry.valueOffset, entry.count);
          if (val) rawTags.add('LensModel');
        } else if (entry.tag === 0xa431) {
          rawTags.add('BodySerialNumber');
        }
      }
    }
  }

  let latRef = 'N';
  let lngRef = 'E';
  let latVal: number | null = null;
  let lngVal: number | null = null;
  let hasGpsTag = false;

  if (gpsIfdRelOffset !== null) {
    const gpsIfd = readIfdEntries(view, tiffStart, gpsIfdRelOffset, littleEndian, visited);
    if (gpsIfd) {
      for (const entry of gpsIfd.tags) {
        if (entry.valueOffset === null) continue;
        switch (entry.tag) {
          case 0x0001: {
            const val = readAscii(view, entry.valueOffset, entry.count).toUpperCase();
            if (val === 'N' || val === 'S') {
              latRef = val;
              rawTags.add('GPSLatitudeRef');
            }
            break;
          }
          case 0x0002: {
            if (entry.count >= 3) {
              const parsed = readGpsDms(view, entry.valueOffset, littleEndian);
              if (parsed !== null) {
                latVal = parsed;
                hasGpsTag = true;
                rawTags.add('GPSLatitude');
              }
            }
            break;
          }
          case 0x0003: {
            const val = readAscii(view, entry.valueOffset, entry.count).toUpperCase();
            if (val === 'E' || val === 'W') {
              lngRef = val;
              rawTags.add('GPSLongitudeRef');
            }
            break;
          }
          case 0x0004: {
            if (entry.count >= 3) {
              const parsed = readGpsDms(view, entry.valueOffset, littleEndian);
              if (parsed !== null) {
                lngVal = parsed;
                hasGpsTag = true;
                rawTags.add('GPSLongitude');
              }
            }
            break;
          }
          case 0x0006: {
            const alt = readRational(view, entry.valueOffset, littleEndian);
            if (alt !== null) {
              hasGpsTag = true;
              rawTags.add(`GPSAltitude (${Math.round(alt)}m)`);
            }
            break;
          }
          case 0x001d: {
            const gpsDate = readAscii(view, entry.valueOffset, entry.count);
            if (gpsDate) {
              hasGpsTag = true;
              rawTags.add('GPSDateStamp');
            }
            break;
          }
          default:
            break;
        }
      }
    }
  }

  let gpsCoords: ExifGpsCoords | undefined;
  if (latVal !== null && lngVal !== null) {
    const signedLat = latRef === 'S' ? -Math.abs(latVal) : Math.abs(latVal);
    const signedLng = lngRef === 'W' ? -Math.abs(lngVal) : Math.abs(lngVal);
    if (
      signedLat >= -90 &&
      signedLat <= 90 &&
      signedLng >= -180 &&
      signedLng <= 180
    ) {
      gpsCoords = {
        lat: Number(signedLat.toFixed(6)),
        lng: Number(signedLng.toFixed(6)),
      };
    }
  }

  let deviceModel: string | undefined;
  if (make && model) {
    deviceModel = model.toLowerCase().startsWith(make.toLowerCase())
      ? model
      : `${make} ${model}`;
  } else if (model || make) {
    deviceModel = model || make;
  }

  const capturedAt = dateTimeOriginal || dateTime || undefined;
  const hasGps = Boolean(gpsCoords) || hasGpsTag;
  const hasMetadata =
    hasGps || Boolean(deviceModel) || Boolean(capturedAt) || Boolean(software) || rawTags.size > 0;

  return {
    hasMetadata,
    hasGps,
    gpsCoords,
    deviceModel,
    capturedAt,
  };
}

function parseJpeg(view: DataView): ExifMetadataReport {
  const rawTags = new Set<string>();
  let result: Omit<ExifMetadataReport, 'rawTagsFound'> = {
    hasMetadata: false,
    hasGps: false,
  };

  let offset = 2; // After 0xFFD8 SOI
  while (offset + 1 < view.byteLength) {
    if (view.getUint8(offset) !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) {
      offset += 1;
    }
    if (offset >= view.byteLength) break;

    const marker = view.getUint8(offset);
    offset += 1;

    // SOS (0xDA) or EOI (0xD9) marks end of header segments
    if (marker === 0xda || marker === 0xd9) break;
    // Standalone markers without length
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;

    if (offset + 2 > view.byteLength) break;
    const segLength = view.getUint16(offset, false);
    if (segLength < 2 || offset + segLength > view.byteLength) break;

    const payloadStart = offset + 2;
    const payloadLen = segLength - 2;

    if (marker === 0xe1) {
      // Check "Exif\0\0"
      if (
        payloadLen >= 14 &&
        view.getUint8(payloadStart) === 0x45 &&
        view.getUint8(payloadStart + 1) === 0x78 &&
        view.getUint8(payloadStart + 2) === 0x69 &&
        view.getUint8(payloadStart + 3) === 0x66 &&
        view.getUint8(payloadStart + 4) === 0x00 &&
        view.getUint8(payloadStart + 5) === 0x00
      ) {
        rawTags.add('EXIF APP1 (0xFFE1)');
        const tiffParsed = parseTiffBlock(view, payloadStart + 6, rawTags);
        result = {
          hasMetadata: result.hasMetadata || tiffParsed.hasMetadata || true,
          hasGps: result.hasGps || tiffParsed.hasGps,
          gpsCoords: result.gpsCoords || tiffParsed.gpsCoords,
          deviceModel: result.deviceModel || tiffParsed.deviceModel,
          capturedAt: result.capturedAt || tiffParsed.capturedAt,
        };
      } else if (payloadLen > 29) {
        const headerPrefix = readAscii(view, payloadStart, 29);
        if (headerPrefix.startsWith('http://ns.adobe.com/xap/')) {
          rawTags.add('XMP APP1 Metadata');
          result.hasMetadata = true;
        }
      }
    }

    offset += segLength;
  }

  return {
    ...result,
    hasMetadata: result.hasMetadata || rawTags.size > 0,
    rawTagsFound: Array.from(rawTags),
  };
}

function parsePng(view: DataView): ExifMetadataReport {
  const rawTags = new Set<string>();
  let result: Omit<ExifMetadataReport, 'rawTagsFound'> = {
    hasMetadata: false,
    hasGps: false,
  };

  let offset = 8; // After 8-byte PNG signature
  while (offset + 12 <= view.byteLength) {
    const chunkLen = view.getUint32(offset, false);
    const chunkType =
      String.fromCharCode(
        view.getUint8(offset + 4),
        view.getUint8(offset + 5),
        view.getUint8(offset + 6),
        view.getUint8(offset + 7)
      );
    const dataStart = offset + 8;
    const nextOffset = dataStart + chunkLen + 4; // +4 CRC
    if (nextOffset > view.byteLength) break;

    if (chunkType === 'eXIf' && chunkLen >= 8) {
      rawTags.add('PNG eXIf Chunk');
      const tiffParsed = parseTiffBlock(view, dataStart, rawTags);
      result = {
        hasMetadata: true,
        hasGps: result.hasGps || tiffParsed.hasGps,
        gpsCoords: result.gpsCoords || tiffParsed.gpsCoords,
        deviceModel: result.deviceModel || tiffParsed.deviceModel,
        capturedAt: result.capturedAt || tiffParsed.capturedAt,
      };
    } else if (chunkType === 'tEXt' && chunkLen > 0) {
      const textChunk = readAscii(view, dataStart, Math.min(chunkLen, 256));
      const nullIdx = textChunk.indexOf('\0');
      const key = (nullIdx >= 0 ? textChunk.slice(0, nullIdx) : textChunk).trim();
      const lowerKey = key.toLowerCase();
      if (
        lowerKey === 'software' ||
        lowerKey === 'camera' ||
        lowerKey === 'model' ||
        lowerKey === 'make' ||
        lowerKey === 'author' ||
        lowerKey === 'creation time'
      ) {
        rawTags.add(`PNG tEXt (${key})`);
        result.hasMetadata = true;
      }
    } else if (chunkType === 'IEND') {
      break;
    }

    offset = nextOffset;
  }

  return {
    ...result,
    hasMetadata: result.hasMetadata || rawTags.size > 0,
    rawTagsFound: Array.from(rawTags),
  };
}

/**
 * Inspects a File or Blob strictly in browser memory for embedded JPEG EXIF/GPS or PNG eXIf/text headers.
 */
export async function inspectImageMetadata(file: Blob): Promise<ExifMetadataReport> {
  try {
    const buffer = await file.arrayBuffer();
    if (buffer.byteLength < 8) {
      return { hasMetadata: false, hasGps: false, rawTagsFound: [] };
    }

    const view = new DataView(buffer);

    // JPEG SOI: 0xFF 0xD8
    if (view.getUint8(0) === 0xff && view.getUint8(1) === 0xd8) {
      return parseJpeg(view);
    }

    // PNG signature: 89 50 4E 47 0D 0A 1A 0A
    if (
      view.getUint8(0) === 0x89 &&
      view.getUint8(1) === 0x50 &&
      view.getUint8(2) === 0x4e &&
      view.getUint8(3) === 0x47 &&
      view.getUint8(4) === 0x0d &&
      view.getUint8(5) === 0x0a &&
      view.getUint8(6) === 0x1a &&
      view.getUint8(7) === 0x0a
    ) {
      return parsePng(view);
    }

    return { hasMetadata: false, hasGps: false, rawTagsFound: [] };
  } catch {
    return { hasMetadata: false, hasGps: false, rawTagsFound: [] };
  }
}

/**
 * Re-encodes an image (data URL, object URL, or Blob) via an offscreen HTML5 canvas
 * to guarantee all EXIF, GPS, and camera headers are stripped while preserving resolution.
 */
export async function stripImageMetadata(imageDataUrlOrBlob: string | Blob): Promise<Blob> {
  let objectUrlToRevoke: string | null = null;
  const src =
    typeof imageDataUrlOrBlob === 'string'
      ? imageDataUrlOrBlob
      : (objectUrlToRevoke = URL.createObjectURL(imageDataUrlOrBlob));

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load image for metadata stripping.'));
      el.src = src;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) {
      throw new Error('Image dimensions are invalid.');
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to export metadata-stripped PNG.'));
        }
      }, 'image/png');
    });
  } finally {
    if (objectUrlToRevoke) {
      URL.revokeObjectURL(objectUrlToRevoke);
    }
  }
}
