// O'qituvchi hujjatlari (formada yuklangan diplom va sertifikat): rasm bo'lsa kichik ko'rinishi, bosilsa to'liq ochiladi
import { viewFile } from '@/components/common/FileViewer';
import { isPdfFile } from '@/utils/format';
import type { FileRef, Teacher } from '@/utils/types';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';

const DOCS = [
  { key: 'dip', label: 'Diplom', status: 'diplomaStatus', file: 'diplomaFile' },
  { key: 'cert', label: 'Sertifikat', status: 'certificateStatus', file: 'certificateFile' },
] as const;

function StatusBadge({ status, hasFile }: { status?: string; hasFile: boolean }) {
  if (status === 'Bor') return hasFile ? <Badge tone="ok">Bor</Badge> : <Badge tone="warn">Bor, fayl yuklanmagan</Badge>;
  if (status) return <Badge tone="bad">Yo'q</Badge>;
  return <Badge>Kiritilmagan</Badge>;
}

function Preview({ file, label }: { file: FileRef; label: string }) {
  if (isPdfFile(file)) return <div className="grid h-doc place-items-center rounded-control bg-soft-2 font-bold text-bad">PDF</div>;
  return <img src={file.data} alt={label} className="h-doc w-full rounded-control bg-soft-2 object-cover" />;
}

export function TeacherDocs({ teacher: t }: { teacher: Teacher }) {
  return (
    <div className="grid grid-cols-2 gap-3 max-split:grid-cols-1">
      {DOCS.map(d => {
        const f = t[d.file];
        const open = () => viewFile(f, `${d.label} — ${t.fullname}`, d.label.toLowerCase());
        return (
          <div key={d.key} className="flex min-w-0 flex-col gap-2 rounded-stat border border-line p-2.5">
            <div className="flex items-center gap-1.5">
              <b>{d.label}</b>
              <span className="flex-1" />
              <StatusBadge status={t[d.status]} hasFile={!!f?.data} />
            </div>
            {f?.data ? (
              <>
                <button type="button" title="Ko'rish" onClick={open} className="block cursor-pointer border-none bg-transparent p-0">
                  <Preview file={f} label={d.label} />
                </button>
                <small className="truncate text-muted">{f.name || ''}</small>
                <Button size="sm" icon="eye" onClick={open}>Ko'rish</Button>
              </>
            ) : (
              <div className="px-2 py-4.5 text-center text-small text-bad">Fayl yo'q</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
