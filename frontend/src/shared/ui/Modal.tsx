// Modal oyna (eski modal() bilan bir xil): fon ustiga, «×» va fonni bosish yopadi, «Saqlash» bosilganda onOk ishlaydi;
// onOk xato tashlasa — xabari bildirishnomada chiqadi, oyna ochiq qoladi. openDialog() — oynani istalgan joydan ochadi.
import { useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { toast } from '../legacy';
import { Button, type ButtonVariant } from './Button';

type Size = 'sm' | 'md' | 'lg';
const widths: Record<Size, string> = { sm: 'max-w-modal-sm', md: 'max-w-modal', lg: 'max-w-modal-lg' };

export interface ModalProps {
  title: ReactNode;
  size?: Size;
  children: ReactNode;
  onClose: () => void;
  // false qaytarsa — oyna yopilmaydi
  onOk?: () => unknown | Promise<unknown>;
  okText?: string;
  cancelText?: string;
  footer?: boolean;
  extra?: ReactNode;
  // berilsa — ikkinchi tugma oynani yopmaydi, shu amalni bajaradi (masalan, «Excel», «Yuklab olish»)
  onCancel?: () => void;
  // tasdiq tugmasi ko'rinishi; okDisabled — bosilsa hech narsa bo'lmaydi (ko'rinishi o'zgarmaydi, eski modal kabi)
  okVariant?: ButtonVariant;
  okDisabled?: boolean;
}

export function Modal({ title, size = 'md', children, onClose, onOk, okText = 'Saqlash', cancelText = 'Bekor qilish', footer = true, extra, onCancel, okVariant = 'primary', okDisabled = false }: ModalProps) {
  const [busy, setBusy] = useState(false);
  const ok = async () => {
    if (okDisabled) return;
    setBusy(true);
    try {
      const r = await onOk?.();
      if (r !== false) onClose();
    } catch (e) {
      toast((e as Error).message, 'err');
    }
    setBusy(false);
  };
  return (
    <div
      className="fixed inset-0 z-100 flex items-start justify-center overflow-y-auto bg-overlay px-4 py-10"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className={`w-full rounded-modal bg-white shadow-modal ${widths[size]}`} role="dialog" aria-modal="true">
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="m-0 text-heading text-head">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Yopish" className="cursor-pointer border-none bg-transparent text-close leading-none text-faint">
            &times;
          </button>
        </header>
        <div className="px-5 py-4.5">{children}</div>
        {footer && (
          <footer className="flex justify-end gap-2 border-t border-line px-5 py-3.5">
            {extra}
            <Button onClick={onCancel || onClose}>{cancelText}</Button>
            <Button variant={okVariant} disabled={busy} aria-disabled={okDisabled || undefined} data-ok onClick={ok}>{okText}</Button>
          </footer>
        )}
      </div>
    </div>
  );
}

// Oynani React daraxtidan tashqarida ochish (eski sahifalardan ham chaqirish mumkin).
// render(close) — oynaning o'zini qaytaradi; close() chaqirilganda oyna olib tashlanadi.
export function openDialog(render: (close: () => void) => ReactNode): () => void {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const close = () => { root.unmount(); host.remove(); };
  root.render(render(close));
  return close;
}

// «Tasdiqlang» oynasi (eski confirmBox)
export function confirmDialog(message: ReactNode, onYes: () => unknown | Promise<unknown>, okText = 'Ha') {
  openDialog(close => (
    <Modal title="Tasdiqlang" size="sm" okText={okText} onClose={close} onOk={onYes}>
      <p className="m-0">{message}</p>
    </Modal>
  ));
}
