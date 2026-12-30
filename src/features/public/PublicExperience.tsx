import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  CloudOff,
  FileText,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  TrendingUp,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';
import { LanguageToggle } from '../../components/layout/LanguageToggle';
import { useT } from '../../i18n/LanguageProvider';

type SectionKey = 'dashboard' | 'sales' | 'invoices' | 'returns' | 'revenue' | 'profit' | 'purpose';

const words = {
  en: {
    overview: 'Overview',
    sales: 'Sales',
    invoices: 'Invoices',
    returns: 'Returns',
    revenue: 'Revenue',
    profit: 'Profit',
    purpose: 'How it works',
    menu: 'Explore HISAB BUDDY',
    close: 'Close menu',
    heroEyebrow: 'A clearer view of your business',
    heroTitle: 'Every sale. Every return. One clear picture.',
    heroDescription: 'A calm, bilingual business ledger for online sellers in Bangladesh. Keep daily records organised and understand what your business is really earning.',
    explore: 'Explore the dashboard',
    createAccount: 'Create your free account',
    signIn: 'Sign in',
    sample: 'SAMPLE DATA',
    sampleNote: 'Illustrative preview only — these figures are examples, not live business records.',
    dashboardTitle: 'Your business, at a glance',
    dashboardIntro: 'See the numbers that matter, understand the patterns, and move through your day with confidence.',
    revenueLabel: 'Net revenue',
    profitLabel: 'Net profit',
    salesLabel: 'Sales recorded',
    returnsLabel: 'Returns recorded',
    revenueCaption: 'After matched returns',
    profitCaption: 'After return deductions',
    chartTitle: 'Revenue & profit over time',
    chartHelper: 'A simple view of how business performance changes.',
    channelTitle: 'Sales by platform',
    recentTitle: 'Recent sales',
    customerTitle: 'Top customers',
    productTitle: 'Best-selling products',
    featureTitle: 'Everything you need to keep the books clear',
    featureIntro: 'Explore each part of HISAB BUDDY before creating an account. The previews use sample information and never expose anyone’s private records.',
    learnMore: 'Explore feature',
    flowTitle: 'A simple rhythm for everyday business',
    flowIntro: 'From the first order to the final business summary, keep each step in one place.',
    stepOne: 'Record a sale',
    stepOneText: 'Choose a selling platform and enter the customer, product, price and profit.',
    stepTwo: 'Prepare an invoice',
    stepTwoText: 'Create a clean parcel receipt that you can print or share with your customer.',
    stepThree: 'Track a return',
    stepThreeText: 'Record returned products and see when a return changes your totals.',
    stepFour: 'Understand the result',
    stepFourText: 'Review revenue, profit and the trends behind your business.',
    footerTitle: 'Bring every business record into focus.',
    footerText: 'Create your private workspace when you are ready. Your account keeps your business records separate from everyone else’s.',
    accountArea: 'Your account',
    accountHelp: 'Choose how you want to continue.',
    openWorkspace: 'Open my workspace',
    signOut: 'Sign out',
    signOutPending: 'Some changes are still syncing. Open your workspace and wait for the sync status to show Synced before signing out.',
    signOutError: 'We could not sign you out. Please try again.',
    accountPrivate: 'Private business workspace',
    guestTitle: 'New to HISAB BUDDY?',
    guestText: 'Create an account to save your own sales, invoices and returns.',
    preview: 'Feature preview',
    sampleSalesHeading: 'Recent sample sales',
    sampleInvoicesHeading: 'A clear parcel receipt',
    sampleReturnsHeading: 'Returns, explained clearly',
    sampleRevenueHeading: 'How revenue is calculated',
    sampleProfitHeading: 'How profit is calculated',
    samplePurposeHeading: 'Designed around your daily workflow',
    sampleDescriptionSales: 'See how a sales record keeps the important details together — without making the entry process feel complicated.',
    sampleDescriptionInvoices: 'Prepare a consistent invoice with the delivery details your customer and parcel need.',
    sampleDescriptionReturns: 'A return is linked to a saved sale when a match is found. Unmatched returns remain visible without changing totals.',
    sampleDescriptionRevenue: 'Revenue starts with recorded sales. Only returns matched to an existing sale are deducted.',
    sampleDescriptionProfit: 'Profit follows the same matching rule, so a return cannot reduce profit that was never recorded.',
    sampleDescriptionPurpose: 'HISAB BUDDY keeps the daily routine understandable, bilingual and easy to revisit.',
    tableDate: 'Date',
    tableCustomer: 'Customer',
    tableProduct: 'Product',
    tablePlatform: 'Platform',
    tableAmount: 'Amount',
    tableStatus: 'Status',
    paid: 'Recorded',
    ready: 'Ready to print',
    matched: 'Deducted from totals',
    unmatched: 'No matching sale',
    receiptFrom: 'PAYMENT RECEIPT',
    receiptTo: 'Customer',
    receiptAddress: 'Delivery address',
    receiptAmount: 'Amount to collect',
    receiptNote: 'Sample receipt · Not a real order',
    grossSales: 'Gross sales',
    returnedSales: 'Matched returns',
    netRevenue: 'Net revenue',
    grossProfit: 'Gross profit',
    returnedProfit: 'Returned profit',
    netProfit: 'Net profit',
    calculationNote: 'Unmatched returns stay in the returns list but do not reduce revenue or profit.',
    privacyTitle: 'Your business stays yours',
    privacyText: 'Each signed-in business has its own private records. Public previews contain sample data only.',
    offlineTitle: 'Built for unreliable connections',
    offlineText: 'The app is designed to keep entries available on the device and sync when you are online again.',
    languageTitle: 'Bangla and English',
    languageText: 'Switch the interface language and use Bangla or English digits for amounts.',
    noAccountNeeded: 'Explore without an account',
    noAccountText: 'All feature previews are open. Sign in only when you want to save your own business records.',
    goBack: 'Back to overview',
    sectionLabel: 'Explore',
  },
  bn: {
    overview: 'সারসংক্ষেপ',
    sales: 'বিক্রয়',
    invoices: 'ইনভয়েস',
    returns: 'রিটার্ন',
    revenue: 'মোট রেভিনিউ',
    profit: 'মোট মুনাফা',
    purpose: 'যেভাবে কাজ করে',
    menu: 'HISAB BUDDY ঘুরে দেখুন',
    close: 'মেনু বন্ধ করুন',
    heroEyebrow: 'আপনার ব্যবসার পরিষ্কার চিত্র',
    heroTitle: 'প্রতিটি বিক্রি। প্রতিটি রিটার্ন। এক জায়গায় পুরো হিসাব।',
    heroDescription: 'বাংলাদেশের অনলাইন বিক্রেতাদের জন্য সহজ, বাংলা ও ইংরেজি সমর্থিত ব্যবসার হিসাব। প্রতিদিনের রেকর্ড গুছিয়ে রাখুন এবং ব্যবসা থেকে প্রকৃত আয় বুঝুন।',
    explore: 'ড্যাশবোর্ড ঘুরে দেখুন',
    createAccount: 'ফ্রি অ্যাকাউন্ট তৈরি করুন',
    signIn: 'সাইন ইন',
    sample: 'নমুনা ডেটা',
    sampleNote: 'শুধু উদাহরণ হিসেবে দেখানো — এগুলো লাইভ ব্যবসার হিসাব নয়।',
    dashboardTitle: 'এক নজরে আপনার ব্যবসা',
    dashboardIntro: 'গুরুত্বপূর্ণ হিসাব, ব্যবসার প্রবণতা এবং দৈনন্দিন কাজের পরিষ্কার ধারণা পান।',
    revenueLabel: 'নিট রেভিনিউ',
    profitLabel: 'নিট মুনাফা',
    salesLabel: 'মোট বিক্রি',
    returnsLabel: 'মোট রিটার্ন',
    revenueCaption: 'ম্যাচ হওয়া রিটার্ন বাদে',
    profitCaption: 'রিটার্নের সমন্বয়ের পরে',
    chartTitle: 'সময়ের সঙ্গে রেভিনিউ ও মুনাফা',
    chartHelper: 'ব্যবসার অগ্রগতির একটি সহজ চিত্র।',
    channelTitle: 'প্ল্যাটফর্ম অনুযায়ী বিক্রি',
    recentTitle: 'সাম্প্রতিক বিক্রি',
    customerTitle: 'সেরা ক্রেতা',
    productTitle: 'বেশি বিক্রি হওয়া পণ্য',
    featureTitle: 'ব্যবসার হিসাব গুছিয়ে রাখার প্রয়োজনীয় সবকিছু',
    featureIntro: 'অ্যাকাউন্ট তৈরির আগেই HISAB BUDDY-এর প্রতিটি অংশ ঘুরে দেখুন। এখানে শুধু নমুনা তথ্য ব্যবহার করা হয়েছে; কারও ব্যক্তিগত রেকর্ড দেখানো হয় না।',
    learnMore: 'ফিচার দেখুন',
    flowTitle: 'প্রতিদিনের ব্যবসার সহজ রুটিন',
    flowIntro: 'প্রথম অর্ডার থেকে দিনের শেষ হিসাব—প্রতিটি ধাপ এক জায়গায় রাখুন।',
    stepOne: 'বিক্রির তথ্য রাখুন',
    stepOneText: 'কোন প্ল্যাটফর্মে বিক্রি হয়েছে, ক্রেতা, পণ্য, মূল্য ও মুনাফা লিখুন।',
    stepTwo: 'ইনভয়েস তৈরি করুন',
    stepTwoText: 'পার্সেলের জন্য পরিচ্ছন্ন রসিদ তৈরি করে প্রিন্ট বা শেয়ার করুন।',
    stepThree: 'রিটার্ন হিসাব করুন',
    stepThreeText: 'ফেরত আসা পণ্যের তথ্য রাখুন এবং কোন রিটার্ন মোট হিসাবে প্রভাব ফেলছে দেখুন।',
    stepFour: 'ফলাফল বুঝুন',
    stepFourText: 'রেভিনিউ, মুনাফা এবং ব্যবসার পরিবর্তনের ধারা পর্যালোচনা করুন।',
    footerTitle: 'ব্যবসার প্রতিটি হিসাব রাখুন পরিষ্কারভাবে।',
    footerText: 'প্রস্তুত হলে নিজের ব্যক্তিগত ওয়ার্কস্পেস তৈরি করুন। আপনার ব্যবসার রেকর্ড অন্যদের থেকে আলাদা থাকবে।',
    accountArea: 'আপনার অ্যাকাউন্ট',
    accountHelp: 'কীভাবে এগোতে চান সেটি বেছে নিন।',
    openWorkspace: 'আমার ওয়ার্কস্পেস খুলুন',
    signOut: 'সাইন আউট',
    signOutPending: 'কিছু পরিবর্তন এখনো সিঙ্ক হচ্ছে। সাইন আউটের আগে ওয়ার্কস্পেসে গিয়ে সিঙ্ক সম্পন্ন হওয়া নিশ্চিত করুন।',
    signOutError: 'সাইন আউট করা যায়নি। আবার চেষ্টা করুন।',
    accountPrivate: 'ব্যক্তিগত ব্যবসার ওয়ার্কস্পেস',
    guestTitle: 'HISAB BUDDY-তে নতুন?',
    guestText: 'নিজের বিক্রি, ইনভয়েস ও রিটার্ন সংরক্ষণ করতে অ্যাকাউন্ট খুলুন।',
    preview: 'ফিচার প্রিভিউ',
    sampleSalesHeading: 'সাম্প্রতিক নমুনা বিক্রি',
    sampleInvoicesHeading: 'পরিষ্কার পার্সেল রসিদ',
    sampleReturnsHeading: 'রিটার্নের হিসাব',
    sampleRevenueHeading: 'রেভিনিউ যেভাবে হিসাব হয়',
    sampleProfitHeading: 'মুনাফা যেভাবে হিসাব হয়',
    samplePurposeHeading: 'আপনার দৈনন্দিন কাজকে ঘিরে তৈরি',
    sampleDescriptionSales: 'বিক্রির একটি রেকর্ডে প্রয়োজনীয় তথ্য কীভাবে একসঙ্গে রাখা হয় দেখুন।',
    sampleDescriptionInvoices: 'ক্রেতা ও পার্সেলের প্রয়োজনীয় ডেলিভারি তথ্য দিয়ে ইনভয়েস তৈরি করুন।',
    sampleDescriptionReturns: 'মিলে যাওয়া রিটার্ন সংরক্ষিত বিক্রির সঙ্গে যুক্ত হয়। না মিললে রিটার্ন তালিকায় থাকে, কিন্তু মোট হিসাব বদলায় না।',
    sampleDescriptionRevenue: 'রেভিনিউ শুরু হয় রেকর্ড করা বিক্রি থেকে। শুধু আগের বিক্রির সঙ্গে মিলে যাওয়া রিটার্ন বাদ যায়।',
    sampleDescriptionProfit: 'মুনাফার ক্ষেত্রেও একই নিয়ম চলে, তাই আগে রেকর্ড না করা মুনাফা কোনো রিটার্ন কমাতে পারে না।',
    sampleDescriptionPurpose: 'দৈনন্দিন কাজকে সহজ, দ্বিভাষিক এবং পরে খুঁজে পাওয়ার উপযোগী করে সাজানো হয়েছে।',
    tableDate: 'তারিখ',
    tableCustomer: 'ক্রেতা',
    tableProduct: 'পণ্য',
    tablePlatform: 'প্ল্যাটফর্ম',
    tableAmount: 'পরিমাণ',
    tableStatus: 'অবস্থা',
    paid: 'রেকর্ড করা',
    ready: 'প্রিন্টের জন্য প্রস্তুত',
    matched: 'মোট হিসাব থেকে বাদ',
    unmatched: 'মিল পাওয়া যায়নি',
    receiptFrom: 'পেমেন্ট রসিদ',
    receiptTo: 'ক্রেতা',
    receiptAddress: 'ডেলিভারির ঠিকানা',
    receiptAmount: 'আদায়যোগ্য টাকা',
    receiptNote: 'নমুনা রসিদ · বাস্তব অর্ডার নয়',
    grossSales: 'মোট বিক্রি',
    returnedSales: 'মিল পাওয়া রিটার্ন',
    netRevenue: 'নিট রেভিনিউ',
    grossProfit: 'মোট মুনাফা',
    returnedProfit: 'ফেরত মুনাফা',
    netProfit: 'নিট মুনাফা',
    calculationNote: 'যে রিটার্নের সঙ্গে কোনো বিক্রির মিল নেই, সেটি তালিকায় থাকবে; রেভিনিউ বা মুনাফা কমাবে না।',
    privacyTitle: 'আপনার ব্যবসা, আপনার নিয়ন্ত্রণে',
    privacyText: 'প্রতিটি লগ-ইন করা ব্যবসার রেকর্ড আলাদা ও ব্যক্তিগত। পাবলিক প্রিভিউতে শুধু নমুনা তথ্য থাকে।',
    offlineTitle: 'দুর্বল ইন্টারনেটের জন্য প্রস্তুত',
    offlineText: 'ডিভাইসে এন্ট্রি ধরে রেখে অনলাইনে এলে সিঙ্ক করার জন্য অ্যাপটি তৈরি করা হয়েছে।',
    languageTitle: 'বাংলা ও ইংরেজি',
    languageText: 'ইন্টারফেসের ভাষা বদলান এবং টাকার অঙ্কে বাংলা বা ইংরেজি সংখ্যা ব্যবহার করুন।',
    noAccountNeeded: 'অ্যাকাউন্ট ছাড়াই ঘুরে দেখুন',
    noAccountText: 'সব ফিচারের প্রিভিউ সবার জন্য উন্মুক্ত। নিজের ব্যবসার রেকর্ড সংরক্ষণ করতে চাইলেই শুধু সাইন ইন করুন।',
    goBack: 'সারসংক্ষেপে ফিরে যান',
    sectionLabel: 'ঘুরে দেখুন',
  },
} as const;

