// Bir o'qituvchining oylik hisoboti: fanlar bo'yicha natijalar, o'quvchilar davomati; Excel va PDF
import type { ReactNode } from 'react';
import { by } from '@/services/store';
import { money } from '@/utils/formatters';
import { exportCsv } from '@/utils/format';
import type { Teacher } from '@/utils/types';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal, openDialog } from '@/components/common/Modal';
import { FORMULA, join, monthLabel, printReport, QUAL, qualOfTeacher, reportHTML, studentCSVCols, tariffText, unitName, type Payroll, type PayrollUnit, type TeacherRow } from '../payroll.logic';

const th = 'cursor-default border-b border-line p-2.5 text-left text-label font-semibold tracking-th whitespace-nowrap text-ink uppercase';
const td = 'border-b border-row-line p-2.5 align-middle';
const num = 'text-right whitespace-nowrap';

function Table({ head, children }: { head: [string, boolean?][]; children: ReactNode }) {
  return (
    <table className="w-full border-collapse text-body">
      <thead><tr>{head.map(([l, n]) => <th key={l} className={`${th} ${n ? num : ''}`}>{l}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  );
}

const Row = ({ k, v }: { k: string; v: ReactNode }) => (
  <tr className="hover:bg-row-hover"><td className={td}>{k}</td><td className={`${td} ${num}`}>{v}</td></tr>
);

function Unit({ u }: { u: PayrollUnit }) {
  return (
    <div className="mb-2.5 rounded-card bg-card p-3 shadow-card">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <b>{`${u.groupName} — ${unitName(u)}`}</b>
        <Badge tone="pri">{u.categoryName || "fan turi yo'q"}</Badge>
        <span className="text-muted">{`${u.lessons} ta dars · tarif ${tariffText(u)}`}</span>
        <span className="flex-1"></span>
        <b>{`${money(u.amount)} so'm`}</b>
      </div>
      <Table head={[["Ko'rsatkich"], ['Natija', true]]}>
        <Row k="Jami o'quvchilar" v={u.total} />
        <Row k="Hisobga olinganlar (davomat ≥ 70%)" v={u.counted} />
        <Row k="Hisobga olinmaganlar" v={u.notCounted} />
        <Row k="Formula" v={FORMULA[u.formula || ''] || '—'} />
      </Table>
      <details className="mt-2">
        <summary className="cursor-pointer">{`O'quvchilar davomati (${u.students.length})`}</summary>
        <Table head={[['#'], ["O'quvchi"], ['Jami', true], ['Kelgan', true], ['Davomat', true], ['Hisob']]}>
          {u.students.map((s, i) => (
            <tr key={i} className="hover:bg-row-hover">
              <td className={td}>{i + 1}</td>
              <td className={td}>{s.name}</td>
              <td className={`${td} ${num}`}>{s.total}</td>
              <td className={`${td} ${num}`}>{s.present}</td>
              <td className={`${td} ${num}`}>{s.pct == null ? '—' : s.pct + '%'}</td>
              <td className={td}>{s.counted ? <Badge tone="ok">Ha</Badge> : <><Badge tone="bad">Yo'q</Badge> <small className="text-muted">{s.reason}</small></>}</td>
            </tr>
          ))}
        </Table>
      </details>
      {u.warnings.length > 0 && (
        <div className="mt-1.5 text-small text-warn">
          {u.warnings.map((w, i) => <span key={i}>{i > 0 && <br />}{`⚠ ${w}`}</span>)}
        </div>
      )}
    </div>
  );
}

function TeacherReport({ p, tr, onClose }: { p: Payroll; tr: TeacherRow; onClose: () => void }) {
  const excel = () => exportCsv(`ish-haqi-${p.month}-${tr.name}`, studentCSVCols, tr.units.flatMap(u => u.students.map(s => ({ month: p.month, u, s }))));
  const pdf = () => printReport(`Ish haqi — ${tr.name} — ${p.month}`, reportHTML(p, tr));
  const kv: [string, ReactNode][] = [
    ["O'qituvchi", <b>{tr.name}</b>],
    ['Malaka darajasi', QUAL[tr.qual] || QUAL[qualOfTeacher(by<Teacher>('teachers', tr.teacherId ?? undefined))] || '—'],
    ['Fanlar', join(tr.courses)],
    ['Guruhlar', join(tr.groups)],
    ['Oylik umumiy summa', <b className="text-heading">{`${money(tr.amount)} so'm`}</b>],
  ];
  return (
    <Modal title={`${tr.name} — ${monthLabel(p.month)}`} size="lg" okText="Yopish" cancelText="Excel" onCancel={excel} onClose={onClose} onOk={() => true} extra={<Button icon="print" onClick={pdf}>PDF</Button>}>
      <dl className="mx-0 mt-[1em] mb-3 grid grid-cols-[var(--spacing-kv)_1fr] gap-x-2.5 gap-y-1.5 text-body">
        {kv.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="m-0 text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {tr.units.map((u, i) => <Unit key={i} u={u} />)}
    </Modal>
  );
}

export function teacherReport(p: Payroll, tr: TeacherRow) {
  openDialog(close => <TeacherReport p={p} tr={tr} onClose={close} />);
}
