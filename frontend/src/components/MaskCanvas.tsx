import React, { useRef, useState, useEffect, useCallback } from 'react';
import { BoundingBox, DetectedField } from '../types';
import { Plus, Trash2, Eye, EyeOff } from 'lucide-react';

interface MaskCanvasProps {
  imageUrl: string;
  maskedPreviewUrl?: string | null;
  fields: DetectedField[];
  selectedFieldId: string | null;
  onSelectField: (id: string) => void;
  onUpdateBox: (id: string, bbox: BoundingBox) => void;
  onRemoveBox: (id: string) => void;
  onAddManualBox: (bbox: BoundingBox) => void;
  onBoxCommit?: () => void;
  initialShowMaskedPreview?: boolean;
  editable?: boolean;
}

type DragMode =
  | { type: 'none' }
  | { type: 'draw'; startX: number; startY: number; curX: number; curY: number }
  | { type: 'move'; id: string; startX: number; startY: number; origBox: BoundingBox }
  | {
      type: 'resize';
      id: string;
      handle: 'nw' | 'ne' | 'sw' | 'se';
      startX: number;
      startY: number;
      origBox: BoundingBox;
    };

export const MaskCanvas: React.FC<MaskCanvasProps> = ({
  imageUrl,
  maskedPreviewUrl,
  fields,
  selectedFieldId,
  onSelectField,
  onUpdateBox,
  onRemoveBox,
  onAddManualBox,
  onBoxCommit,
  initialShowMaskedPreview = false,
  editable = true,
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const didMutateRef = useRef(false);
  const [naturalDim, setNaturalDim] = useState({ w: 1, h: 1 });
  const [renderedDim, setRenderedDim] = useState({ w: 1, h: 1 });
  const [isDrawMode, setIsDrawMode] = useState(false);
  const [showMaskedPreview, setShowMaskedPreview] = useState(initialShowMaskedPreview);
  const [drag, setDrag] = useState<DragMode>({ type: 'none' });

  const syncDimensions = useCallback(() => {
    if (!imgRef.current) return;
    setNaturalDim({
      w: imgRef.current.naturalWidth || 1,
      h: imgRef.current.naturalHeight || 1,
    });
    setRenderedDim({
      w: imgRef.current.clientWidth || 1,
      h: imgRef.current.clientHeight || 1,
    });
  }, []);

  useEffect(() => {
    syncDimensions();
    const el = imgRef.current;
    if (!el) return;
    const obs = new ResizeObserver(syncDimensions);
    obs.observe(el);
    return () => obs.disconnect();
  }, [syncDimensions, imageUrl, showMaskedPreview]);

  const scaleX = renderedDim.w / naturalDim.w;
  const scaleY = renderedDim.h / naturalDim.h;

  const getPointerInRendered = (clientX: number, clientY: number) => {
    if (!imgRef.current) return { x: 0, y: 0 };
    const rect = imgRef.current.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(clientX - rect.left, rect.width)),
      y: Math.max(0, Math.min(clientY - rect.top, rect.height)),
    };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editable || !isDrawMode) return;
    didMutateRef.current = false;
    const pt = getPointerInRendered(e.clientX, e.clientY);
    setDrag({ type: 'draw', startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (drag.type === 'none') return;
    const pt = getPointerInRendered(e.clientX, e.clientY);

    if (drag.type === 'draw') {
      setDrag({ ...drag, curX: pt.x, curY: pt.y });
      return;
    }

    const dxNat = (pt.x - drag.startX) / scaleX;
    const dyNat = (pt.y - drag.startY) / scaleY;
    if (Math.abs(dxNat) >= 1 || Math.abs(dyNat) >= 1) {
      didMutateRef.current = true;
    }

    if (drag.type === 'move') {
      const nextX = Math.max(0, Math.min(naturalDim.w - drag.origBox.width, drag.origBox.x + dxNat));
      const nextY = Math.max(0, Math.min(naturalDim.h - drag.origBox.height, drag.origBox.y + dyNat));
      onUpdateBox(drag.id, {
        ...drag.origBox,
        x: Math.round(nextX),
        y: Math.round(nextY),
      });
    } else if (drag.type === 'resize') {
      const b = drag.origBox;
      let x = b.x;
      let y = b.y;
      let w = b.width;
      let h = b.height;
      const minSize = 12;

      if (drag.handle.includes('e')) {
        w = Math.max(minSize, Math.min(naturalDim.w - b.x, b.width + dxNat));
      }
      if (drag.handle.includes('s')) {
        h = Math.max(minSize, Math.min(naturalDim.h - b.y, b.height + dyNat));
      }
      if (drag.handle.includes('w')) {
        const clampedDx = Math.min(dxNat, b.width - minSize);
        x = Math.max(0, b.x + clampedDx);
        w = b.width - (x - b.x);
      }
      if (drag.handle.includes('n')) {
        const clampedDy = Math.min(dyNat, b.height - minSize);
        y = Math.max(0, b.y + clampedDy);
        h = b.height - (y - b.y);
      }

      onUpdateBox(drag.id, {
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(w),
        height: Math.round(h),
      });
    }
  };

  const handleMouseUp = () => {
    let added = false;
    if (drag.type === 'draw') {
      const left = Math.min(drag.startX, drag.curX);
      const top = Math.min(drag.startY, drag.curY);
      const width = Math.abs(drag.curX - drag.startX);
      const height = Math.abs(drag.curY - drag.startY);

      if (width > 10 && height > 10) {
        onAddManualBox({
          x: Math.round(left / scaleX),
          y: Math.round(top / scaleY),
          width: Math.round(width / scaleX),
          height: Math.round(height / scaleY),
        });
        added = true;
      }
      setIsDrawMode(false);
    }
    const mutated = added || ((drag.type === 'move' || drag.type === 'resize') && didMutateRef.current);
    didMutateRef.current = false;
    setDrag({ type: 'none' });
    if (mutated) {
      onBoxCommit?.();
    }
  };

  const drawPreview =
    drag.type === 'draw'
      ? {
          left: Math.min(drag.startX, drag.curX),
          top: Math.min(drag.startY, drag.curY),
          width: Math.abs(drag.curX - drag.startX),
          height: Math.abs(drag.curY - drag.startY),
        }
      : null;

  const activeSrc = showMaskedPreview && maskedPreviewUrl ? maskedPreviewUrl : imageUrl;

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-beige-50 border border-beige-300 rounded-xl px-4 py-2.5 shadow-sm">
        <span className="text-xs font-medium text-beige-700">
          {naturalDim.w} × {naturalDim.h} px · {fields.length} regions
        </span>

        <div className="flex items-center space-x-2">
          {maskedPreviewUrl && (
            <button
              type="button"
              onClick={() => setShowMaskedPreview((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center space-x-1.5 transition ${
                showMaskedPreview
                  ? 'bg-navy-900 text-beige-50 border-navy-900'
                  : 'bg-beige-100 text-beige-800 border-beige-300 hover:bg-beige-200'
              }`}
            >
              {showMaskedPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showMaskedPreview ? 'Show original' : 'Preview masked'}</span>
            </button>
          )}

          {editable && (
            <button
              type="button"
              onClick={() => {
                setShowMaskedPreview(false);
                setIsDrawMode((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center space-x-1.5 transition ${
                isDrawMode
                  ? 'bg-navy-900 text-beige-50 border-navy-900'
                  : 'bg-beige-100 text-navy-900 border-beige-300 hover:bg-beige-200'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isDrawMode ? 'Drag on image to draw box' : 'Draw manual box'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Document Image & Overlay Boxes */}
      <div
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`relative bg-beige-200/70 border border-beige-300 rounded-xl p-4 flex justify-center overflow-hidden select-none ${
          isDrawMode ? 'cursor-crosshair' : 'cursor-default'
        }`}
      >
        <div className="relative inline-block">
          <img
            ref={imgRef}
            src={activeSrc}
            alt="Document preview"
            onLoad={syncDimensions}
            className="block max-h-[560px] w-auto object-contain rounded border border-beige-300 bg-white pointer-events-none select-none"
          />

          {/* Manual drawing preview */}
          {drawPreview && (
            <div
              style={{
                left: `${drawPreview.left}px`,
                top: `${drawPreview.top}px`,
                width: `${drawPreview.width}px`,
                height: `${drawPreview.height}px`,
              }}
              className="absolute border-2 border-dashed border-navy-900 bg-navy-900/15 pointer-events-none z-30"
            />
          )}

          {/* Field bounding boxes (hidden when inspecting final masked preview) */}
          {!showMaskedPreview &&
            fields.map((field) => {
              const rx = field.bbox.x * scaleX;
              const ry = field.bbox.y * scaleY;
              const rw = field.bbox.width * scaleX;
              const rh = field.bbox.height * scaleY;
              const isSelected = field.id === selectedFieldId;

              return (
                <div
                  key={field.id}
                  onMouseDown={(e) => {
                    if (isDrawMode) return;
                    e.stopPropagation();
                    onSelectField(field.id);
                    if (!editable) return;
                    didMutateRef.current = false;
                    const pt = getPointerInRendered(e.clientX, e.clientY);
                    setDrag({
                      type: 'move',
                      id: field.id,
                      startX: pt.x,
                      startY: pt.y,
                      origBox: { ...field.bbox },
                    });
                  }}
                  style={{
                    left: `${rx}px`,
                    top: `${ry}px`,
                    width: `${rw}px`,
                    height: `${rh}px`,
                  }}
                  className={`absolute border-2 rounded-sm transition-colors ${
                    isSelected
                      ? 'border-navy-900 bg-navy-900/15 z-20'
                      : field.masked
                      ? 'border-navy-600/80 bg-navy-600/10 hover:bg-navy-600/20 z-10'
                      : 'border-slate-400 border-dashed bg-slate-200/20 z-10'
                  } ${editable && !isDrawMode ? 'cursor-move' : 'cursor-pointer'}`}
                >
                  {/* Field Pill */}
                  <div
                    className={`absolute -top-6 left-0 px-2 py-0.5 rounded text-[11px] font-medium whitespace-nowrap flex items-center space-x-1 shadow-sm ${
                      isSelected
                        ? 'bg-navy-900 text-white'
                        : 'bg-slate-800 text-white'
                    }`}
                  >
                    <span>{field.category}</span>
                    {editable && isSelected && (
                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveBox(field.id);
                        }}
                        className="ml-1 text-slate-300 hover:text-white"
                        title="Remove box"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Resize Corner Handles when Selected & Editable */}
                  {editable && isSelected && (
                    <>
                      {(['nw', 'ne', 'sw', 'se'] as const).map((handle) => {
                        const posClasses =
                          handle === 'nw'
                            ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                            : handle === 'ne'
                            ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                            : handle === 'sw'
                            ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                            : '-bottom-1.5 -right-1.5 cursor-nwse-resize';

                        return (
                          <div
                            key={handle}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              didMutateRef.current = false;
                              const pt = getPointerInRendered(e.clientX, e.clientY);
                              setDrag({
                                type: 'resize',
                                id: field.id,
                                handle,
                                startX: pt.x,
                                startY: pt.y,
                                origBox: { ...field.bbox },
                              });
                            }}
                            className={`absolute w-3 h-3 bg-white border-2 border-navy-900 rounded-sm ${posClasses}`}
                          />
                        );
                      })}
                    </>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
