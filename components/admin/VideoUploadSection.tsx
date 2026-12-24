'use client';

import React, { useState } from 'react';
import { Loader2, Upload, Video, X } from 'lucide-react';
import { readVideoFileAsDataUrl } from '@/lib/mediaUpload';
import { OFFICIAL_X_URL } from '@/lib/siteConfig';

interface VideoUploadSectionProps {
  videoUrl: string;
  xPostUrl: string;
  autoVideoCue?: boolean;
  onVideoUrlChange: (url: string) => void;
  onXPostUrlChange: (url: string) => void;
  onAutoVideoCueChange?: (checked: boolean) => void;
  onBusyChange?: (busy: boolean) => void;
}

export default function VideoUploadSection({
  videoUrl,
  xPostUrl,
  autoVideoCue = true,
  onVideoUrlChange,
  onXPostUrlChange,
  onAutoVideoCueChange,
  onBusyChange,
}: VideoUploadSectionProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [fileMeta, setFileMeta] = useState<{ name: string; size: string } | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    onBusyChange?.(true);
    try {
      const { dataUrl, name, sizeLabel } = await readVideoFileAsDataUrl(file, 12);
      onVideoUrlChange(dataUrl);
      setFileMeta({ name, size: sizeLabel });
    } catch (err: any) {
      alert(err?.message || 'Failed to read video file.');
      e.target.value = '';
    } finally {
      setIsUploading(false);
      onBusyChange?.(false);
    }
  };

  return (
    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-extrabold text-wbn-navy uppercase tracking-wider flex items-center gap-1.5">
          <Video className="w-4 h-4 text-purple-600" />
          <span>Video at End of Article (Strictly Optional)</span>
        </label>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Strictly optional: If you leave this blank, no video box will appear at all. Upload a video clip from your device or paste a URL. The video plays once; any replay attempt redirects the reader to your official X (Twitter) post/profile.
      </p>

      <div className="space-y-3 pt-1">
        <div className="flex items-center gap-3">
          <label className="cursor-pointer bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2 shadow-sm">
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <Upload className="w-4 h-4 text-white" />
            )}
            <span>{isUploading ? 'Attaching Video...' : 'Upload Video from Device'}</span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/ogg,video/quicktime,video/*"
              onChange={handleFileChange}
              className="hidden"
              disabled={isUploading}
            />
          </label>
          <span className="text-[10px] text-slate-400 font-bold uppercase">or URL</span>
        </div>

        <input
          type="url"
          placeholder="Or paste video URL (https://...)"
          value={videoUrl.startsWith('data:') ? '' : videoUrl}
          onChange={(e) => {
            onVideoUrlChange(e.target.value);
            setFileMeta(null);
          }}
          className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
        />

        {videoUrl && (
          <div className="p-3.5 bg-purple-50 border border-purple-200 rounded-xl space-y-2.5 animate-fade-in">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-bold text-purple-950">
                <Video className="w-4 h-4 text-purple-600 flex-shrink-0" />
                <span className="truncate max-w-[200px] sm:max-w-xs">
                  {videoUrl.startsWith('data:') && fileMeta ? fileMeta.name : 'Attached Video Report'}
                </span>
                {videoUrl.startsWith('data:') && fileMeta && (
                  <span className="text-[10px] bg-purple-200 text-purple-900 px-2 py-0.5 rounded-md font-mono font-bold">
                    {fileMeta.size}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  onVideoUrlChange('');
                  setFileMeta(null);
                }}
                className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>

            <div className="relative rounded-xl overflow-hidden bg-black max-h-56 aspect-video flex items-center justify-center border border-purple-200 shadow-inner">
              <video src={videoUrl} controls playsInline className="w-full h-full object-contain" />
            </div>

            {onAutoVideoCueChange && (
              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoVideoCue}
                  onChange={(e) => onAutoVideoCueChange(e.target.checked)}
                  className="w-3.5 h-3.5 text-purple-700 rounded focus:ring-purple-600"
                />
                <span className="text-[11px] font-semibold text-purple-950">
                  Auto-add &ldquo;Watch the video down below.&rdquo; to the final paragraph if missing
                </span>
              </label>
            )}
          </div>
        )}

        <div className="space-y-1 pt-1">
          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Specific X (Twitter) Post URL for Replay (Optional)
          </label>
          <input
            type="url"
            placeholder="https://x.com/WestBridgeNet/status/..."
            value={xPostUrl}
            onChange={(e) => onXPostUrlChange(e.target.value)}
            className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
          />
          <span className="text-[10px] text-slate-400 block">
            Defaults to {OFFICIAL_X_URL} if left blank.
          </span>
        </div>
      </div>
    </div>
  );
}