const navigation: { id: SectionKey; icon: LucideIcon; label: keyof typeof words.en; path: string }[] = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'overview', path: '/' },
  { id: 'sales', icon: ShoppingCart, label: 'sales', path: '/explore/sales' },
  { id: 'invoices', icon: FileText, label: 'invoices', path: '/explore/invoices' },
  { id: 'returns', icon: RotateCcw, label: 'returns', path: '/explore/returns' },
  { id: 'revenue', icon: Wallet, label: 'revenue', path: '/explore/revenue' },
  { id: 'profit', icon: TrendingUp, label: 'profit', path: '/explore/profit' },
  { id: 'purpose', icon: BookOpen, label: 'purpose', path: '/explore/purpose' },
];

const featureCards: { id: SectionKey; icon: LucideIcon; label: keyof typeof words.en; description: keyof typeof words.en }[] = [
  { id: 'sales', icon: ShoppingCart, label: 'sales', description: 'sampleDescriptionSales' },
  { id: 'invoices', icon: FileText, label: 'invoices', description: 'sampleDescriptionInvoices' },
  { id: 'returns', icon: RotateCcw, label: 'returns', description: 'sampleDescriptionReturns' },
  { id: 'revenue', icon: Wallet, label: 'revenue', description: 'sampleDescriptionRevenue' },
  { id: 'profit', icon: TrendingUp, label: 'profit', description: 'sampleDescriptionProfit' },
  { id: 'purpose', icon: BookOpen, label: 'purpose', description: 'sampleDescriptionPurpose' },
];

