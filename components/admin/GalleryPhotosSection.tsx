'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Layers, Loader2, Plus, Upload, X } from 'lucide-react';
import type { GalleryImage } from '@/lib/newsData';
import { compressImageFile } from '@/lib/mediaUpload';

interface GalleryPhotosSectionProps {
  images: GalleryImage[];
  onChange: (images: GalleryImage[]) => void;
  onBusyChange?: (busy: boolean) => void;
}

export default function GalleryPhotosSection({
  images,
  onChange,
  onBusyChange,
}: GalleryPhotosSectionProps) {
  const [compressingIdx, setCompressingIdx] = useState<number | null>(null);

  const handleAdd = () => {
    onChange([...images, { url: '', caption: '' }]);
  };

  const handleRemove = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  const handleFieldChange = (index: number, field: 'url' | 'caption', value: string) => {
    const next = [...images];
    next[index] = { ...next[index], [field]: value };
    onChange(next);
  };

  const handleFileChange = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCompressingIdx(index);
    onBusyChange?.(true);
    try {
      const compressed = await compressImageFile(file, 800, 0.6);
      handleFieldChange(index, 'url', compressed);
    } catch (err) {
      console.error('Gallery image compression failed:', err);
    } finally {
      setCompressingIdx(null);
      onBusyChange?.(false);
    }
  };

  return (
    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <label className="block text-xs font-extrabold text-wbn-navy uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-wbn-blue" />
            <span>Additional Story Photos (In Pictures / Story Gallery)</span>
          </label>
          <p className="text-[11px] text-slate-500">
            Displayed below the article text with individual editorial captions and tap-to-enlarge lightbox modal.
          </p>
        </div>
        <span className="text-xs font-bold text-slate-500 bg-white border border-slate-200 px-2 py-1 rounded-lg">
          {images.length} {images.length === 1 ? 'photo' : 'photos'}
        </span>
      </div>

      <div className="space-y-3">
        {images.map((imgItem, idx) => (
          <div key={idx} className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5 relative">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-wbn-navy">Gallery Photo #{idx + 1}</span>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                className="text-slate-400 hover:text-red-500 p-1 rounded transition-colors"
                title="Remove Photo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label className="cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 flex-shrink-0">
                {compressingIdx === idx ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(idx, e)}
                  className="hidden"
                />
              </label>

              <input
                type="url"
                placeholder="Or paste image URL (https://...)"
                value={imgItem.url}
                onChange={(e) => handleFieldChange(idx, 'url', e.target.value)}
                className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-wbn-navy focus:outline-none focus:ring-1 focus:ring-wbn-blue"
              />
            </div>

            {imgItem.url && (
              <div className="relative w-full h-28 rounded-lg overflow-hidden border border-slate-200">
                <Image src={imgItem.url} alt={`Gallery ${idx + 1}`} fill className="object-cover" />
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Photo Caption (Displayed with photo)
              </label>
              <input
                type="text"
                placeholder="e.g., Officials inspecting the newly constructed bypass road"
                value={imgItem.caption || ''}
                onChange={(e) => handleFieldChange(idx, 'caption', e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-wbn-navy focus:outline-none focus:ring-1 focus:ring-wbn-blue"
              />
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={handleAdd}
        className="w-full py-2.5 border-2 border-dashed border-slate-300 hover:border-wbn-blue hover:text-wbn-blue text-slate-600 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
      >
        <Plus className="w-4 h-4" />
        <span>+ Add Another Story Photo</span>
      </button>
    </div>
  );
}
