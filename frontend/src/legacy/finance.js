// Moliya bo'limi React'ga ko'chirildi: pages/Finance. Eski nomlar (sahifa funksiyalari va yordamchilar) shu yerdan ham olinadi.
import { reactPage } from '@/shared/lib/reactPage';
import * as F from '@/pages/Finance';
export { kassaBalances, ONLINE, bonusModal } from '@/pages/Finance';

export const financeDash = reactPage(F.FinanceDashboard);
export const contractDash = reactPage(F.ContractsDashboard);
export const onlinePayments = reactPage(F.OnlinePayments);
export const kassa = reactPage(F.Kassa);
export const payments = reactPage(F.Payments);
export const incomes = reactPage(F.Incomes);
export const expenses = reactPage(F.Expenses);
export const salaries = reactPage(F.Salaries);
export const debtors = reactPage(F.Debtors);
export const kpi = reactPage(F.Kpi);
export const bonusFine = reactPage(F.BonusFine);