const demoSales = [
  { date: '31 Dec', customer: 'Samira A.', product: 'Cotton kurti', platform: 'Instagram', amount: '৳ 1,850' },
  { date: '30 Dec', customer: 'Rahim U.', product: 'Classic panjabi', platform: 'Facebook', amount: '৳ 2,400' },
  { date: '29 Dec', customer: 'Nadia R.', product: 'Linen shirt', platform: 'WhatsApp', amount: '৳ 1,650' },
];

const channels = [
  { name: 'Facebook', amount: '৳ 58,400', share: 78 },
  { name: 'Instagram', amount: '৳ 42,800', share: 58 },
  { name: 'WhatsApp', amount: '৳ 31,200', share: 42 },
  { name: 'TikTok', amount: '৳ 16,100', share: 22 },
];

const formatCopy = (lang: 'en' | 'bn') => words[lang];

const MetricCard: React.FC<{ icon: LucideIcon; label: string; value: string; caption: string; index: number }> = ({
  icon: Icon,
  label,
  value,
  caption,
  index,
}) => (
  <m.div
    initial={{ opacity: 0, y: 16 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.2 }}
    transition={{ duration: 0.42, delay: index * 0.06 }}
    className="rounded-2xl border border-[#e4d9cb] bg-[#fffdf9] p-5 shadow-[0_12px_35px_rgba(39,27,15,0.045)]"
  >
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-[#786b5d]">{label}</span>
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#f1e7d9] text-[#76563c]">
        <Icon size={17} strokeWidth={1.7} />
      </span>
    </div>
    <div className="mt-3 text-2xl font-bold tracking-tight text-[#19140f] sm:text-[28px]">{value}</div>
    <div className="mt-1 text-xs text-[#847767]">{caption}</div>
  </m.div>
);

const SampleBadge: React.FC<{ label: string }> = ({ label }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d9c6aa] bg-[#f6eddf] px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] text-[#735537]">
    <span className="h-1.5 w-1.5 rounded-full bg-[#9b754d]" />
    {label}
  </span>
);

const OverviewPage: React.FC<{
  c: (typeof words)['en'] | (typeof words)['bn'];
}> = ({ c }) => (
  <div className="space-y-14 sm:space-y-20">
    <section className="relative overflow-hidden rounded-[28px] bg-[#17130f] px-6 py-9 text-[#faf5ec] shadow-[0_24px_70px_rgba(32,22,13,0.16)] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-80">
        <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full bg-[#8f6a45]/25 blur-3xl" />
        <div className="absolute bottom-[-150px] right-[25%] h-72 w-72 rounded-full bg-[#c6a77d]/10 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:34px_34px]" />
      </div>
      <div className="relative grid items-center gap-10 lg:grid-cols-[0.92fr_1.08fr]">
        <div className="max-w-xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#c4a47f]/35 bg-white/[0.06] px-3 py-1.5 text-[11px] font-bold tracking-[0.16em] text-[#d6bd9d]">
            <Sparkles size={13} />
            {c.heroEyebrow}
          </div>
          <h1 className="max-w-[680px] text-4xl font-bold leading-[1.08] tracking-[-0.045em] text-[#fffaf2] sm:text-5xl lg:text-[58px]">
            {c.heroTitle}
          </h1>
          <p className="max-w-lg text-base leading-7 text-[#cfc2b2] sm:text-[17px]">{c.heroDescription}</p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href="#dashboard-preview"
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#e5c9a3] px-5 py-3 text-sm font-bold text-[#21170e] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#f0d9b8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e5c9a3]"
            >
              {c.explore}
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </a>
            <Link
              to="/signup"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 px-5 py-3 text-sm font-semibold text-[#fffaf2] transition-colors hover:border-[#e5c9a3] hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e5c9a3]"
            >
              {c.createAccount}
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-[#b7a894]">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} /> {c.privacyTitle}</span>
            <span className="inline-flex items-center gap-1.5"><CloudOff size={14} /> {c.offlineTitle}</span>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-4 rounded-[28px] bg-[#d5b68c]/10 blur-2xl" />
          <div className="relative rounded-[22px] border border-white/10 bg-[#fbf8f2] p-4 text-[#1d1812] shadow-[0_28px_80px_rgba(0,0,0,0.24)] sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold tracking-[0.16em] text-[#867764]">HISAB BUDDY / OVERVIEW</div>
                <div className="mt-1 text-lg font-bold tracking-tight">{c.dashboardTitle}</div>
              </div>
              <SampleBadge label={c.sample} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: c.revenueLabel, value: '৳ 1,48,500', icon: Wallet },
                { label: c.profitLabel, value: '৳ 42,800', icon: TrendingUp },
                { label: c.salesLabel, value: '186', icon: ShoppingCart },
                { label: c.returnsLabel, value: '12', icon: RotateCcw },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-[#e9e0d5] bg-white p-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#827566]">
                    {item.label}
                    <item.icon size={15} />
                  </div>
                  <div className="mt-2 text-lg font-bold tracking-tight sm:text-xl">{item.value}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-xl border border-[#e9e0d5] bg-white p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-bold">{c.chartTitle}</div>
                <span className="text-[10px] text-[#958878]">{c.sample}</span>
              </div>
              <svg viewBox="0 0 560 154" role="img" aria-label={c.chartTitle} className="mt-2 h-32 w-full overflow-visible">
                {[28, 65, 102, 139].map((y) => <line key={y} x1="8" x2="552" y1={y} y2={y} stroke="#eee7de" strokeWidth="1" />)}
                <path d="M10 116 C48 108 58 94 94 99 S145 79 178 86 S231 47 270 60 S334 43 365 51 S420 25 450 38 S511 17 550 22" fill="none" stroke="#2c241c" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M10 135 C52 127 72 131 96 120 S147 118 178 112 S229 94 270 101 S329 84 365 90 S418 73 450 79 S512 62 550 68" fill="none" stroke="#b58c60" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 6" />
              </svg>
              <div className="mt-1 flex flex-wrap gap-4 text-[10px] text-[#827566]">
                <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 bg-[#2c241c]" /> {c.revenueLabel}</span>
                <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 border-t-2 border-dashed border-[#b58c60]" /> {c.profitLabel}</span>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-[#f0e7da] px-3.5 py-3 text-xs text-[#6b5741]">
              <span>{c.noAccountNeeded}</span>
              <span className="font-bold">{c.sample}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="dashboard-preview" className="scroll-mt-24 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-bold tracking-[0.17em] text-[#927653]">DASHBOARD / SAMPLE VIEW</div>
          <h2 className="text-2xl font-bold tracking-[-0.035em] text-[#1d1812] sm:text-3xl">{c.dashboardTitle}</h2>
          <p className="text-sm leading-6 text-[#73695d]">{c.chartHelper}</p>
        </div>
        <SampleBadge label={c.sample} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={Wallet} label={c.revenueLabel} value="৳ 1,48,500" caption={c.revenueCaption} index={0} />
        <MetricCard icon={TrendingUp} label={c.profitLabel} value="৳ 42,800" caption={c.profitCaption} index={1} />
        <MetricCard icon={ShoppingCart} label={c.salesLabel} value="186" caption={c.sample} index={2} />
        <MetricCard icon={RotateCcw} label={c.returnsLabel} value="12" caption={c.sample} index={3} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="rounded-2xl border border-[#e4d9cb] bg-[#fffdf9] p-5 shadow-[0_12px_35px_rgba(39,27,15,0.045)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-bold text-[#211a13]">{c.chartTitle}</h3><span className="text-[10px] font-semibold tracking-[0.12em] text-[#9a8b78]">{c.sample}</span></div>
          <svg viewBox="0 0 620 210" role="img" aria-label={c.chartTitle} className="mt-5 h-44 w-full">
            {[24, 68, 112, 156, 200].map((y) => <line key={y} x1="12" x2="608" y1={y} y2={y} stroke="#eee6dc" strokeWidth="1" />)}
            <path d="M14 164 C54 157 68 139 108 145 S167 111 205 121 S260 79 304 94 S361 70 402 80 S466 44 505 60 S568 30 606 35" fill="none" stroke="#33271a" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M14 188 C58 180 74 183 108 170 S164 159 205 158 S262 133 304 143 S359 122 402 129 S464 101 505 108 S567 86 606 91" fill="none" stroke="#bd9568" strokeWidth="3" strokeLinecap="round" strokeDasharray="7 7" />
          </svg>
          <div className="mt-2 flex flex-wrap gap-5 text-xs text-[#847766]"><span className="inline-flex items-center gap-2"><i className="h-0.5 w-5 bg-[#33271a]" />{c.revenueLabel}</span><span className="inline-flex items-center gap-2"><i className="h-0.5 w-5 border-t-2 border-dashed border-[#bd9568]" />{c.profitLabel}</span></div>
        </div>
        <div className="rounded-2xl border border-[#e4d9cb] bg-[#fffdf9] p-5 shadow-[0_12px_35px_rgba(39,27,15,0.045)] sm:p-6">
          <h3 className="font-bold text-[#211a13]">{c.channelTitle}</h3>
          <div className="mt-5 space-y-5">{channels.map((item) => <div key={item.name}><div className="flex items-center justify-between gap-3 text-xs"><span className="font-semibold text-[#5a4c3b]">{item.name}</span><span className="font-bold text-[#30261b]">{item.amount}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-[#eee6dc]"><div className="h-full rounded-full bg-[#96734e]" style={{ width: item.share + '%' }} /></div></div>)}</div>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-[#e4d9cb] bg-[#fffdf9] shadow-[0_12px_35px_rgba(39,27,15,0.045)]">
          <div className="flex items-center justify-between gap-3 border-b border-[#eee6dc] px-5 py-4"><h3 className="font-bold text-[#211a13]">{c.recentTitle}</h3><SampleBadge label={c.sample} /></div>
          {demoSales.map((row) => <div key={row.date + row.customer} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f2ece4] px-5 py-3 last:border-0"><div><div className="text-sm font-semibold text-[#30261b]">{row.product}</div><div className="mt-0.5 text-xs text-[#8b7c69]">{row.customer} · {row.platform}</div></div><div className="text-right"><div className="text-sm font-bold text-[#30261b]">{row.amount}</div><div className="text-[10px] text-[#8b7c69]">{row.date}</div></div></div>)}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#e4d9cb] bg-[#f0e7da] p-5"><div className="text-xs font-bold tracking-[0.12em] text-[#8b704e]">CUSTOMER INSIGHT</div><h3 className="mt-3 font-bold text-[#211a13]">{c.customerTitle}</h3><div className="mt-5 space-y-3 text-sm"><div className="flex justify-between gap-2"><span>Samira A.</span><strong>৳ 12,400</strong></div><div className="flex justify-between gap-2"><span>Rahim U.</span><strong>৳ 9,850</strong></div><div className="flex justify-between gap-2"><span>Nadia R.</span><strong>৳ 7,200</strong></div></div></div>
          <div className="rounded-2xl border border-[#e4d9cb] bg-[#fffdf9] p-5"><div className="text-xs font-bold tracking-[0.12em] text-[#8b704e]">PRODUCT INSIGHT</div><h3 className="mt-3 font-bold text-[#211a13]">{c.productTitle}</h3><div className="mt-5 space-y-3 text-sm"><div className="flex justify-between gap-2"><span>Cotton kurti</span><strong>42</strong></div><div className="flex justify-between gap-2"><span>Classic panjabi</span><strong>31</strong></div><div className="flex justify-between gap-2"><span>Linen shirt</span><strong>24</strong></div></div></div>
        </div>
      </div>
    </section>

    <section className="space-y-7">
      <div className="max-w-2xl space-y-2">
        <div className="text-xs font-bold tracking-[0.18em] text-[#927653]">{c.sectionLabel}</div>
        <h2 className="text-3xl font-bold leading-tight tracking-[-0.035em] text-[#1d1812] sm:text-4xl">{c.featureTitle}</h2>
        <p className="text-base leading-7 text-[#73695d]">{c.featureIntro}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {featureCards.map((feature, index) => (
          <m.div
            key={feature.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4, delay: index * 0.045 }}
            whileHover={{ y: -5 }}
            className="group"
          >
            <Link to={'/explore/' + feature.id} className="flex h-full min-h-[220px] flex-col rounded-2xl border border-[#e2d7c9] bg-[#fffdf9] p-6 shadow-[0_10px_28px_rgba(39,27,15,0.035)] transition-all duration-200 hover:border-[#b99569] hover:shadow-[0_18px_38px_rgba(39,27,15,0.09)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9b754d]">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f1e7d9] text-[#76563c] transition-transform duration-200 group-hover:scale-105">
                <feature.icon size={20} strokeWidth={1.7} />
              </span>
              <h3 className="mt-5 text-xl font-bold tracking-tight text-[#211a13]">{c[feature.label]}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-[#776c60]">{c[feature.description]}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#76563c]">
                {c.learnMore}
                <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </Link>
          </m.div>
        ))}
      </div>
    </section>

    <section className="rounded-[26px] border border-[#e2d7c9] bg-[#f0e7da] p-6 sm:p-9">
      <div className="max-w-2xl space-y-2">
        <div className="text-xs font-bold tracking-[0.18em] text-[#876747]">01 / 04</div>
        <h2 className="text-3xl font-bold tracking-[-0.035em] text-[#211a13] sm:text-4xl">{c.flowTitle}</h2>
        <p className="text-base leading-7 text-[#716454]">{c.flowIntro}</p>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { n: '01', icon: ShoppingCart, title: c.stepOne, text: c.stepOneText },
          { n: '02', icon: FileText, title: c.stepTwo, text: c.stepTwoText },
          { n: '03', icon: RotateCcw, title: c.stepThree, text: c.stepThreeText },
          { n: '04', icon: BarChart3, title: c.stepFour, text: c.stepFourText },
        ].map((step, index) => (
          <m.div key={step.n} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: index * 0.06 }} className="rounded-2xl border border-[#ddcbb3] bg-[#fffaf3] p-5">
            <div className="flex items-center justify-between text-xs font-bold text-[#91724f]">
              {step.n}<step.icon size={18} />
            </div>
            <h3 className="mt-5 text-lg font-bold text-[#241b12]">{step.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[#776b5d]">{step.text}</p>
          </m.div>
        ))}
      </div>
    </section>

    <section className="grid gap-4 lg:grid-cols-3">
      {[
        { icon: ShieldCheck, title: c.privacyTitle, text: c.privacyText },
        { icon: CloudOff, title: c.offlineTitle, text: c.offlineText },
        { icon: Store, title: c.languageTitle, text: c.languageText },
      ].map((item, index) => (
        <m.div key={item.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: index * 0.06 }} className="flex gap-4 rounded-2xl border border-[#e2d7c9] bg-[#fffdf9] p-5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1e7d9] text-[#76563c]"><item.icon size={18} /></span>
          <div><h3 className="font-bold text-[#211a13]">{item.title}</h3><p className="mt-1 text-sm leading-6 text-[#776c60]">{item.text}</p></div>
        </m.div>
      ))}
    </section>
  </div>
);

const FeaturePreview: React.FC<{
  section: Exclude<SectionKey, 'dashboard'>;
  c: (typeof words)['en'] | (typeof words)['bn'];
}> = ({ section, c }) => {
  if (section === 'sales') {
    return (
      <div className="overflow-hidden rounded-2xl border border-[#e5dbcf] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee6dc] px-5 py-4">
          <div className="font-bold">{c.sampleSalesHeading}</div><SampleBadge label={c.sample} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left">
            <thead className="bg-[#faf7f1] text-[11px] uppercase tracking-[0.08em] text-[#8a7c6a]">
              <tr>{[c.tableDate, c.tableCustomer, c.tableProduct, c.tablePlatform, c.tableAmount, c.tableStatus].map((head) => <th key={head} className="px-4 py-3 font-semibold">{head}</th>)}</tr>
            </thead>
            <tbody>{demoSales.map((row) => <tr key={row.date + row.customer} className="border-t border-[#f0e9df] text-sm text-[#2a241d]"><td className="whitespace-nowrap px-4 py-4 text-[#827565]">{row.date}</td><td className="whitespace-nowrap px-4 py-4 font-semibold">{row.customer}</td><td className="whitespace-nowrap px-4 py-4">{row.product}</td><td className="whitespace-nowrap px-4 py-4">{row.platform}</td><td className="whitespace-nowrap px-4 py-4 font-bold">{row.amount}</td><td className="whitespace-nowrap px-4 py-4"><span className="rounded-full bg-[#eaf1e8] px-2.5 py-1 text-xs font-semibold text-[#41633c]">{c.paid}</span></td></tr>)}</tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'invoices') {
    return (
      <div className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
        <div className="rounded-2xl border border-[#e5dbcf] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-start justify-between gap-3 border-b border-dashed border-[#d8cbb9] pb-5">
            <div><div className="text-[11px] font-bold tracking-[0.16em] text-[#9a805f]">{c.receiptFrom}</div><h3 className="mt-1 text-2xl font-bold tracking-tight">HISAB BUDDY STORE</h3><p className="mt-1 text-xs text-[#86796a]">Dhaka, Bangladesh</p></div>
            <SampleBadge label={c.sample} />
          </div>
          <div className="grid gap-4 border-b border-dashed border-[#d8cbb9] py-5 sm:grid-cols-2">
            <div><div className="text-xs text-[#8b7c69]">{c.receiptTo}</div><div className="mt-1 font-bold">Sample Customer</div></div>
            <div><div className="text-xs text-[#8b7c69]">{c.receiptAddress}</div><div className="mt-1 font-semibold">Mirpur, Dhaka</div></div>
          </div>
          <div className="flex items-center justify-between gap-3 py-5"><div><div className="font-bold">Sample order · 01 item</div><div className="text-xs text-[#86796a]">Invoice preview</div></div><div className="text-right"><div className="text-xs text-[#86796a]">{c.receiptAmount}</div><div className="text-2xl font-bold">৳ 1,850</div></div></div>
          <div className="rounded-xl bg-[#f7f1e8] px-4 py-3 text-center text-xs text-[#8a7254]">{c.receiptNote}</div>
        </div>
        <div className="flex flex-col justify-center rounded-2xl border border-[#e5dbcf] bg-[#f5eee4] p-6">
          <div className="text-xs font-bold tracking-[0.15em] text-[#947450]">INVOICE FLOW</div>
          <div className="mt-4 space-y-4">
            {[c.receiptTo, c.receiptAddress, c.receiptAmount].map((label, index) => <div key={label} className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e4d5c1] text-xs font-bold text-[#6f5438]">{index + 1}</span><span className="text-sm font-semibold text-[#3b3024]">{label}</span><CheckCircle2 className="ml-auto text-[#73875d]" size={17} /></div>)}
          </div>
        </div>
      </div>
    );
  }

  if (section === 'returns') {
    return (
      <div className="space-y-4">
        {[
          { product: 'Cotton kurti', customer: 'Samira A.', amount: '৳ 1,850', status: c.matched, matched: true },
          { product: 'Classic panjabi', customer: 'Rahim U.', amount: '৳ 2,400', status: c.unmatched, matched: false },
          { product: 'Linen shirt', customer: 'Nadia R.', amount: '৳ 1,650', status: c.matched, matched: true },
        ].map((row, index) => (
          <div key={row.product} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e5dbcf] bg-white p-5">
            <div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1e7d9] text-[#76563c]"><RotateCcw size={18} /></span><div><div className="font-bold text-[#282017]">{row.product}</div><div className="mt-1 text-xs text-[#86796a]">{row.customer} · {row.amount}</div></div></div>
            <span className={'rounded-full px-3 py-1.5 text-xs font-semibold ' + (row.matched ? 'bg-[#eaf1e8] text-[#41633c]' : 'bg-[#f6eddf] text-[#8a633d]')}>{row.status}</span>
          </div>
        ))}
        <div className="rounded-2xl border border-[#ddcbb3] bg-[#f5eee4] p-5 text-sm leading-6 text-[#6f5d49]">{c.calculationNote}</div>
      </div>
    );
  }

  if (section === 'revenue') {
    return (
      <div className="rounded-2xl border border-[#e5dbcf] bg-white p-6 sm:p-8">
        <SampleBadge label={c.sample} />
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#786b5d]">{c.grossSales}</span><strong className="text-lg">৳ 1,65,000</strong></div>
          <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#786b5d]">{c.returnedSales}</span><strong className="text-lg text-[#9a6b47]">− ৳ 16,500</strong></div>
          <div className="border-t border-dashed border-[#d8cbb9] pt-5"><div className="text-xs font-bold tracking-[0.12em] text-[#8b765d]">{c.netRevenue}</div><div className="mt-1 text-4xl font-bold tracking-tight text-[#20180f]">৳ 1,48,500</div></div>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[c.grossSales, c.returnedSales, c.netRevenue].map((item, index) => <div key={item} className="rounded-xl bg-[#f7f2ea] p-4"><div className="text-xs text-[#8b7c69]">{index + 1} / 3</div><div className="mt-2 text-sm font-bold text-[#33281c]">{item}</div></div>)}
        </div>
      </div>
    );
  }

  if (section === 'profit') {
    return (
      <div className="rounded-2xl border border-[#e5dbcf] bg-white p-6 sm:p-8">
        <SampleBadge label={c.sample} />
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#786b5d]">{c.grossProfit}</span><strong className="text-lg">৳ 49,200</strong></div>
          <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#786b5d]">{c.returnedProfit}</span><strong className="text-lg text-[#9a6b47]">− ৳ 6,400</strong></div>
          <div className="border-t border-dashed border-[#d8cbb9] pt-5"><div className="text-xs font-bold tracking-[0.12em] text-[#8b765d]">{c.netProfit}</div><div className="mt-1 text-4xl font-bold tracking-tight text-[#20180f]">৳ 42,800</div></div>
        </div>
        <div className="mt-7 flex h-3 overflow-hidden rounded-full bg-[#eee6dc]"><div className="w-[87%] bg-[#30271e]" /><div className="w-[13%] bg-[#bd9568]" /></div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#837565]"><span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#30271e]" />{c.netProfit}</span><span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#bd9568]" />{c.returnedProfit}</span></div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {[
        { icon: ShoppingCart, title: c.stepOne, text: c.stepOneText },
        { icon: FileText, title: c.stepTwo, text: c.stepTwoText },
        { icon: RotateCcw, title: c.stepThree, text: c.stepThreeText },
        { icon: CircleDollarSign, title: c.stepFour, text: c.stepFourText },
      ].map((step, index) => <div key={step.title} className="rounded-2xl border border-[#e5dbcf] bg-white p-6"><div className="flex items-center justify-between"><step.icon size={20} className="text-[#856544]" /><span className="text-xs font-bold text-[#9a805f]">0{index + 1}</span></div><h3 className="mt-5 text-lg font-bold">{step.title}</h3><p className="mt-2 text-sm leading-6 text-[#776c60]">{step.text}</p></div>)}
    </div>
  );
};

export const PublicExperience: React.FC = () => {
  const { section: sectionParam } = useParams<{ section?: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { lang } = useT();
  const { user, logout } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMessage, setAccountMessage] = useState('');
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const menuCloseRef = useRef<HTMLButtonElement>(null);
  const c = formatCopy(lang);

  const requestedSection = sectionParam || 'dashboard';
  const activeSection: SectionKey = navigation.some((item) => item.id === requestedSection)
    ? (requestedSection as SectionKey)
    : 'dashboard';

  useEffect(() => {
    const title = activeSection === 'dashboard' ? c.overview : c[activeSection];
    document.title = title + ' · HISAB BUDDY';
    window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' });
    setMenuOpen(false);
    setAccountMessage('');
  }, [activeSection, c, location.pathname, shouldReduceMotion]);

  useEffect(() => {
    if (!menuOpen) return;
    menuCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = document.getElementById('hisab-public-navigation');
      const focusable = dialog?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = oldOverflow;
      menuToggleRef.current?.focus();
    };
  }, [menuOpen]);

  const handleSignOut = async () => {
    setAccountMessage('');
    try {
      const result = await logout(false);
      if (result === 'signed_out') {
        setMenuOpen(false);
        navigate('/', { replace: true });
      } else {
        setAccountMessage(c.signOutPending);
      }
    } catch {
      setAccountMessage(c.signOutError);
    }
  };

  const activeSectionLabel = activeSection === 'dashboard' ? c.overview : c[activeSection];
  const pageTitle = activeSection === 'dashboard' ? c.dashboardTitle : c[activeSection];
  const pageDescription = activeSection === 'dashboard'
    ? c.dashboardIntro
    : ({
        sales: c.sampleDescriptionSales,
        invoices: c.sampleDescriptionInvoices,
        returns: c.sampleDescriptionReturns,
        revenue: c.sampleDescriptionRevenue,
        profit: c.sampleDescriptionProfit,
        purpose: c.sampleDescriptionPurpose,
        dashboard: c.dashboardIntro,
      }[activeSection]);

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#f7f3ec] text-[#211a13]">
      <LanguageToggle floating />

      <button
        type="button"
        ref={menuToggleRef}
        onClick={() => setMenuOpen(true)}
        aria-label={c.menu}
        aria-expanded={menuOpen}
        aria-controls="hisab-public-navigation"
        className="fixed left-4 top-4 z-[70] inline-flex min-h-12 items-center gap-2 rounded-full border border-[#d7c8b5] bg-[#fffdf9]/95 px-4 text-sm font-bold text-[#332619] shadow-[0_8px_26px_rgba(39,27,15,0.12)] backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:border-[#a98155] hover:shadow-[0_12px_32px_rgba(39,27,15,0.16)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8f6b45]"
      >
        <Menu size={18} />
        <span className="hidden sm:inline">{c.sectionLabel}</span>
      </button>

      <header className="sticky top-0 z-40 border-b border-[#e7ded2]/80 bg-[#f7f3ec]/85 pl-[76px] pr-[112px] backdrop-blur-xl sm:pl-24 sm:pr-44">
        <div className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between gap-4">
          <Link to="/" className="inline-flex min-w-0 flex-col leading-none" aria-label="HISAB BUDDY home">
            <span className="truncate text-sm font-black tracking-[0.19em] text-[#1d1710] sm:text-base">HISAB BUDDY</span>
            <span className="mt-1 text-[9px] font-semibold tracking-[0.16em] text-[#8a765e]">BUSINESS, IN BETTER ORDER</span>
          </Link>
          <div className="hidden items-center gap-2 text-xs text-[#857765] lg:flex">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} /> {c.noAccountNeeded}</span>
            <span className="h-1 w-1 rounded-full bg-[#b49b7a]" />
            <span>{c.sampleNote}</span>
          </div>
          <Link to={user ? '/dashboard' : '/signup'} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-[#211a13] px-4 py-2 text-xs font-bold text-[#fffaf2] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#58402a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#211a13] sm:text-sm">
            {user ? c.openWorkspace : c.createAccount}
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-4 pb-20 pt-7 sm:px-6 sm:pt-10 lg:px-10">
        {activeSection === 'dashboard' ? (
          <OverviewPage c={c} />
        ) : (
          <div className="space-y-9">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-3">
                <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8a765e] transition-colors hover:text-[#39291a]"><ChevronRight size={14} className="rotate-180" /> {c.goBack}</Link>
                <div className="flex flex-wrap items-center gap-2"><SampleBadge label={c.preview} /><SampleBadge label={c.sample} /></div>
                <h1 className="text-4xl font-bold tracking-[-0.04em] text-[#211a13] sm:text-5xl">{pageTitle}</h1>
                <p className="max-w-2xl text-base leading-7 text-[#74695d]">{pageDescription}</p>
              </div>
              <Link to="/signup" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#d7c8b5] bg-[#fffdf9] px-4 py-2 text-sm font-bold text-[#493723] transition-all hover:-translate-y-0.5 hover:border-[#a98155]"><UserPlus size={16} /> {c.createAccount}</Link>
            </div>

            <section className="grid gap-6 xl:grid-cols-[0.72fr_1.28fr]">
              <div className="rounded-[24px] bg-[#211a13] p-6 text-[#fff8ee] sm:p-8">
                <div className="text-xs font-bold tracking-[0.16em] text-[#c5a57b]">HISAB BUDDY / {activeSectionLabel.toUpperCase()}</div>
                <h2 className="mt-5 text-2xl font-bold leading-tight tracking-tight">{activeSection === 'sales' ? c.sampleSalesHeading : activeSection === 'invoices' ? c.sampleInvoicesHeading : activeSection === 'returns' ? c.sampleReturnsHeading : activeSection === 'revenue' ? c.sampleRevenueHeading : activeSection === 'profit' ? c.sampleProfitHeading : c.samplePurposeHeading}</h2>
                <p className="mt-4 text-sm leading-7 text-[#d1c4b2]">{pageDescription}</p>
                <div className="mt-7 flex items-center gap-2 text-xs text-[#d9be98]"><ShieldCheck size={15} /> {c.noAccountText}</div>
              </div>
              <FeaturePreview section={activeSection} c={c} />
            </section>
          </div>
        )}

        <section className="mt-16 rounded-[26px] border border-[#dfd2c1] bg-[#eee5d8] px-6 py-8 sm:mt-20 sm:px-10 sm:py-10">
          <div className="grid items-center gap-6 lg:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <div className="text-xs font-bold tracking-[0.17em] text-[#90714d]">{c.accountArea}</div>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.035em] text-[#211a13]">{c.footerTitle}</h2>
              <p className="mt-2 text-sm leading-6 text-[#74695d]">{c.footerText}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to={user ? '/dashboard' : '/signup'} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#211a13] px-5 py-3 text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-[#58402a]">{user ? c.openWorkspace : c.createAccount}<ArrowRight size={16} /></Link>
              {!user && <Link to="/login" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#c8b59c] px-5 py-3 text-sm font-bold text-[#493723] transition-colors hover:bg-white/50">{c.signIn}</Link>}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e6ddd1] px-5 py-7 text-center text-xs text-[#847766]">
        <div className="font-black tracking-[0.18em] text-[#3b2d1e]">HISAB BUDDY</div>
        <p className="mt-2">{c.sampleNote}</p>
      </footer>

      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-[80]">
            <m.button
              type="button"
              aria-label={c.close}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0.01 : 0.18 }}
              onClick={() => setMenuOpen(false)}
              className="absolute inset-0 h-full w-full cursor-default bg-[#19130e]/45 backdrop-blur-[3px]"
            />
            <m.aside
              id="hisab-public-navigation"
              role="dialog"
              aria-modal="true"
              aria-label={c.menu}
              initial={shouldReduceMotion ? { opacity: 0 } : { x: -320, opacity: 0.8 }}
              animate={{ x: 0, opacity: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { x: -320, opacity: 0.8 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34, duration: shouldReduceMotion ? 0.01 : undefined }}
              className="relative flex h-full w-[320px] max-w-[88vw] flex-col border-r border-[#54402a] bg-[#1d1812] text-[#faf5ec] shadow-[24px_0_80px_rgba(0,0,0,0.24)]"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
                <div><div className="text-sm font-black tracking-[0.18em]">HISAB BUDDY</div><div className="mt-1 text-[10px] tracking-[0.13em] text-[#b8a58e]">{c.menu}</div></div>
                <button ref={menuCloseRef} type="button" onClick={() => setMenuOpen(false)} aria-label={c.close} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#e8d9c5] transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5c9a3]"><X size={19} /></button>
              </div>

              <div className="px-5 pb-2 pt-5 text-[10px] font-bold tracking-[0.18em] text-[#b69a75]">{c.sectionLabel}</div>
              <nav aria-label={c.menu} className="flex-1 space-y-1 overflow-y-auto px-3 pb-5">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  const selected = item.id === activeSection;
                  return (
                    <Link
                      key={item.id}
                      to={item.path}
                      onClick={() => setMenuOpen(false)}
                      aria-current={selected ? 'page' : undefined}
                      className={'group flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5c9a3] ' + (selected ? 'bg-[#e5c9a3] font-bold text-[#21170e]' : 'text-[#e2d6c6] hover:translate-x-1 hover:bg-white/[0.07] hover:text-white')}
                    >
                      <Icon size={18} strokeWidth={1.7} />
                      <span className="flex-1">{c[item.label]}</span>
                      <ChevronRight size={15} className={selected ? 'opacity-70' : 'opacity-0 transition-opacity group-hover:opacity-70'} />
                    </Link>
                  );
                })}
              </nav>

              <div className="border-t border-white/10 p-4">
                {user ? (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#d6bd9d]"><ShieldCheck size={15} /> {c.accountPrivate}</div>
                    <div className="mt-2 break-all text-sm text-white">{user.email || user.displayName || 'Signed in'}</div>
                    <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#e5c9a3] px-4 text-sm font-bold text-[#21170e] transition-colors hover:bg-[#f0d9b8]"><LayoutDashboard size={16} /> {c.openWorkspace}</Link>
                    <button type="button" onClick={() => void handleSignOut()} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-white/15 px-4 text-sm font-semibold text-[#e5d9c9] transition-colors hover:bg-white/[0.07]"><LogOut size={16} /> {c.signOut}</button>
                    {accountMessage && <p role="status" className="mt-3 text-xs leading-5 text-[#e5c9a3]">{accountMessage}</p>}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                    <div className="text-sm font-bold text-white">{c.guestTitle}</div>
                    <p className="mt-1 text-xs leading-5 text-[#bdaf9d]">{c.guestText}</p>
                    <Link to="/signup" onClick={() => setMenuOpen(false)} className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#e5c9a3] px-4 text-sm font-bold text-[#21170e] transition-colors hover:bg-[#f0d9b8]"><UserPlus size={16} /> {c.createAccount}</Link>
                    <Link to="/login" onClick={() => setMenuOpen(false)} className="mt-2 flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/15 px-4 text-sm font-semibold text-[#e5d9c9] transition-colors hover:bg-white/[0.07]"><LogIn size={16} /> {c.signIn}</Link>
                  </div>
                )}
                <div className="px-2 pt-4 text-[10px] leading-5 text-[#a99a86]">{c.sampleNote}</div>
              </div>
            </m.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PublicExperience;
