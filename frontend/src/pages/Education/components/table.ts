// Qo'lda chiziladigan jadvallar (qarzdorlik jadvali) katakchalari — eski .tbl / .debt-tbl ko'rinishi
export const tblCls =
  'w-full border-collapse text-body [&_tbody_tr:hover]:bg-row-hover [&_td+td]:border-l [&_td+td]:border-l-line [&_th+th]:border-l [&_th+th]:border-l-line';
// sarlavha katagi (shrift o'lchamisiz — yakuniy qator kattaroq)
export const thBase = 'cursor-default border-b border-line p-2.5 align-middle font-semibold tracking-th whitespace-nowrap text-ink uppercase';
export const thCls = `${thBase} text-label`;
export const thL = `${thCls} text-left`;
// yillik jami qatori
export const thFoot = `${thBase} border-t-2 border-t-line bg-soft text-tab`;
export const tdCls = 'border-b border-row-line p-2.5 align-middle whitespace-nowrap';
// raqamli ustun (o'ngda, bir xil kenglikdagi raqamlar)
export const dn = 'min-w-27.5 text-right tabular-nums';
