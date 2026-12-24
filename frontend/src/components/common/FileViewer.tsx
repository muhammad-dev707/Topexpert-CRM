// Yuklangan faylni (rasm yoki PDF) oynada ko'rsatish: { data: dataURL, name, type }.
// «Yuklab olish» faylni saqlaydi, «Yopish» — oynani yopadi (O'qituvchi hujjatlari va Sertifikatlar bilan umumiy).
import { toast } from './toast';
import { isPdfFile } from '../../utils/format';
import type { FileRef } from '../../utils/types';
import { Modal, openDialog } from './Modal';

export async function viewFile(file: FileRef | null | undefined, title: string, fallbackName = 'fayl'): Promise<void> {
  if (!file?.data) return toast('Fayl yuklanmagan', 'err');
  const isPdf = isPdfFile(file);
  // data: URL o'rniga blob: URL — brauzerlar PDFni data: orqali ochishni bloklaydi
  let url = file.data;
  try { url = URL.createObjectURL(await (await fetch(file.data)).blob()); } catch { /* data: URL qoladi */ }
  const download = () => { const a = document.createElement('a'); a.href = url; a.download = file.name || fallbackName; a.click(); };
  openDialog(close => {
    // oyna yopilganda blob URL bo'shatiladi
    const done = () => { close(); if (url.startsWith('blob:')) URL.revokeObjectURL(url); };
    return (
      <Modal title={title} size="lg" okText="Yopish" cancelText="Yuklab olish" onClose={done} onOk={() => true} onCancel={download}>
        {isPdf ? (
          <iframe src={url} title="Sertifikat" className="h-viewer w-full rounded-control border-0 bg-soft-2" />
        ) : (
          <div className="rounded-control bg-soft-2 p-2 text-center">
            <img src={url} alt="Sertifikat" className="max-h-viewer max-w-full rounded-badge object-contain" />
          </div>
        )}
      </Modal>
    );
  });
}
