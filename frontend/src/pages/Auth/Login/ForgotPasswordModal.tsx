// «Parolni unutdingizmi?» — parolni faqat CEO tiklaydi
import { Modal } from '@/components/common/Modal';

export function ForgotPasswordModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Parolni tiklash" size="sm" okText="Tushunarli" cancelText="Yopish" onClose={onClose} onOk={() => true}>
      <p className="mt-0">Xavfsizlik uchun parolni faqat <b>Super admin</b> tiklaydi.</p>
      <p>Super adminga murojaat qiling: u <b>Sozlamalar → Xodimlar</b> (yoki <b>O'qituvchilar</b>) bo'limida sizga yangi parol qo'yib beradi.</p>
    </Modal>
  );
}
