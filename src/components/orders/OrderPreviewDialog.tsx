import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '../common/useDialogFocus';
import { detectPreviewType, useProtectedFile } from '../common/useProtectedFile';
import { DOCX_MIME_TYPE } from '../../services/documentPreparation';
import type { DraftSettings } from '../../services/orderService';

type PrintSettings = Pick<DraftSettings, 'orderName' | 'paperSize' | 'orientation' | 'printColorMode' | 'copies' | 'paymentMethod'>;

export interface OrderPreview<Fields extends PrintSettings = PrintSettings> {
  fields: Fields;
  shopName: string;
  fileName: string;
  file: File | null;
  storedFileUrl?: string;
  pageCount: number;
  estimatedTotal: number | null;
}

interface OrderPreviewDialogProps {
  preview: OrderPreview;
  onBack: () => void;
  onConfirm: () => void;
}

function useLocalPreview(file: File | null) {
  const [loaded, setLoaded] = useState<{ file: File; url: string | null } | null>(null);
  useEffect(() => {
    if (!file || file.type === DOCX_MIME_TYPE) return;
    let disposed = false;
    let url: string | null = null;
    const load = async () => {
      // Verify the contents before exposing a local blob to a preview frame.
      const type = detectPreviewType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
      if (disposed) return;
      if (type === file.type) url = URL.createObjectURL(file);
      setLoaded({ file, url });
    };
    void load().catch(() => {
      if (!disposed) setLoaded({ file, url: null });
    });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);
  return loaded?.file === file ? loaded : null;
}

export function OrderPreviewDialog({ preview, onBack, onConfirm }: OrderPreviewDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const confirming = useRef(false);
  const { fields, file, fileName, storedFileUrl, shopName, pageCount, estimatedTotal } = preview;
  const docx = file?.type === DOCX_MIME_TYPE;
  const local = useLocalPreview(file);
  const stored = useProtectedFile(file ? null : storedFileUrl);
  const url = file ? local?.url : stored.status === 'ready' ? stored.objectUrl : undefined;
  const isImage = file ? file.type.startsWith('image/') : stored.status === 'ready' && stored.kind === 'image';
  const storedUnavailable = !file && (!storedFileUrl || stored.status === 'failed');
  const ready = Boolean(docx || url);
  useDialogFocus(dialogRef, true, onBack);

  const confirm = () => {
    if (!ready || confirming.current) return;
    confirming.current = true;
    onConfirm();
  };

  const settings = [
    ['Print shop', shopName],
    ['Order name', fields.orderName.trim()],
    ['Paper size', fields.paperSize === 'SHORT' ? 'Short (Letter)' : fields.paperSize === 'LONG' ? 'Long (Legal)' : fields.paperSize],
    ['Orientation', fields.orientation === 'LANDSCAPE' ? 'Landscape' : 'Portrait'],
    ['Color mode', fields.printColorMode === 'COLOR' ? 'Color' : 'Black & white'],
    ['Copies', fields.copies],
    ['Pages per copy', docx ? 'Calculated after conversion' : pageCount],
    ['Payment method', fields.paymentMethod === 'CASH_ON_PICKUP' ? 'Cash on pickup' : 'GCash'],
  ];

  return createPortal(
    <div className="fixed inset-0 z-[160] flex items-center justify-center bg-black/55 p-2 sm:p-5">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-preview-heading"
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-5xl flex-col overflow-hidden border border-carbon-gray-100 bg-white text-carbon-gray-100 shadow-2xl sm:max-h-[calc(100dvh-2.5rem)]"
      >
        <header className="shrink-0 border-t-4 border-carbon-blue-60 bg-carbon-gray-100 px-4 py-3 text-white sm:px-5">
          <h2 id="order-preview-heading" className="text-xl font-black">
            Preview order
          </h2>
        </header>
        <div className="grid min-h-0 gap-4 overflow-y-auto overscroll-contain p-4 sm:p-5 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section aria-labelledby="order-preview-file" className="min-w-0">
            <h3 id="order-preview-file" className="text-sm font-bold">Print file</h3>
            <p className="mt-1 [overflow-wrap:anywhere]">{fileName}</p>
            {docx ? (
              <p className="mt-3 border border-gray-300 bg-carbon-gray-10 p-4 text-sm">
                Your DOCX will be converted to PDF and counted when you submit.
              </p>
            ) : url ? (
              <div className="mt-3">
                <div className="h-[min(40dvh,22rem)] border border-gray-300 bg-carbon-gray-10">
                  {isImage ? (
                    <img src={url} alt={`Preview of ${fileName}`} className="h-full w-full object-contain" />
                  ) : (
                    <iframe src={url} title={`Preview of ${fileName}`} tabIndex={-1} className="pointer-events-none h-full w-full border-0" />
                  )}
                </div>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center text-sm font-bold text-carbon-blue-60 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-carbon-blue-60"
                >
                  {isImage ? 'Open image' : 'Open PDF'} (new tab)
                </a>
              </div>
            ) : local?.url === null ? (
              <p role="alert" className="mt-3 border-l-4 border-red-600 bg-red-50 p-3 text-sm">
                This file could not be previewed. Go back and choose the file again.
              </p>
            ) : storedUnavailable ? (
              <p role="alert" className="mt-3 border-l-4 border-red-600 bg-red-50 p-3 text-sm">
                The saved file could not be loaded. Reopen this draft to refresh the preview, or select a replacement file.
              </p>
            ) : (
              <p role="status" className="mt-3 border border-gray-300 bg-carbon-gray-10 p-4 text-sm">Loading file preview…</p>
            )}
          </section>
          <section aria-label="Order details" className="min-w-0 border border-gray-300 p-4">
            <dl className="space-y-2 text-sm">
              {settings.map(([label, value]) => (
                <div key={label} className="grid grid-cols-2 gap-3">
                  <dt className="text-gray-600">{label}</dt>
                  <dd className="font-semibold [overflow-wrap:anywhere]">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 border-t border-gray-300 pt-3">
              <p className="text-sm font-bold">Estimated total</p>
              <p className="mt-1 text-lg font-black">
                {docx ? 'Calculated after conversion' : estimatedTotal === null ? 'Calculated on submission' : `₱${estimatedTotal.toFixed(2)}`}
              </p>
            </div>
          </section>
        </div>
        <footer className="shrink-0 border-t border-gray-300 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
          <p className="text-sm font-semibold" id="order-preview-lock">Your print file and payment method are locked after submission.</p>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={onBack}
              data-autofocus
              className="min-h-11 grow border border-carbon-gray-100 px-4 text-sm font-bold hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-carbon-blue-60 sm:grow-0"
            >
              Back to edit
            </button>
            <button
              type="button"
              disabled={!ready}
              aria-describedby="order-preview-lock"
              onClick={confirm}
              className="min-h-11 grow bg-carbon-blue-60 px-4 text-sm font-bold text-white hover:bg-carbon-blue-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-carbon-blue-60 disabled:opacity-50 sm:grow-0"
            >
              Confirm &amp; submit
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
