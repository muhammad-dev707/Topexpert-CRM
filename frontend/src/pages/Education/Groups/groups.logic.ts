// Guruh bo'limi yordamchilari
// Telegram guruhi havolasi: «@guruh» yoki «t.me/guruh» → https://t.me/guruh
export const tgUrl = (v: string) => (/^https?:/.test(v) ? v : 'https://t.me/' + String(v).replace(/^@|^t\.me\//, ''));
