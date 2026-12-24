// «SMS jo'natish» oynasi: tanlangan o'quvchi / lid / guruh a'zolariga xabar (shablondan yoki qo'lda).
// Lidlar, Talabalar, Guruhlar, Qarzdorlik va O'qituvchi kartasidan ochiladi (eski sahifalardan ham chaqiriladi).
import { useId, useState } from 'react';
import { by, save, store } from '@/services/store';
import { toast } from '@/components/common/toast';
import type { SmsTemplate } from '@/utils/types';
import { Select, TextArea } from '@/components/common/form/controls';
import { Modal, openDialog } from '@/components/common/Modal';

export interface SmsTarget {
  fullname?: string;
  name?: string;
  phone?: string;
}

// Kirill harfi bo'lsa bitta SMS — 70 belgi, aks holda 160
const counter = (text: string) => {
  const n = text.length;
  const per = /[а-яё]/i.test(text) ? 70 : 160;
  return `${n} belgi · ${Math.ceil(n / per) || 0} SMS`;
};

const labelClass = 'mb-1 block text-field font-medium text-subtle';

function SmsSendModal({ targets, bot, onClose }: { targets: SmsTarget[]; bot: boolean; onClose: () => void }) {
  const id = useId();
  const [tplId, setTplId] = useState('');
  const [text, setText] = useState('');

  const pickTemplate = (v: string) => {
    setTplId(v);
    setText(by<SmsTemplate>('smsTemplates', v)?.text ?? '');
  };

  const submit = async () => {
    const msg = text.trim();
    if (!msg) throw new Error('Xabar matnini kiriting');
    for (const t of targets) await save('smsLog', { to: t.fullname || t.name, phone: t.phone, text: msg, date: new Date().toISOString(), status: 'Yuborildi' });
    toast(`${targets.length} ta SMS navbatga qo'yildi`, 'ok');
  };

  return (
    <Modal title="SMS jo'natish" okText="Yuborish" onClose={onClose} onOk={submit}>
      <div className="space-y-3">
        <div className="text-muted">Qabul qiluvchilar: <b>{targets.length}</b> ta</div>
        <div>
          <label htmlFor={id + 't'} className={labelClass}>Shablon</label>
          <Select
            id={id + 't'}
            className="w-full"
            autoFocus
            placeholder="Shablonsiz"
            options={store.data.smsTemplates.map(t => ({ value: t.id, label: t.name }))}
            value={tplId}
            onChange={e => pickTemplate(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor={id + 'x'} className={labelClass}>Xabar matni</label>
          <TextArea id={id + 'x'} className="w-full" rows={4} value={text} onChange={e => setText(e.target.value)} />
          <small className="text-muted">{counter(text)}</small>
        </div>
        {bot && <label><input type="checkbox" /> Botga ham yuborilsin</label>}
      </div>
    </Modal>
  );
}

// Istalgan joydan (eski sahifalardan ham) ochish
export function smsModal(targets: SmsTarget[], { bot = false }: { bot?: boolean } = {}) {
  openDialog(close => <SmsSendModal targets={targets} bot={bot} onClose={close} />);
}
