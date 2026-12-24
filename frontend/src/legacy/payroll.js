// O'qituvchilar ish haqi React'ga ko'chirildi: pages/Finance/pages/Salaries. Eski importlar (groups.js) uchun bir xil nomlar.
import { createElement } from 'react';
import { mountReact } from '@/shared/lib/mountReact';
import { PayrollPanel, TariffPanel, AuditPanel } from '@/pages/Finance';
export { QUAL, FORMULA, monthLabel, canPayroll, salaryCats, catName } from '@/pages/Finance';

export const payrollPanel = (root, redraw) => mountReact(root, createElement(PayrollPanel, { redraw }));
export const tariffPanel = (root, redraw) => mountReact(root, createElement(TariffPanel, { redraw }));
export const auditPanel = root => mountReact(root, createElement(AuditPanel));
