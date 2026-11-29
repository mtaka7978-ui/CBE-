import { NotificationItem, QuickContact, TelebirrWallet, Transaction } from '../types/banking';

export const INITIAL_TELEBIRR_WALLET: TelebirrWallet = {
  holderName: 'Teka Wondimu',
  holderNameAm: 'ተካ ወንድሙ',
  phone: '0975782987',
  balanceEtb: 18450.5,
  endekiseEtb: 2500.0,
  sanduqEtb: 4200.0,
  rewardPoints: 340.0,
  kycLevel: 'Verified Tier 3',
  faydaLinked: false,
  faydaNumber: '',
};

export const INITIAL_TELEBIRR_TRANSACTIONS: Transaction[] = [
  {
    id: 'tb-101',
    reference: 'CK8294TP1M',
    title: 'Send Money · Blen Ermiyas',
    titleAm: 'ገንዘብ ላክ · ብሌን ኤርሚያስ',
    counterparty: 'Blen Ermiyas',
    accountOrPhone: '0921408255',
    category: 'transfer',
    direction: 'debit',
    amountEtb: 850.0,
    feeEtb: 2.0,
    timestamp: 'Nov 27, 2026 09:15 AM',
    note: 'Lunch & ride share',
    recipientPhone: '+251921408255',
    status: 'Completed',
  },
  {
    id: 'tb-102',
    reference: 'CK7410WB8N',
    title: 'Cash In via CBE Bank',
    titleAm: 'ከሲቢኢ ባንክ ገቢ',
    counterparty: 'CBE Account 1****3347',
    accountOrPhone: '1000284913347',
    category: 'income',
    direction: 'credit',
    amountEtb: 5000.0,
    feeEtb: 0,
    timestamp: 'Nov 26, 2026 04:40 PM',
    note: 'Wallet top up',
    status: 'Completed',
  },
  {
    id: 'tb-103',
    reference: 'CK6109PK4R',
    title: 'Ethio Telecom 5GB Package',
    titleAm: 'የኢትዮ ቴሌኮም 5GB ፓኬጅ',
    counterparty: '0975782987',
    accountOrPhone: '0975782987',
    category: 'airtime',
    direction: 'debit',
    amountEtb: 245.0,
    feeEtb: 0,
    timestamp: 'Nov 25, 2026 11:20 AM',
    note: 'Up to 35% bonus data',
    status: 'Completed',
  },
  {
    id: 'tb-104',
    reference: 'CK5092MR7V',
    title: 'Zemen GEBEYA · Order #4091',
    titleAm: 'ዘመን ገበያ · ትዕዛዝ #4091',
    counterparty: 'Zemen GEBEYA',
    accountOrPhone: '882914',
    category: 'merchant',
    direction: 'debit',
    amountEtb: 1320.0,
    feeEtb: 0,
    timestamp: 'Nov 24, 2026 06:05 PM',
    note: 'Electronics & groceries',
    status: 'Completed',
  },
];

export const INITIAL_TELEBIRR_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'tbn-1',
    title: '127 · Cash In Confirmed',
    titleAm: '127 · ገቢ ተረጋግጧል',
    detail: 'You received ETB 5,000.00 from CBE Account 1****3347. Balance: ETB 18,450.50.',
    detailAm: '5,000.00 ብር ከሲቢኢ ሂሳብ 1****3347 ወደ ቴሌብር ገብቷል።',
    timeAgo: '1d ago',
    read: false,
  },
  {
    id: 'tbn-2',
    title: '127 · Up to 35% Package Bonus',
    titleAm: '127 · እስከ 35% የፓኬጅ ቦነስ',
    detail: 'Enjoy up to 35% extra data & voice when buying Ethio Telecom packages on telebirr SuperApp.',
    detailAm: 'በቴሌብር ሱፐርአፕ የኢትዮ ቴሌኮም ፓኬጅ ሲገዙ እስከ 35% ተጨማሪ ቦነስ ያግኙ።',
    timeAgo: '2d ago',
    read: true,
  },
];

export const TELEBIRR_CONTACTS: QuickContact[] = [
  {
    id: 'tc-1',
    name: 'Blen Ermiyas',
    nameAm: 'ብሌን ኤርሚያስ',
    accountNumber: '0921408255',
    phone: '0921408255',
    initials: 'BE',
  },
  {
    id: 'tc-2',
    name: 'Tigist Assefa',
    nameAm: 'ትግስት አሰፋ',
    accountNumber: '0911204511',
    phone: '0911204511',
    initials: 'TA',
  },
  {
    id: 'tc-3',
    name: 'Dawit Mekonnen',
    nameAm: 'ዳዊት መኮንን',
    accountNumber: '0912884102',
    phone: '0912884102',
    initials: 'DM',
  },
  {
    id: 'tc-4',
    name: 'Selamawit Tadesse',
    nameAm: 'ሰላማዊት ታደሰ',
    accountNumber: '0913550291',
    phone: '0913550291',
    initials: 'ST',
  },
];

export const TELEBIRR_BANKS = [
  { id: 'cbe', name: 'Commercial Bank of Ethiopia (CBE)', fee: 5 },
  { id: 'dashen', name: 'Dashen Bank', fee: 8 },
  { id: 'siinqee', name: 'Siinqee Bank', fee: 8 },
  { id: 'awash', name: 'Awash Bank', fee: 8 },
  { id: 'abyssinia', name: 'Bank of Abyssinia', fee: 8 },
  { id: 'coop', name: 'Cooperative Bank of Oromia', fee: 8 },
  { id: 'hibret', name: 'Hibret Bank', fee: 8 },
];

export const TELEBIRR_PACKAGES = [
  { id: 'air-25', label: '25 ETB Airtime', amount: 25 },
  { id: 'air-50', label: '50 ETB Airtime', amount: 50 },
  { id: 'air-100', label: '100 ETB Airtime', amount: 100 },
  { id: 'pkg-week', label: '1.5GB Weekly (+35%)', amount: 95 },
  { id: 'pkg-month', label: '6.5GB Monthly (+35%)', amount: 245 },
  { id: 'pkg-voice', label: '500 Min Voice + SMS', amount: 150 },
];

export const TELEBIRR_BILLERS = [
  { id: 'eeu', name: 'EEU · Electric Utility', sampleDue: 640, fee: 3 },
  { id: 'aawsa', name: 'AAWSA · Addis Water', sampleDue: 215, fee: 3 },
  { id: 'postpaid', name: 'Ethio Telecom · Postpaid / Fiber', sampleDue: 1490, fee: 0 },
  { id: 'dstv', name: 'DStv Ethiopia', sampleDue: 1150, fee: 0 },
  { id: 'ethiopian', name: 'Ethiopian Airlines', sampleDue: 4850, fee: 0 },
  { id: 'traffic', name: 'Traffic Management Penalty', sampleDue: 500, fee: 2 },
];

export const ZEMEN_GEBEYA_ITEMS = [
  { id: 'zg-1', name: 'Samsung Galaxy Buds2', price: 3450, seller: 'Zemen Electronics', merchantId: '884102' },
  { id: 'zg-2', name: 'Buna Roasted Beans (2kg)', price: 1280, seller: 'Kaffa Coffee Co.', merchantId: '881940' },
  { id: 'zg-3', name: 'Ethio Telecom 4G MiFi Router', price: 2950, seller: 'Ethio Shop Official', merchantId: '880127' },
  { id: 'zg-4', name: 'Ethiopian Cotton Habesha Kemis', price: 4200, seller: 'Shiro Meda Craft', merchantId: '885320' },
];
