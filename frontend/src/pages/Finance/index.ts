// Moliya bo'limi: har bir menyu bandi o'z papkasida (pages/<Nomi>/<Nomi>.tsx)
export { FinanceDashboard } from './pages/FinanceDashboard/FinanceDashboard';
export { ContractsDashboard } from './pages/ContractsDashboard/ContractsDashboard';
export { OnlinePayments } from './pages/OnlinePayments/OnlinePayments';
export { Kassa } from './pages/Kassa/Kassa';
export { Payments } from './pages/Payments/Payments';
export { Incomes } from './pages/Incomes/Incomes';
export { Expenses } from './pages/Expenses/Expenses';
export { Salaries } from './pages/Salaries/Salaries';
export { Debtors } from './pages/Debtors/Debtors';
export { Kpi } from './pages/Kpi/Kpi';
export { BonusFine } from './pages/BonusFine/BonusFine';
// Boshqa bo'limlar ishlatadigan yordamchilar
export { kassaBalances, ONLINE } from './finance.logic';
export { bonusModal } from './pages/BonusFine/components/BonusModal';
export { QUAL, FORMULA, monthLabel, canPayroll, salaryCats, catName } from './pages/Salaries/payroll.logic';
export { PayrollPanel } from './pages/Salaries/components/PayrollPanel';
export { TariffPanel } from './pages/Salaries/components/TariffPanel';
export { AuditPanel } from './pages/Salaries/components/AuditPanel';
