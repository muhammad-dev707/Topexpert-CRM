// Moliya bo'limi: har bir menyu bandi o'z papkasida (pages/<Nomi>/<Nomi>.tsx)
export { FinanceDashboard } from './FinanceDashboard/FinanceDashboard';
export { ContractsDashboard } from './ContractsDashboard/ContractsDashboard';
export { OnlinePayments } from './OnlinePayments/OnlinePayments';
export { Kassa } from './Kassa/Kassa';
export { Payments } from './Payments/Payments';
export { Incomes } from './Incomes/Incomes';
export { Expenses } from './Expenses/Expenses';
export { Salaries } from './Salaries/Salaries';
export { Debtors } from './Debtors/Debtors';
export { Kpi } from './Kpi/Kpi';
export { BonusFine } from './BonusFine/BonusFine';
// Boshqa bo'limlar ishlatadigan yordamchilar
export { kassaBalances, ONLINE } from './finance.logic';
export { bonusModal } from './BonusFine/components/BonusModal';
export { QUAL, FORMULA, monthLabel, canPayroll, salaryCats, catName } from './Salaries/payroll.logic';
export { PayrollPanel } from './Salaries/components/PayrollPanel';
export { TariffPanel } from './Salaries/components/TariffPanel';
export { AuditPanel } from './Salaries/components/AuditPanel';
