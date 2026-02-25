'use client';

import React, { useState, useCallback, useRef } from 'react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { UploadCloud, FileText, Download, Trash2, Archive, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { formatBytes } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';

type PDFFile = {
  id: string;
  file: File;
  originalSize: number;
  compressedSize?: number;
  compressedBlob?: Blob;
  status: 'pending' | 'compressing' | 'ready' | 'error';
  error?: string;
};

export default function PDFCompressor() {
  const [files, setFiles] = useState<PDFFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (pdfFile: PDFFile) => {
    setFiles(prev => prev.map(f => f.id === pdfFile.id ? { ...f, status: 'compressing' } : f));
    
    try {
      const arrayBuffer = await pdfFile.file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      
      // Save the PDF with useObjectStreams to potentially reduce size
      const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
      
      const compressedBlob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      
      setFiles(prev => prev.map(f => f.id === pdfFile.id ? {
        ...f,
        status: 'ready',
        compressedSize: compressedBlob.size,
        compressedBlob
      } : f));
    } catch (error: any) {
      setFiles(prev => prev.map(f => f.id === pdfFile.id ? {
        ...f,
        status: 'error',
        error: error.message || 'Error al comprimir'
      } : f));
    }
  };

  const handleFilesAdded = useCallback((newFiles: File[]) => {
    const validFiles = newFiles.filter(f => f.type === 'application/pdf');
    
    const newPDFFiles: PDFFile[] = validFiles.map(file => ({
      id: Math.random().toString(36).substring(7),
      file,
      originalSize: file.size,
      status: 'pending'
    }));

    setFiles(prev => [...prev, ...newPDFFiles]);

    // Process each file
    newPDFFiles.forEach(file => {
      // Small delay to allow UI to update before heavy processing
      setTimeout(() => processFile(file), 100);
    });
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesAdded(Array.from(e.dataTransfer.files));
    }
  }, [handleFilesAdded]);

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFilesAdded(Array.from(e.target.files));
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const downloadFile = (file: PDFFile) => {
    if (!file.compressedBlob) return;
    const url = URL.createObjectURL(file.compressedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `comprimido_${file.file.name}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadAllZip = async () => {
    const readyFiles = files.filter(f => f.status === 'ready' && f.compressedBlob);
    if (readyFiles.length === 0) return;

    const zip = new JSZip();
    readyFiles.forEach(f => {
      zip.file(`comprimido_${f.file.name}`, f.compressedBlob!);
    });

    const content = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pdfs_comprimidos.zip';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const readyCount = files.filter(f => f.status === 'ready').length;
  const totalOriginalSize = files.reduce((acc, f) => acc + f.originalSize, 0);
  const totalCompressedSize = files.reduce((acc, f) => acc + (f.compressedSize || f.originalSize), 0);
  const totalSaved = totalOriginalSize - totalCompressedSize;
  const savedPercentage = totalOriginalSize > 0 ? Math.round((totalSaved / totalOriginalSize) * 100) : 0;

  return (
    <div className="w-full space-y-8">
      <div 
        className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-colors duration-200 ease-in-out ${
          isDragging ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
        }`}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        <input 
          type="file" 
          multiple 
          accept=".pdf" 
          className="hidden" 
          ref={fileInputRef}
          onChange={onFileInputChange}
        />
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="p-4 bg-white rounded-full shadow-sm ring-1 ring-slate-900/5">
            <UploadCloud className="w-8 h-8 text-indigo-500" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Sube tus archivos PDF</h3>
            <p className="text-sm text-slate-500 mt-1">Arrastra y suelta tus archivos aquí, o haz clic para seleccionar</p>
          </div>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
          >
            Seleccionar PDFs
          </button>
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-900">Archivos ({files.length})</h2>
            {readyCount > 1 && (
              <button 
                onClick={downloadAllZip}
                className="flex items-center space-x-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors text-sm font-medium"
              >
                <Archive className="w-4 h-4" />
                <span>Descargar Todos (ZIP)</span>
              </button>
            )}
          </div>

          {files.length > 0 && readyCount === files.length && totalSaved > 0 && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-emerald-900">Compresión completada</p>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    Has ahorrado {formatBytes(totalSaved)} ({savedPercentage}%) en total.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <AnimatePresence>
              {files.map(file => {
                const isReady = file.status === 'ready';
                const isCompressing = file.status === 'compressing' || file.status === 'pending';
                const isError = file.status === 'error';
                
                const savedBytes = isReady && file.compressedSize ? file.originalSize - file.compressedSize : 0;
                const savedPercent = isReady && file.compressedSize ? Math.round((savedBytes / file.originalSize) * 100) : 0;
                
                // Sometimes pdf-lib might increase the size slightly if the original was already highly optimized.
                const isLarger = savedBytes < 0;

                return (
                  <motion.div 
                    key={file.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200 shadow-sm"
                  >
                    <div className="flex items-center space-x-4 flex-1 min-w-0">
                      <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{file.file.name}</p>
                        <div className="flex items-center space-x-2 mt-1 text-xs text-slate-500">
                          <span>{formatBytes(file.originalSize)}</span>
                          
                          {isReady && (
                            <>
                              <span>→</span>
                              <span className={isLarger ? 'text-amber-600 font-medium' : 'text-emerald-600 font-medium'}>
                                {formatBytes(file.compressedSize!)}
                              </span>
                              {!isLarger && savedPercent > 0 && (
                                <span className="text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md font-medium">
                                  -{savedPercent}%
                                </span>
                              )}
                              {isLarger && (
                                <span className="text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-md font-medium">
                                  Ya optimizado
                                </span>
                              )}
                            </>
                          )}
                          
                          {isCompressing && (
                            <>
                              <span>→</span>
                              <span className="flex items-center space-x-1 text-indigo-500">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>Calculando...</span>
                              </span>
                            </>
                          )}
                          
                          {isError && (
                            <>
                              <span>→</span>
                              <span className="flex items-center space-x-1 text-red-500">
                                <AlertCircle className="w-3 h-3" />
                                <span>Error</span>
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 ml-4 shrink-0">
                      {isReady && (
                        <button
                          onClick={() => downloadFile(file)}
                          className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Descargar"
                        >
                          <Download className="w-5 h-5" />
                        </button>
                      )}
                      <button
                        onClick={() => removeFile(file.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
