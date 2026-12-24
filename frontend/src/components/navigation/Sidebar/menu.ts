// Yon menyu: tartib (sozlamalarda saqlanadi), har sahifa ikonkasi va faol bandni aniqlash
import { store } from '@/services/store';
import type { BaseRecord } from '@/utils/types';
import { NAV, type NavSection } from '../../../routes/routeTable';

export interface MenuOrder {
  sections?: string[];
  groups?: Record<string, string[]>;
  items?: Record<string, string[]>;
}
export interface MenuSettings extends BaseRecord {
  center?: string;
  menuOrder?: MenuOrder;
  menuLocked?: boolean;
}

export const menuSet = () => ((store.data.settings || [])[0] || {}) as MenuSettings;

// Har sahifaga mos ikonka (ma'lumot emas, faqat ko'rinish); topilmasa bo'lim ikonkasi qo'yiladi
const ITEM_ICONS: [RegExp, string][] = [[/^\/archive\//, 'archive'], [/\/finance\/dashboard$/, 'wallet'], [/\/finance\/sheet$/, 'list'], [/contracts-dash/, 'fileSign'], [/\/finance\/payments/, 'card'], [/\/finance\/expenses|expense-analysis/, 'receipt'], [/debtors/, 'landmark'], [/\/finance\/salaries/, 'handCoins'], [/salary-share/, 'pie'], [/\/finance\/kpi/, 'target'], [/\/finance\/bonus/, 'gift'], [/online/, 'smartphone'], [/cashflow/, 'line'], [/income-analysis|course-income/, 'chart'], [/\/reports\/discounts|discount-categories/, 'percent'], [/scores|exam-quality/, 'award'], [/\/reports\/attendance$|attendance-quality/, 'calCheck'], [/risky/, 'alert'], [/leavers/, 'userX'], [/retention/, 'refreshCcw'], [/\/reports\/exams|exam-templates/, 'clipboard'], [/\/reports\/coins|\/settings\/coins/, 'coins'], [/\/reports\/lids$/, 'chart'], [/lost-lids/, 'userX'], [/seasonal/, 'line'], [/lid-forms|forms-lid/, 'formInput'], [/teacher-rating/, 'star'], [/teacher-efficiency/, 'activity'], [/group-relevance/, 'usersRound'], [/\/reports\/sms|buy-sms/, 'send'], [/sms-templates/, 'fileText'], [/auto-sms/, 'sparkles'], [/calls/, 'phoneCall'], [/telegram|\/settings\/bot/, 'bot'], [/student-app/, 'smartphone'], [/suggestions|feedback/, 'messages'], [/worker-activity/, 'activity'], [/worker-time|worker-attendance/, 'calClock'], [/tasks-completion/, 'listChecks'], [/\/lids$/, 'userPlus'], [/referral/, 'share'], [/news/, 'newspaper'], [/events/, 'party'], [/directions/, 'layers'], [/\/groups$/, 'usersRound'], [/schedule/, 'calDays'], [/courses/, 'book'], [/rooms/, 'door'], [/\/students$/, 'grad'], [/\/teachers$/, 'user'], [/\/settings\/workers/, 'users'], [/roles/, 'briefcase'], [/general/, 'settings2'], [/holidays/, 'calDays'], [/print/, 'print'], [/contract/, 'fileSign'], [/payment-types/, 'card'], [/reasons/, 'flag'], [/tags/, 'tag'], [/level-test/, 'target'], [/modules/, 'boxes'], [/vocab/, 'languages'], [/library/, 'library'], [/forms/, 'formInput'], [/chat/, 'messages'], [/billing/, 'receipt'], [/integration/, 'plug'], [/market/, 'store'], [/reports/, 'chart']];
export const itemIcon = (href: string, fallback: string) => ITEM_ICONS.find(([re]) => re.test(href))?.[1] ?? fallback;

// Ro'yxatni saqlangan tartib bo'yicha saralash (tartibda yo'qlari oxirida, asl tartibida)
function byOrder<T>(arr: T[], order: string[] | undefined, keyOf: (x: T) => string): T[] {
  if (!order || !order.length) return arr;
  const pos = (k: string) => { const i = order.indexOf(k); return i < 0 ? 1e6 : i; };
  return arr.map((x, i) => [x, i] as const).sort((a, b) => pos(keyOf(a[0])) - pos(keyOf(b[0])) || a[1] - b[1]).map(a => a[0]);
}

// O'qituvchi kirganda — faqat o'z kabineti (admin bo'limlari ko'rinmaydi)
export const TEACHER_NAV: NavSection[] = [{ key: 'teacher', label: 'Kabinet', icon: 'user', href: '/teacher' }];

export function orderedNav(): NavSection[] {
  if (store.user?.isTeacher) return TEACHER_NAV;
  const o = menuSet().menuOrder || {};
  return byOrder(NAV, o.sections, n => n.key).map(n => n.groups
    ? { ...n, groups: byOrder(n.groups, (o.groups || {})[n.key], g => g.title || '').map(g => ({ ...g, items: byOrder(g.items, (o.items || {})[`${n.key}:${g.title || ''}`], it => it[1]) })) }
    : n);
}

// Bo'limda bir nechta guruh bo'lsa — guruh sarlavhalari ko'rinadi (va guruhlarni ham sudrash mumkin)
export const isMany = (n: NavSection) => (n.groups || []).length > 1;
export const itemBox = (n: NavSection, title?: string) => `${n.key}:${title || ''}`;

// Hozirgi menyu tartibi (saqlash uchun): bo'limlar, guruhlar, sahifalar — ekrandagi tartibda
export function collectOrder(nav: NavSection[]): Required<MenuOrder> {
  const order: Required<MenuOrder> = { sections: nav.map(n => n.key), groups: {}, items: {} };
  for (const n of nav) {
    if (!n.groups) continue;
    const g = isMany(n) ? n.groups.map(x => x.title || '').filter(Boolean) : [];
    if (g.length) order.groups[n.key] = g;
  }
  for (const n of nav) for (const g of n.groups || []) order.items[itemBox(n, g.title)] = g.items.map(it => it[1]);
  return order;
}

// Faol sahifa: eng uzun mos keladigan havola (masalan /groups/42 -> Guruhlar); teng bo'lsa — menyuda birinchisi.
// Natija: «bo'lim:guruh» qutisi va havola
export function activeItem(nav: NavSection[], path: string): { box: string; href: string } | null {
  let best: { box: string; href: string } | null = null, bl = -1;
  for (const n of nav) for (const g of n.groups || []) for (const [, p] of g.items) {
    if ((path === p || path.startsWith(p + '/')) && p.length > bl) { best = { box: itemBox(n, g.title), href: p }; bl = p.length; }
  }
  return best;
}
