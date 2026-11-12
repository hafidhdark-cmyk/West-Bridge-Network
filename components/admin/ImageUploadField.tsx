'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Loader2, Upload } from 'lucide-react';
import { compressImageFile } from '@/lib/mediaUpload';

interface ImageUploadFieldProps {
  buttonLabel: string;
  buttonClassName: string;
  urlPlaceholder: string;
  value: string;
  previewAlt: string;
  onChange: (value: string) => void;
  onBusyChange?: (busy: boolean) => void;
}

export default function ImageUploadField({
  buttonLabel,
  buttonClassName,
  urlPlaceholder,
  value,
  previewAlt,
  onChange,
  onBusyChange,
}: ImageUploadFieldProps) {
  const [isCompressing, setIsCompressing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    onBusyChange?.(true);
    try {
      const compressed = await compressImageFile(file, 800, 0.6);
      onChange(compressed);
    } catch (err) {
      console.error('Image compression failed:', err);
    } finally {
      setIsCompressing(false);
      onBusyChange?.(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <label
          className={`cursor-pointer text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2 shadow-sm ${buttonClassName}`}
        >
          {isCompressing ? (
            <Loader2 className="w-4 h-4 animate-spin text-white" />
          ) : (
            <Upload className="w-4 h-4 text-white" />
          )}
          <span>{isCompressing ? 'Optimizing Photo...' : buttonLabel}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            disabled={isCompressing}
          />
        </label>
        <span className="text-[10px] text-slate-400 font-bold uppercase">or URL</span>
      </div>

      <input
        type="url"
        placeholder={urlPlaceholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
      />

      {value && (
        <div className="relative w-full h-40 rounded-xl overflow-hidden border border-slate-300 mt-2">
          <Image src={value} alt={previewAlt} fill className="object-cover" />
          <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-900/80 text-[10px] font-bold text-white">
            WBN Auto-Badge Enabled
          </div>
        </div>
      )}
    </div>
  );
}
