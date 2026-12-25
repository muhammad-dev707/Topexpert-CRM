// Menyu (NAV) va marshrutlar jadvali: manzil → sahifa
import { TeachersPage, TeacherDetailPage } from '@/pages/HR/Teachers';
import * as P from '@/routes/pages';
import { ARCH_ITEMS } from '@/pages/Archive/archiveConfig';
// React'ga ko'chirilgan sahifalar
import { reactPage, type LegacyRoute } from '@/utils/reactPage';
import type { NavGroup, NavSection } from '@/routes/routeTable';
import { NotFoundPage } from '@/pages/NotFound/NotFoundPage';
import * as Fin from '@/pages/Finance';
import * as Study from '@/pages/Education';

// Asosiy menyu (foydalanuvchi tasdiqlagan, 2026-12-14): 7 ta bo'lim
const FIN: NavGroup = { title: 'Moliya', items: [['Moliya dashboard', '/finance/dashboard'], ['Moliya jadvali (Google)', '/finance/sheet'], ['Kontrakt dashboard', '/finance/contracts-dash'], ["To'lovlar", '/finance/payments'], ['Xarajatlar', '/finance/expenses'], ['Qarzdorlik', '/finance/debtors'], ['Ish haqi', '/finance/salaries'], ['Ustama va KPI', '/finance/kpi'], ['Bonus va jarima', '/finance/bonus'], ["Payme/Click to'lovlar", '/finance/online']] };
export const NAV: NavSection[] = [
  { key: 'dash', label: 'Dashboard', icon: 'dashboard', href: '/' },
  // 2. BOSHQARUV: barcha hisobotlar
  { key: 'boss', label: 'Boshqaruv', icon: 'pie', groups: [
    { title: 'Moliyaviy hisobotlar', items: [['Pul oqimi', '/reports/cashflow'], ['Ish haqi ulushi tahlili', '/reports/salary-share'], ['Xarajatlar tahlili', '/reports/expense-analysis'], ["Qo'shimcha daromadlar tahlili", '/reports/income-analysis'], ['Chegirmalar tahlili', '/reports/discounts'], ["Yo'nalish bo'yicha daromad", '/reports/course-income']] },
    { title: "O'quvchilar hisobotlari", items: [['Ballar hisoboti', '/reports/scores'], ['Davomat umumiy hisobot', '/reports/attendance'], ["Xavfli o'quvchilar", '/reports/risky'], ['Guruhdan chiqish sabablari', '/reports/leavers'], ['Retention', '/reports/retention'], ['Imtihon hisoboti', '/reports/exams'], ['Tanga/Kristal hisoboti', '/reports/coins']] },
    { title: 'Lid hisobotlari', items: [['Lid hisobotlari', '/reports/lids'], ["Yo'qotish sabablari", '/reports/lost-lids'], ['Oylik oqim', '/reports/seasonal'], ['Lid manbalari', '/reports/lid-forms']] },
    { title: "O'qituvchilar hisobotlari", items: [['Samaradorlik reytingi', '/reports/teacher-rating'], ['Ustozlar samaradorligi', '/reports/teacher-efficiency'], ['Davomat sifati', '/reports/attendance-quality'], ['Guruh dolzarbligi', '/reports/group-relevance'], ['Imtihon va baholar sifati', '/reports/exam-quality']] },
    { title: 'Kommunikatsiya hisobotlari', items: [['SMS va xabarlar', '/reports/sms'], ["Qo'ng'iroqlar tahlili", '/reports/calls'], ['Telegram bot aktivligi', '/reports/telegram'], ['Student app aktivligi', '/reports/student-app'], ['Takliflar', '/reports/suggestions']] },
    { title: 'Tizim hisobotlari', items: [['Xodimlar faollik hisoboti', '/reports/worker-activity'], ['Xodimlar davomati (hisobot)', '/reports/worker-time'], ['Vazifalar bajarish hisoboti', '/reports/tasks-completion']] },
  ] },
  // MOLIYA: alohida bo'lim (foydalanuvchi talabi)
  { key: 'finance', label: 'Moliya', icon: 'wallet', groups: [FIN] },
  // 3. SOTUV: lidlar
  { key: 'sales', label: "Sotuv bo'limi", icon: 'trending', groups: [{ title: "Sotuv bo'limi", items: [['Lidlar', '/lids']] }] },
  // 4. MARKETING: SMS, lid/referral formalar, yangiliklar, tadbirlar
  { key: 'mkt', label: "Marketing bo'limi", icon: 'megaphone', groups: [
    { title: 'SMS', items: [['Sms sotib olish', '/settings/buy-sms'], ['SMS shablonlar', '/settings/sms-templates'], ['Auto sms', '/settings/auto-sms']] },
    { title: 'Formalar', items: [['Lid formalar', '/settings/forms-lid'], ['Referral formalar', '/settings/referral']] },
    { title: 'Kontent', items: [['Yangiliklar', '/settings/news'], ['Tadbirlar', '/settings/events']] },
  ] },
  // 5. O'QUV BO'LIMI
  { key: 'study', label: "O'quv bo'limi", icon: 'grad', groups: [{ title: "O'quv bo'limi", items: [["Yo'nalishlar", '/directions'], ['Guruhlar', '/groups'], ['Dars jadvali', '/schedule'], ['Sertifikatlar', '/certificates'], ['Fanlar', '/settings/courses'], ['Xonalar', '/settings/rooms'], ['Talabalar', '/students']] }] },
  // 6. HR: o'qituvchilar, xodimlar davomati
  { key: 'hr', label: "HR bo'limi", icon: 'briefcase', groups: [{ title: "HR bo'limi", items: [["O'qituvchilar", '/teachers'], ['Xodimlar davomati', '/worker-attendance'], ['Xodimlar', '/settings/workers'], ['Lavozimlar', '/settings/roles']] }] },
  // 7. TEXNIK: sozlamalar, arxiv, market
  { key: 'tech', label: "Texnik bo'lim", icon: 'settings2', groups: [
    { title: 'Sozlamalar', items: [['Umumiy sozlamalar', '/settings/general'], ['Bayram kunlari', '/settings/holidays'], ['Chek sozlama', '/settings/print'], ['Shartnoma shabloni', '/settings/contract'], ["To'lov turlari", '/settings/payment-types'], ['Sabablar', '/settings/reasons'], ['Teglar', '/settings/tags'], ['Chegirma turlari', '/settings/discount-categories']] },
    { title: "O'quv sozlamalari", items: [['Daraja testi', '/settings/level-test'], ['Ballar & Tangalar', '/settings/coins'], ['Imtihon shablonlar', '/settings/exam-templates'], ['Modullar', '/settings/modules'], ["Lug'atlar", '/settings/vocab'], ['Kutubxona', '/settings/library']] },
    { title: 'Formalar va chat', items: [['Oddiy forma', '/settings/forms-simple'], ["O'qituvchi formasi", '/settings/forms-teacher'], ['Xodim formalari', '/settings/forms-worker'], ['Chat sozlamalari', '/settings/chat']] },
    { title: 'Integratsiya va botlar', items: [['Billing', '/billing'], ['Integratsiya', '/settings/integration'], ['Student app', '/settings/student-app'], ['Bot: ota-ona', '/settings/bot'], ['Bot: hisobot xodimlar', '/settings/bot-report'], ["Bot: ko'rishlar", '/settings/bot-permission']] },
    { title: 'Arxiv', items: ARCH_ITEMS.map(([l, k]) => [l, '/archive/' + k]) },
    { title: 'Market', items: [['Market', '/market']] },
  ] },
];

