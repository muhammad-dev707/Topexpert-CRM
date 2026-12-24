// Barcha React sahifalar (routes.js shu yerdan oladi). Har bir bo'lim o'z papkasida: features/<bo'lim>/<kichik bo'lim>/
export * from './hr';
export * from './finance';
export * from './marketing';
export * from './study';
export * from './tech';
export * from './sales';
export { DashboardPage } from './dashboard';
export { NotFoundPage } from './app/not-found/NotFoundPage';
// Boshqaruv hisobotlari, xodimlar davomati, arxiv, market, moliya jadvali va foydalanuvchi sahifalari
export * from './management';
export { WorkerAttendancePage } from './hr/worker-attendance/WorkerAttendancePage';
export { ArchivePage } from './tech/archive/ArchivePage';
export { MarketPage } from './tech/market/MarketPage';
export { FinanceSheetPage } from './finance/sheet/FinanceSheetPage';
export { TasksPage } from './app/tasks/TasksPage';
export { NotificationsPage } from './app/notifications/NotificationsPage';
export { FeedbackPage } from './app/feedback/FeedbackPage';
export { ProfilePage } from './app/profile/ProfilePage';
