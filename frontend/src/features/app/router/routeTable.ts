// Marshrutlar jadvali va menyu (legacy/routes.js) — turlari bilan. routes.js o'zi jadval bo'lib qoladi.
import { routes as rawRoutes, NAV as rawNav } from '@/legacy/routes.js';
import type { LegacyRoute, RouteParams } from '@/shared/lib/reactPage';

// Menyu: [sahifa nomi, manzil]
export type NavItem = [label: string, href: string];
export interface NavGroup {
  title?: string;
  items: NavItem[];
}
export interface NavSection {
  key: string;
  label: string;
  icon: string;
  href?: string;
  groups?: NavGroup[];
}

// Sahifa funksiyasi: eski (root, params) yoki reactPage(...) bilan o'ralgan React sahifa
type PageFn = (view: HTMLElement, params: RouteParams) => unknown;

export const NAV = rawNav as unknown as NavSection[];
const routes = rawRoutes as unknown as Record<string, PageFn | LegacyRoute>;

// Manzilni jadvaldagi andozaga moslash (/groups/:id kabi); topilmasa — null
export function match(path: string): { fn: PageFn; params: RouteParams } | null {
  for (const [pat, fn] of Object.entries(routes)) {
    const names: string[] = [];
    const re = new RegExp('^' + pat.replace(/:([a-z]+)/g, (_, n: string) => (names.push(n), '([^/]+)')) + '$');
    const m = path.match(re);
    if (m) return { fn, params: Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

// Joriy manzil (# dan keyingi qism), bo'sh bo'lsa — bosh sahifa
export const currentPath = () => location.hash.slice(1) || '/';