export const routes: Record<string, LegacyRoute> = {
  '/': reactPage(P.DashboardPage), '/teacher': reactPage(P.TeacherHome),
  '/teacher/schedule': reactPage(P.TeacherSchedule), '/teacher/attendance': reactPage(P.TeacherJournal), '/teacher/attendance/:gid': reactPage(P.TeacherJournal),
  '/teacher/journal': reactPage(P.TeacherJournal), '/teacher/journal/:gid': reactPage(P.TeacherJournal), '/teacher/groups': reactPage(P.TeacherGroups),
  '/teacher/student/:id': reactPage(P.TeacherStudent), '/teacher/reports': reactPage(P.TeacherReports), '/teacher/salary': reactPage(P.TeacherSalary), '/teacher/absences': reactPage(P.TeacherAbsences), '/teacher/notifications': reactPage(P.TeacherNotifications),
  '/teacher/profile': reactPage(P.ProfilePage), '/lids': reactPage(P.LidsPage),
  '/students': reactPage(Study.Students), '/students/:id': reactPage(Study.StudentDetail),
  '/directions': reactPage(Study.Directions), '/schedule': reactPage(P.TimetablePage), '/timetable': reactPage(P.TimetablePage), '/schedule-old': reactPage(P.LegacySchedulePage), '/certificates': reactPage(P.CertificatesPage), '/certificates/:filter': reactPage(P.CertificatesPage), '/settings/contract': reactPage(P.ContractTemplatePage), '/groups': reactPage(Study.Groups), '/groups/:id': reactPage(Study.GroupDetail),
  '/teachers': reactPage(TeachersPage), '/teachers/:id': reactPage(TeacherDetailPage),
  '/finance/dashboard': reactPage(Fin.FinanceDashboard), '/finance/sheet': reactPage(P.FinanceSheetPage), '/finance/contracts-dash': reactPage(Fin.ContractsDashboard), '/finance/online': reactPage(Fin.OnlinePayments), '/finance/kassa': reactPage(Fin.Kassa), '/finance/payments': reactPage(Fin.Payments), '/finance/incomes': reactPage(Fin.Incomes), '/finance/expenses': reactPage(Fin.Expenses), '/finance/salaries': reactPage(Fin.Salaries), '/finance/debtors': reactPage(Fin.Debtors), '/finance/kpi': reactPage(Fin.Kpi), '/finance/bonus': reactPage(Fin.BonusFine),
  '/settings/general': reactPage(P.GeneralSettingsPage), '/settings/roles': reactPage(P.RolesPage), '/settings/workers': reactPage(P.WorkersPage), '/settings/rooms': reactPage(P.RoomsPage), '/settings/holidays': reactPage(P.HolidaysPage), '/settings/print': reactPage(P.PrintSettingsPage), '/settings/payment-types': reactPage(P.PaymentTypesPage), '/settings/reasons': reactPage(P.ReasonsPage), '/settings/tags': reactPage(P.TagsPage), '/settings/discount-categories': reactPage(P.DiscountCategoriesPage),
  '/settings/courses': reactPage(P.CoursesPage), '/settings/level-test': reactPage(P.LevelTestPage), '/settings/coins': reactPage(P.CoinsPage), '/settings/exam-templates': reactPage(P.ExamTemplatesPage), '/settings/modules': reactPage(P.ModulesPage), '/settings/vocab': reactPage(P.VocabPage), '/settings/library': reactPage(P.LibraryPage),
  '/settings/buy-sms': reactPage(P.BuySmsPage), '/settings/sms-templates': reactPage(P.SmsTemplatesPage), '/settings/auto-sms': reactPage(P.AutoSmsPage), '/settings/chat': reactPage(P.ChatSettingsPage),
  '/settings/forms-simple': reactPage(P.SimpleFormsPage), '/settings/forms-lid': reactPage(P.LidFormsPage), '/settings/forms-teacher': reactPage(P.TeacherFormsPage), '/settings/forms-worker': reactPage(P.WorkerFormsPage), '/settings/referral': reactPage(P.ReferralPage),
  '/billing': reactPage(P.BillingPage), '/settings/integration': reactPage(P.IntegrationPage), '/settings/news': reactPage(P.NewsPage), '/settings/events': reactPage(P.EventsPage), '/settings/student-app': reactPage(P.StudentAppPage), '/settings/bot': reactPage(P.BotSettingsPage), '/settings/bot-report': reactPage(P.BotReportPage), '/settings/bot-permission': reactPage(P.BotPermissionPage),
  '/reports/cashflow': reactPage(P.CashflowReport), '/reports/salary-share': reactPage(P.SalaryShareReport), '/reports/expense-analysis': reactPage(P.ExpenseAnalysisReport), '/reports/income-analysis': reactPage(P.IncomeAnalysisReport), '/reports/discounts': reactPage(P.DiscountsReport), '/reports/course-income': reactPage(P.CourseIncomeReport),
  '/reports/scores': reactPage(P.ScoresReport), '/reports/attendance': reactPage(P.AttendanceReport), '/reports/risky': reactPage(P.RiskyReport), '/reports/leavers': reactPage(P.LeaversReport), '/reports/retention': reactPage(P.RetentionReport), '/reports/exams': reactPage(P.ExamsReport), '/reports/coins': reactPage(P.CoinsReport),
  '/reports/lids': reactPage(P.LidsReport), '/reports/lost-lids': reactPage(P.LostLidsReport), '/reports/seasonal': reactPage(P.SeasonalReport), '/reports/lid-forms': reactPage(P.LidFormsReport),
  '/reports/teacher-rating': reactPage(P.TeacherRatingReport), '/reports/teacher-efficiency': reactPage(P.TeacherEfficiencyReport), '/reports/attendance-quality': reactPage(P.AttendanceQualityReport), '/reports/group-relevance': reactPage(P.GroupRelevanceReport), '/reports/exam-quality': reactPage(P.ExamQualityReport),
  '/reports/sms': reactPage(P.SmsReport), '/reports/calls': reactPage(P.CallsReport), '/reports/telegram': reactPage(P.TelegramReport), '/reports/student-app': reactPage(P.StudentAppReport), '/reports/suggestions': reactPage(P.SuggestionsReport),
  '/reports/worker-activity': reactPage(P.WorkerActivityReport), '/reports/worker-time': reactPage(P.WorkerTimeReport), '/reports/tasks-completion': reactPage(P.TasksCompletionReport),
  '/worker-attendance': reactPage(P.WorkerAttendancePage), '/archive/:kind': reactPage(P.ArchivePage), '/market': reactPage(P.MarketPage), '/tasks': reactPage(P.TasksPage), '/notifications': reactPage(P.NotificationsPage), '/feedback': reactPage(P.FeedbackPage), '/profile': reactPage(P.ProfilePage), '/404': reactPage(NotFoundPage),
};
