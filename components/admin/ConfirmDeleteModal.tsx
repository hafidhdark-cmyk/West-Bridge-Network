'use client';

import React, { useEffect } from 'react';
import { Trash2, X, Loader2, AlertTriangle } from 'lucide-react';

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  itemHeadline?: string;
  itemCategory?: string;
  description: string;
  confirmLabel?: string;
  isBusy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmDeleteModal({
  open,
  title,
  itemHeadline,
  itemCategory,
  description,
  confirmLabel = 'Delete Permanently',
  isBusy = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isBusy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#0B1120]/65 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      onClick={() => {
        if (!isBusy) onCancel();
      }}
    >
      <div
        className="w-full max-w-md bg-white border border-stone-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Crimson Accent Rule */}
        <div className="h-1 w-full bg-[#C81E1E]" />

        <div className="p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center flex-shrink-0 text-[#C81E1E]">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <span className="font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C81E1E]">
                  Confirm Action
                </span>
                <h3
                  id="confirm-delete-title"
                  className="text-lg font-bold text-[#0B1120] font-editorial-heading leading-tight"
                >
                  {title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={onCancel}
              disabled={isBusy}
              className="p-1.5 text-stone-400 hover:text-[#0B1120] hover:bg-stone-100 rounded-lg transition-colors disabled:opacity-40"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Story Preview Callout */}
          {itemHeadline && (
            <div className="bg-[#F7F5F0] border border-stone-200/90 rounded-xl p-3.5 space-y-1">
              {itemCategory && (
                <span className="inline-block font-editorial-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#1D4ED8]">
                  {itemCategory}
                </span>
              )}
              <p className="text-xs font-bold text-[#0B1120] font-editorial-heading line-clamp-2 leading-snug">
                &ldquo;{itemHeadline}&rdquo;
              </p>
            </div>
          )}

          <p className="text-xs text-stone-600 leading-relaxed">{description}</p>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={onCancel}
              disabled={isBusy}
              className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#0B1120] font-bold text-xs transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isBusy}
              className="px-4 py-2.5 rounded-xl bg-[#C81E1E] hover:bg-red-700 text-white font-bold text-xs transition-colors inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50"
            >
              {isBusy ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Removing...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{confirmLabel}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
