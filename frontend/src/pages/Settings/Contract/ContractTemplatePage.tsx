// Texnik bo'lim → Shartnoma shabloni: qog'ozdagi namunani yuklash, o'zgaruvchilar ro'yxati, shablon matni (HTML) va namuna ko'rish
import { useRef, useState } from 'react';
import { DEFAULT_TEMPLATE, PLACEHOLDERS, contractSettings, printContract } from '@/pages/Finance/Contracts';
import { save, store } from '@/services/store';
import { todayISO } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import { useRefresh } from '@/hooks/useRefresh';
import { Tag } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Icon } from '@/components/common/Icon';
import { PageHead } from '@/components/common/PageHead';

const savedTemplate = () => contractSettings().contractTemplate || DEFAULT_TEMPLATE;

export function ContractTemplatePage() {
  const refresh = useRefresh();
  const [text, setText] = useState(savedTemplate);
  const ta = useRef<HTMLTextAreaElement>(null);
  const f = contractSettings().contractFile;

  // fayl o'zgarganda sahifa qayta chiziladi (eski sahifa kabi matn saqlangan holatiga qaytadi)
  const redraw = () => { setText(savedTemplate()); refresh(); };

  const insert = (k: string) => {
    const el = ta.current!;
    const p = el.selectionStart;
    setText(el.value.slice(0, p) + k + el.value.slice(el.selectionEnd));
    el.focus();
  };
  const saveTemplate = async () => { await save('settings', { ...contractSettings(), contractTemplate: text }); toast('Shablon saqlandi', 'ok'); };
  const preview = () => {
    const D = store.data;
    const demo = { number: 'NAMUNA-1', date: todayISO(), studentId: D.students?.[0]?.id, groupId: D.groups[0]?.id, baseAmount: 12000000, discount: '10', amount: 10800000 };
    const st = contractSettings(), old = st.contractTemplate;
    st.contractTemplate = text;
    printContract(demo);
    st.contractTemplate = old;
  };
  const upload = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 4e6) return toast("Fayl 4 MB dan katta bo'lmasin", 'err');
    const r = new FileReader();
    r.onload = async () => { await save('settings', { ...contractSettings(), contractFile: { name: file.name, type: file.type, data: r.result } }); toast('Namuna yuklandi', 'ok'); redraw(); };
    r.readAsDataURL(file);
  };
  const removeFile = async () => { await save('settings', { ...contractSettings(), contractFile: null }); redraw(); };

  return (
    <>
      <PageHead title="Shartnoma shabloni">
        <Button icon="eye" onClick={preview}>Namuna ko'rish</Button>
        <Button variant="primary" onClick={saveTemplate}>Saqlash</Button>
      </PageHead>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(var(--spacing-contract-col),1fr))] gap-3.5">
        <div className="space-y-3">
          <Card>
            <h4 className="m-0">1. Shartnoma namunasini yuklash (rasm yoki PDF)</h4>
            <p className="text-body text-muted">Qog'ozdagi shartnomaning rasmi yoki PDF faylini yuklang. U shu yerda saqlanadi, shablon matni shunga qarab tuziladi.</p>
            <label className="m-0 flex min-h-file cursor-pointer items-center gap-2.5 rounded-control border border-dashed border-file-line bg-soft px-3 py-2.5 text-subtle hover:border-primary hover:bg-primary-l">
              <Icon name="upload" className="size-5 shrink-0 text-primary" />
              <span className="flex flex-col gap-0.5">
                <b className="text-body text-control">Fayl tanlash</b>
                <small className="text-tiny text-hint">PDF, JPG yoki PNG</small>
              </span>
              <input type="file" accept="image/*,application/pdf" className="hidden" onChange={e => upload(e.target.files?.[0])} />
            </label>
            {f && (
              <div className="mt-2.5">
                <b>{f.name}</b>{' '}
                <Button size="sm" className="text-bad!" onClick={removeFile}>O'chirish</Button>
                <div className="mt-2 overflow-hidden rounded-control border border-line">
                  {f.type === 'application/pdf' ? <embed src={f.data} type="application/pdf" className="h-contract-file w-full" /> : <img src={f.data} className="w-full" />}
                </div>
              </div>
            )}
          </Card>
          <Card>
            <h4 className="m-0">O'zgaruvchilar</h4>
            <p className="text-field text-muted">Matnda shu belgilar o'quvchi ma'lumoti bilan almashtiriladi:</p>
            <div className="flex flex-wrap gap-1.5">
              {PLACEHOLDERS.map(([k, l]) => (
                <Tag key={k} title={l} className="cursor-pointer" onClick={() => insert(k)}>
                  {`${k} `}<small className="text-muted">{l}</small>
                </Tag>
              ))}
            </div>
          </Card>
        </div>
        <Card>
          <h4 className="m-0">2. Shartnoma matni (HTML)</h4>
          <textarea
            ref={ta}
            rows={26}
            className="w-full max-w-full rounded-control border border-input-line bg-white px-2.5 py-2 font-code text-field text-control outline-none focus:border-primary focus:shadow-focus"
            value={text}
            onChange={e => setText(e.target.value)}
          />{' '}
          <Button size="sm" className="mt-2" onClick={() => setText(DEFAULT_TEMPLATE)}>Standart matnga qaytarish</Button>
        </Card>
      </div>
    </>
  );
}
