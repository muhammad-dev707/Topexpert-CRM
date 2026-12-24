// Tugma — eski .btn bilan bir xil ko'rinish. Havola kerak bo'lsa: <ButtonLink href=...>.
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';

type Variant = 'default' | 'primary' | 'danger' | 'ok' | 'primaryDanger';
type Size = 'md' | 'sm' | 'round';

const base = 'inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border font-[inherit] disabled:cursor-default disabled:opacity-60';
export type ButtonVariant = Variant;
const variants: Record<Variant, string> = {
  default: 'border-line bg-white text-control hover:border-primary hover:text-primary',
  primary: 'border-primary bg-primary text-white hover:bg-primary-d hover:text-white',
  danger: 'border-bad bg-bad text-white',
  ok: 'border-ok bg-ok text-white',
  // eski «.btn.primary.danger» (oyna tasdiq tugmasi qizil): ustiga borilganda — asosiy rangning to'q foni
  primaryDanger: 'border-bad bg-bad text-white hover:bg-primary-d hover:text-white',
};
const sizes: Record<Size, string> = {
  md: 'rounded-control px-3.5 py-2 text-body',
  sm: 'rounded-control px-2.25 py-1 text-small',
  round: 'size-8.5 justify-center rounded-full p-0 text-body',
};

export const buttonClass = (variant: Variant = 'default', size: Size = 'md', extra = '') =>
  `${base} ${variants[variant]} ${sizes[size]} ${extra}`;

interface Common {
  variant?: Variant;
  size?: Size;
  icon?: string;
  children?: ReactNode;
}

export function Button({ variant, size, icon, children, className = '', type = 'button', ...rest }: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {icon && <Icon name={icon} className="size-btn-icon shrink-0" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, icon, children, className = '', ...rest }: Common & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={buttonClass(variant, size, `no-underline ${className}`)} {...rest}>
      {icon && <Icon name={icon} className="size-btn-icon shrink-0" />}
      {children}
    </a>
  );
}
