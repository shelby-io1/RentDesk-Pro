import React, { useState, useEffect } from 'react';
import { X, Download, ZoomIn, ZoomOut, RotateCw, FileText, Image as ImageIcon } from 'lucide-react';

interface DocPreviewModalProps {
  doc: { label: string; url: string };
  onClose: () => void;
}

export function DocPreviewModal({ doc, onClose }: DocPreviewModalProps) {
  const isImage = doc.url.startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(doc.url);
  const isPdf = doc.url.includes('pdf') || doc.url.startsWith('data:application/pdf');

  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [imageLoaded, setImageLoaded] = useState(false);

  const getFileName = () => {
    let extension = '.png';
    if (isPdf) extension = '.pdf';
    return (doc.label || 'document').replace(/[^a-z0-9]/gi, '_').toLowerCase() + extension;
  };

  const handleDownload = () => {
    const fileName = getFileName();
    if (window.javaBridge && window.javaBridge.saveFile) {
      window.javaBridge.saveFile(fileName, doc.url);
    } else {
      const a = document.createElement('a');
      a.href = doc.url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  // If document is NOT Image and NOT PDF, trigger download and close
  useEffect(() => {
    if (!isImage && !isPdf) {
      handleDownload();
      onClose();
    }
  }, [isImage, isPdf]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  if (!isImage && !isPdf) {
    return null;
  }

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[300] flex flex-col justify-between animate-in fade-in duration-200">
      {/* Top Navigation Bar */}
      <header className="flex justify-between items-center px-6 py-3.5 bg-slate-900 border-b border-slate-800 text-white shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 rounded-xl">
            {isImage ? <ImageIcon size={20} /> : <FileText size={20} />}
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-wide">{doc.label || 'Document Viewer'}</h3>
            <span className="text-[11px] font-medium text-slate-400">
              {isImage ? 'Image Document' : 'PDF Document'}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {isImage && (
            <div className="flex items-center gap-1 mr-3 bg-slate-800/80 p-1 rounded-xl border border-slate-700">
              <button
                onClick={handleZoomOut}
                title="Zoom Out"
                className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
              >
                <ZoomOut size={16} />
              </button>
              <span className="text-xs font-mono font-bold px-2 text-slate-300">{Math.round(zoom * 100)}%</span>
              <button
                onClick={handleZoomIn}
                title="Zoom In"
                className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
              >
                <ZoomIn size={16} />
              </button>
              <button
                onClick={handleRotate}
                title="Rotate 90°"
                className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors ml-1"
              >
                <RotateCw size={16} />
              </button>
            </div>
          )}

          <button
            onClick={handleDownload}
            title="Download Document"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all hover:scale-105 active:scale-95 shadow-md shadow-indigo-600/30"
          >
            <Download size={15} />
            <span>Download</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 ml-1 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>
      </header>

      {/* Standard Viewer Area */}
      <main className="flex-grow flex items-center justify-center p-4 overflow-hidden relative">
        {isImage ? (
          <div className="w-full h-full flex items-center justify-center overflow-auto">
            {!imageLoaded && (
              <div className="absolute flex flex-col items-center gap-3">
                <div className="w-9 h-9 border-3 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                <span className="text-xs text-slate-400 font-medium">Opening image...</span>
              </div>
            )}
            <img
              src={doc.url}
              alt={doc.label}
              onLoad={() => setImageLoaded(true)}
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
              className={`max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
            />
          </div>
        ) : (
          <div className="w-full max-w-6xl h-[86vh] bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden flex flex-col">
            <object
              data={doc.url}
              type="application/pdf"
              className="w-full h-full border-0 bg-slate-900"
            >
              <embed src={doc.url} type="application/pdf" className="w-full h-full border-0" />
            </object>
          </div>
        )}
      </main>
    </div>
  );
}
