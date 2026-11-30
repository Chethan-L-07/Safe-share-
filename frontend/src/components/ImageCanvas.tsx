import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Finding, BoundingBox } from '../types';
import { PlusCircle, Crosshair, ZoomIn, ZoomOut, RotateCcw, ScanLine } from 'lucide-react';

interface ImageCanvasProps {
  imageUrl: string;
  findings: Finding[];
  selectedFindingId?: string | null;
  onSelectFinding?: (findingId: string) => void;
  onDeleteFinding?: (findingId: string) => void;
  onAddFinding?: (newBox: BoundingBox, category?: string) => void;
  showBoxes?: boolean;
}

export const ImageCanvas: React.FC<ImageCanvasProps> = ({
  imageUrl,
  findings,
  selectedFindingId,
  onSelectFinding,
  onAddFinding,
  showBoxes = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [naturalDim, setNaturalDim] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [renderedDim, setRenderedDim] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  
  // Zoom & Pan state
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [showLaserScan, setShowLaserScan] = useState<boolean>(false);

  // Custom bounding box drawing state
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [currentPoint, setCurrentPoint] = useState<{ x: number; y: number } | null>(null);

  const updateDimensions = useCallback(() => {
    if (imgRef.current) {
      const nw = imgRef.current.naturalWidth || 1;
      const nh = imgRef.current.naturalHeight || 1;
      const rw = imgRef.current.clientWidth || 1;
      const rh = imgRef.current.clientHeight || 1;
      setNaturalDim({ w: nw, h: nh });
      setRenderedDim({ w: rw, h: rh });
    }
  }, []);

  const handleImageLoad = () => {
    updateDimensions();
  };

  useEffect(() => {
    updateDimensions();
    const imgEl = imgRef.current;
    if (!imgEl) return;

    const resizeObserver = new ResizeObserver(() => {
      updateDimensions();
    });
    resizeObserver.observe(imgEl);

    return () => {
      resizeObserver.disconnect();
    };
  }, [updateDimensions, imageUrl]);

  const scaleX = renderedDim.w / naturalDim.w;
  const scaleY = renderedDim.h / naturalDim.h;

  const getRiskBoxClasses = (risk: string, isSelected: boolean) => {
    if (isSelected) {
      return 'border-[#1ED760] bg-[#1DB954]/25 ring-2 ring-[#1ED760]/80 shadow-[0_0_20px_rgba(29,185,84,0.5)] z-20';
    }
    switch (risk) {
      case 'CRITICAL':
        return 'border-red-500/90 bg-red-500/20 hover:bg-red-500/30 shadow-[0_0_12px_rgba(239,68,68,0.25)]';
      case 'HIGH':
        return 'border-rose-400/90 bg-rose-500/20 hover:bg-rose-500/30 shadow-[0_0_10px_rgba(244,63,94,0.25)]';
      case 'MEDIUM':
        return 'border-amber-400/90 bg-amber-500/20 hover:bg-amber-500/30 shadow-[0_0_8px_rgba(245,158,11,0.25)]';
      default:
        return 'border-[#1ED760]/90 bg-[#1DB954]/20 hover:bg-[#1DB954]/30';
    }
  };

  // Drawing Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawingMode || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width)) / zoomLevel;
    const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height)) / zoomLevel;

    setIsMouseDown(true);
    setStartPoint({ x, y });
    setCurrentPoint({ x, y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawingMode || !isMouseDown || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width)) / zoomLevel;
    const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height)) / zoomLevel;

    setCurrentPoint({ x, y });
  };

  const handleMouseUp = () => {
    if (!isDrawingMode || !isMouseDown || !startPoint || !currentPoint) {
      setIsMouseDown(false);
      return;
    }

    const rw = Math.abs(currentPoint.x - startPoint.x);
    const rh = Math.abs(currentPoint.y - startPoint.y);
    const rx = Math.min(startPoint.x, currentPoint.x);
    const ry = Math.min(startPoint.y, currentPoint.y);

    setIsMouseDown(false);
    setStartPoint(null);
    setCurrentPoint(null);

    // Only add if box is at least 12x12 rendered pixels
    if (rw >= 12 && rh >= 12 && onAddFinding) {
      const naturalX = Math.round(rx / scaleX);
      const naturalY = Math.round(ry / scaleY);
      const naturalW = Math.round(rw / scaleX);
      const naturalH = Math.round(rh / scaleY);

      onAddFinding({
        x: Math.max(0, naturalX),
        y: Math.max(0, naturalY),
        width: Math.min(naturalDim.w - naturalX, naturalW),
        height: Math.min(naturalDim.h - naturalY, naturalH),
      }, 'custom_redaction');
    }
  };

  // Compute live drawing preview box
  const previewBox = isMouseDown && startPoint && currentPoint ? {
    left: Math.min(startPoint.x, currentPoint.x),
    top: Math.min(startPoint.y, currentPoint.y),
    width: Math.abs(currentPoint.x - startPoint.x),
    height: Math.abs(currentPoint.y - startPoint.y),
  } : null;

  return (
    <div className="flex flex-col items-center space-y-3 w-full">
      {/* Top HUD Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs shadow-sm gap-2">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 text-[#169c46] font-mono text-[11px]">
            <Crosshair className="w-3.5 h-3.5" />
            <span className="font-semibold text-slate-900">INSPECTION CANVAS</span>
          </div>
          <span className="text-slate-300">&bull;</span>
          <span className="text-[10px] text-slate-500 font-mono">
            {naturalDim.w} &times; {naturalDim.h} px
          </span>
          <span className="text-slate-300">&bull;</span>
          <span className="text-[10px] text-[#169c46] font-mono bg-[#1DB954]/10 px-2 py-0.5 rounded-full border border-[#1DB954]/20">
            {findings.length} REGIONS
          </span>
        </div>

        <div className="flex items-center space-x-2">
          {/* Zoom Controls */}
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-full border border-slate-200">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(2.0, z + 0.25))}
              className="p-1 hover:text-slate-900 text-slate-500 transition rounded-full hover:bg-slate-200"
              title="Zoom In"
              aria-label="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-mono text-slate-700 px-1 font-semibold">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(0.75, z - 0.25))}
              className="p-1 hover:text-slate-900 text-slate-500 transition rounded-full hover:bg-slate-200"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel(1.0)}
              className="p-1 hover:text-slate-900 text-slate-500 transition rounded-full hover:bg-slate-200"
              title="Reset Zoom"
              aria-label="Reset Zoom"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          {/* Laser Scan Animation Toggle */}
          <button
            type="button"
            onClick={() => setShowLaserScan(!showLaserScan)}
            className={`px-3 py-1 rounded-full text-[11px] font-mono flex items-center space-x-1.5 transition border ${
              showLaserScan
                ? 'bg-[#1DB954]/15 text-[#169c46] border-[#1DB954]/30 shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
            }`}
            title="Toggle Laser Scan Line"
          >
            <ScanLine className={`w-3 h-3 ${showLaserScan ? 'text-[#169c46]' : 'text-slate-500'}`} />
            <span className="hidden sm:inline">Laser Scan</span>
          </button>

          {/* Add Custom Region Drawing Button */}
          {onAddFinding && (
            <button
              type="button"
              onClick={() => setIsDrawingMode(!isDrawingMode)}
              className={`px-3.5 py-1 rounded-full font-bold text-[11px] flex items-center space-x-1.5 transition border ${
                isDrawingMode
                  ? 'bg-[#1DB954] text-black border-[#1ED760] shadow-lg shadow-[#1DB954]/30 animate-pulse'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{isDrawingMode ? 'Drawing (Click & Drag)' : '+ Draw Region'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Canvas Container with Light Matrix Backdrop */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        className={`relative inline-block max-w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl select-none transition-all ${
          isDrawingMode ? 'cursor-crosshair ring-2 ring-[#1DB954]/40' : 'cursor-default'
        }`}
        style={{
          backgroundImage: 'radial-gradient(rgba(0, 0, 0, 0.05) 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
        role="region"
        aria-label="Image scan canvas with interactive privacy detection overlays"
      >
        <div
          style={{
            transform: `scale(${zoomLevel})`,
            transformOrigin: 'top center',
            transition: 'transform 0.15s ease-out',
          }}
          className="relative inline-block"
        >
          <img
            ref={imgRef}
            src={imageUrl}
            alt="Target photograph under privacy risk analysis"
            onLoad={handleImageLoad}
            className="block max-h-[580px] w-auto object-contain mx-auto pointer-events-none select-none rounded-lg"
          />

          {/* Laser Scanning Line Animation */}
          {showLaserScan && (
            <div className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#1ED760] to-transparent shadow-[0_0_15px_#1ED760] animate-laser pointer-events-none z-30" />
          )}

          {/* Live Drawing Preview Box */}
          {previewBox && (
            <div
              style={{
                left: `${previewBox.left}px`,
                top: `${previewBox.top}px`,
                width: `${previewBox.width}px`,
                height: `${previewBox.height}px`,
              }}
              className="absolute border-2 border-dashed border-[#1ED760] bg-[#1DB954]/25 z-30 pointer-events-none shadow-[0_0_15px_rgba(29,185,84,0.6)]"
            >
              <div className="absolute -top-6 left-0 bg-[#1DB954] text-black font-bold text-[9px] font-mono px-2 py-0.5 rounded shadow">
                {Math.round(previewBox.width / scaleX)} &times; {Math.round(previewBox.height / scaleY)}px
              </div>
            </div>
          )}

          {/* Render Detected Sensitive Findings */}
          {showBoxes &&
            findings.map((finding) => {
              const rx = finding.bbox.x * scaleX;
              const ry = finding.bbox.y * scaleY;
              const rw = finding.bbox.width * scaleX;
              const rh = finding.bbox.height * scaleY;
              const isSelected = selectedFindingId === finding.finding_id;

              return (
                <div
                  key={finding.finding_id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectFinding?.(finding.finding_id);
                  }}
                  style={{
                    left: `${rx}px`,
                    top: `${ry}px`,
                    width: `${rw}px`,
                    height: `${rh}px`,
                  }}
                  className={`absolute border-2 rounded transition-all duration-150 cursor-pointer ${getRiskBoxClasses(
                    finding.risk_level,
                    isSelected
                  )}`}
                  title={`${finding.sub_category || finding.category}: ${finding.ocr_text_reference || ''} (${finding.risk_level} Risk)`}
                >
                  {/* Category Pill Tag displaying exact field name and token preview */}
                  <span
                    className={`absolute -top-5 left-0 px-2 py-0.5 text-[9px] font-mono font-bold uppercase rounded shadow-sm whitespace-nowrap z-10 flex items-center space-x-1.5 ${
                      isSelected
                        ? 'bg-[#1DB954] text-black shadow-md shadow-[#1DB954]/40 ring-1 ring-[#1ED760]'
                        : finding.risk_level === 'CRITICAL'
                        ? 'bg-red-700 text-white'
                        : finding.risk_level === 'HIGH'
                        ? 'bg-rose-700 text-white'
                        : 'bg-slate-800 text-white border border-slate-700'
                    }`}
                  >
                    <span>{finding.sub_category || finding.category.replace(/_/g, ' ')}</span>
                    {finding.ocr_text_reference && finding.ocr_text_reference !== finding.sub_category && (
                      <span className="opacity-80 font-normal max-w-[120px] truncate text-[8px] pl-1 border-l border-white/20 lowercase">
                        {finding.ocr_text_reference}
                      </span>
                    )}
                  </span>

                  {/* Corner Anchors on Selected Box */}
                  {isSelected && (
                    <>
                      <div className="absolute -top-1 -left-1 w-2 h-2 bg-[#1ED760] border border-black rounded-full shadow" />
                      <div className="absolute -top-1 -right-1 w-2 h-2 bg-[#1ED760] border border-black rounded-full shadow" />
                      <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-[#1ED760] border border-black rounded-full shadow" />
                      <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-[#1ED760] border border-black rounded-full shadow" />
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
