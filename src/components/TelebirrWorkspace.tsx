import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  Building2,
  Check,
  ChevronDown,
  Copy,
  Delete,
  Eye,
  EyeOff,
  Globe,
  Home,
  LayoutGrid,
  LogOut,
  MapPin,
  MessageSquare,
  Phone,
  QrCode,
  Receipt,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Scan,
  ScanLine,
  Search,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  AppPlatform,
  Language,
  NotificationItem,
  TelebirrServiceId,
  TelebirrWallet,
  Transaction,
  TransactionCategory,
} from '../types/banking';
import {
  INITIAL_TELEBIRR_NOTIFICATIONS,
  INITIAL_TELEBIRR_TRANSACTIONS,
  INITIAL_TELEBIRR_WALLET,
  TELEBIRR_BANKS,
  TELEBIRR_BILLERS,
  TELEBIRR_CONTACTS,
  TELEBIRR_PACKAGES,
  ZEMEN_GEBEYA_ITEMS,
} from '../data/mockTelebirr';
import { QR_PRESETS } from '../data/mockBanking';
import {
  buildTelebirrSmsText,
  formatCbeAmount,
  formatEtb,
  generateTelebirrReference,
} from '../utils/formatters';
import { EthioTelecomLogo, TelebirrLogo } from './TelebirrLogo';
import { QrMatrix } from './QrMatrix';
import { PWAInstallButton } from './PWAInstallButton';
import { OfflineIndicator } from './OfflineIndicator';

const TELEBIRR_STORAGE_KEY = 'telebirr_superapp_state_v2';

type SuperAppTab = 'home' | 'payment' | 'apps' | 'engage' | 'account';
type AuthStage = 'splash' | 'login' | 'pin' | 'loading' | 'home';

interface TelebirrPersistedState {
  wallet: TelebirrWallet;
  transactions: Transaction[];
  notifications: NotificationItem[];
  hideBalanceOnStart: boolean;
  isLoggedIn: boolean;
}

type TelebirrModal =
  | {
      type: 'service';
      serviceId: TelebirrServiceId;
      presetRecipient?: string;
      presetPhone?: string;
      presetAmount?: number;
      presetBankId?: string;
    }
  | { type: 'qr'; mode: 'scan' | 'myqr' }
  | { type: 'receipt'; transaction: Transaction }
  | { type: 'notifications' }
  | { type: 'agents' }
  | { type: 'info'; title: string; body: string }
  | null;

interface TelebirrWorkspaceProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onSwitchPlatform: (platform: AppPlatform) => void;
}

function loadTelebirrState(): TelebirrPersistedState {
  try {
    const raw = localStorage.getItem(TELEBIRR_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TelebirrPersistedState>;
      if (parsed.wallet && Array.isArray(parsed.transactions)) {
        const wallet: TelebirrWallet = {
          ...INITIAL_TELEBIRR_WALLET,
          ...parsed.wallet,
          balanceEtb:
            typeof parsed.wallet.balanceEtb === 'number' && Number.isFinite(parsed.wallet.balanceEtb)
              ? parsed.wallet.balanceEtb
              : INITIAL_TELEBIRR_WALLET.balanceEtb,
          endekiseEtb:
            typeof parsed.wallet.endekiseEtb === 'number' && Number.isFinite(parsed.wallet.endekiseEtb)
              ? parsed.wallet.endekiseEtb
              : INITIAL_TELEBIRR_WALLET.endekiseEtb,
          sanduqEtb:
            typeof parsed.wallet.sanduqEtb === 'number' && Number.isFinite(parsed.wallet.sanduqEtb)
              ? parsed.wallet.sanduqEtb
              : INITIAL_TELEBIRR_WALLET.sanduqEtb,
          rewardPoints:
            typeof parsed.wallet.rewardPoints === 'number' && Number.isFinite(parsed.wallet.rewardPoints)
              ? parsed.wallet.rewardPoints
              : INITIAL_TELEBIRR_WALLET.rewardPoints,
        };
        const transactions: Transaction[] = parsed.transactions
          .filter(
            (item): item is Transaction =>
              Boolean(
                item &&
                  typeof item.id === 'string' &&
                  typeof item.amountEtb === 'number' &&
                  Number.isFinite(item.amountEtb)
              )
          )
          .map((item) => ({
            ...item,
            reference: typeof item.reference === 'string' ? item.reference : 'CK00000000',
            title: typeof item.title === 'string' ? item.title : 'telebirr Payment',
            titleAm: typeof item.titleAm === 'string' ? item.titleAm : 'የቴሌብር ክፍያ',
            counterparty: typeof item.counterparty === 'string' ? item.counterparty : 'Recipient',
            accountOrPhone: typeof item.accountOrPhone === 'string' ? item.accountOrPhone : '',
            feeEtb: typeof item.feeEtb === 'number' && Number.isFinite(item.feeEtb) ? item.feeEtb : 0,
            timestamp: typeof item.timestamp === 'string' ? item.timestamp : '',
            direction: item.direction === 'credit' ? 'credit' : 'debit',
            status: item.status === 'Pending' ? 'Pending' : 'Completed',
          }));
        const notifications = Array.isArray(parsed.notifications)
          ? parsed.notifications.filter(
              (n): n is NotificationItem =>
                Boolean(n && typeof n.id === 'string' && typeof n.title === 'string')
            )
          : INITIAL_TELEBIRR_NOTIFICATIONS;
        return {
          wallet,
          transactions,
          notifications,
          hideBalanceOnStart:
            typeof parsed.hideBalanceOnStart === 'boolean' ? parsed.hideBalanceOnStart : true,
          isLoggedIn: Boolean(parsed.isLoggedIn),
        };
      }
    }
  } catch {
    // Fallback to initial defaults
  }
  return {
    wallet: INITIAL_TELEBIRR_WALLET,
    transactions: INITIAL_TELEBIRR_TRANSACTIONS,
    notifications: INITIAL_TELEBIRR_NOTIFICATIONS,
    hideBalanceOnStart: true,
    isLoggedIn: false,
  };
}

export const TelebirrWorkspace: React.FC<TelebirrWorkspaceProps> = ({
  language,
  onChangeLanguage,
  onSwitchPlatform,
}) => {
  const [initial] = useState<TelebirrPersistedState>(() => loadTelebirrState());
  const [wallet, setWallet] = useState<TelebirrWallet>(initial.wallet);
  const [transactions, setTransactions] = useState<Transaction[]>(initial.transactions);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initial.notifications);
  const [hideBalanceOnStart, setHideBalanceOnStart] = useState<boolean>(initial.hideBalanceOnStart);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(initial.isLoggedIn);
  const [authStage, setAuthStage] = useState<AuthStage>(() =>
    initial.isLoggedIn ? 'home' : 'splash'
  );

  // Login & PIN flow state
  const [loginPhoneInput, setLoginPhoneInput] = useState(() =>
    initial.wallet.phone.replace(/^0/, '')
  );
  const [isLoginLoading, setIsLoginLoading] = useState(false);
  const [pinDigits, setPinDigits] = useState('');

  // Home & navigation state
  const [activeTab, setActiveTab] = useState<SuperAppTab>('home');
  const [qrMode, setQrMode] = useState<'scan' | 'myqr'>('scan');
  const [qrRequestAmount, setQrRequestAmount] = useState('');
  const [showMainBalance, setShowMainBalance] = useState<boolean>(!initial.hideBalanceOnStart);
  const [showEndekise, setShowEndekise] = useState<boolean>(false);
  const [showReward, setShowReward] = useState<boolean>(false);
  const [bannerSlide, setBannerSlide] = useState<0 | 1>(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'income' | 'transfers' | 'bills'>('all');
  const [modal, setModal] = useState<TelebirrModal>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Service form states
  const [recipientName, setRecipientName] = useState('');
  const [recipientAccountOrPhone, setRecipientAccountOrPhone] = useState('');
  const [recipientBalance, setRecipientBalance] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [pin, setPin] = useState('1234');
  const [bankId, setBankId] = useState(TELEBIRR_BANKS[0].id);
  const [billerId, setBillerId] = useState(TELEBIRR_BILLERS[0].id);
  const [billRef, setBillRef] = useState(initial.wallet.phone);
  const [sanduqMode, setSanduqMode] = useState<'save' | 'loan'>('loan');
  const [cashMode, setCashMode] = useState<'cashin' | 'cashout'>('cashin');
  const [cashoutCode, setCashoutCode] = useState<string | null>(null);
  const [faydaInput, setFaydaInput] = useState(initial.wallet.faydaNumber || '');
  const [formError, setFormError] = useState<string | null>(null);

  // Account edit states
  const [editHolderName, setEditHolderName] = useState(initial.wallet.holderName);
  const [editPhone, setEditPhone] = useState(initial.wallet.phone);

  // Receipt states
  const [showReceiptSms, setShowReceiptSms] = useState(false);
  const [showQrPayload, setShowQrPayload] = useState(false);
  const [receiptSmsPhone, setReceiptSmsPhone] = useState('');
  const [receiptSmsBalance, setReceiptSmsBalance] = useState('');
  const [smsCopied, setSmsCopied] = useState(false);
  const [receiptFeedback, setReceiptFeedback] = useState<string | null>(null);

  const isAm = language === 'am';
  const unreadCount = notifications.filter((n) => !n.read).length;
  const firstName = (isAm ? wallet.holderNameAm : wallet.holderName).split(' ')[0] || 'Teka';

  useEffect(() => {
    try {
      const payload: TelebirrPersistedState = {
        wallet,
        transactions,
        notifications,
        hideBalanceOnStart,
        isLoggedIn,
      };
      localStorage.setItem(TELEBIRR_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [wallet, transactions, notifications, hideBalanceOnStart, isLoggedIn]);

  // Splash -> Login auto-transition
  useEffect(() => {
    if (authStage !== 'splash') return;
    const t = setTimeout(() => setAuthStage('login'), 900);
    return () => clearTimeout(t);
  }, [authStage]);

  // Banner carousel rotation (Fayda <-> Zemen GEBEYA)
  useEffect(() => {
    if (authStage !== 'home' || activeTab !== 'home') return;
    const timer = setInterval(() => {
      setBannerSlide((prev) => (prev === 0 ? 1 : 0));
    }, 4500);
    return () => clearInterval(timer);
  }, [authStage, activeTab]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  const modalKey =
    modal?.type === 'receipt'
      ? `receipt:${modal.transaction.id}`
      : modal?.type === 'service'
        ? `service:${modal.serviceId}:${modal.presetBankId ?? ''}:${modal.presetRecipient ?? ''}:${modal.presetAmount ?? ''}`
        : modal?.type === 'qr'
          ? `qr:${modal.mode}`
          : modal?.type ?? 'none';

  useEffect(() => {
    setFormError(null);
    setCashoutCode(null);
    setShowReceiptSms(false);
    setShowQrPayload(false);
    setSmsCopied(false);
    setReceiptFeedback(null);

    if (modal?.type === 'qr') {
      setQrMode(modal.mode);
    }
    if (modal?.type === 'receipt') {
      setReceiptSmsPhone(modal.transaction.recipientPhone ?? modal.transaction.accountOrPhone ?? '');
      const initialBal =
        modal.transaction.recipientBalanceEtb ??
        modal.transaction.balanceAfterEtb ??
        wallet.balanceEtb;
      setReceiptSmsBalance(formatCbeAmount(initialBal));
    }
    if (modal?.type === 'service') {
      setRecipientName(modal.presetRecipient ?? '');
      setRecipientAccountOrPhone(
        modal.presetPhone ??
          (modal.serviceId === 'airtime' ? wallet.phone : modal.serviceId === 'merchant' ? '882914' : '')
      );
      setRecipientBalance('');
      setAmount(modal.presetAmount ? String(modal.presetAmount) : '');
      setNote('');
      if (modal.presetBankId) {
        setBankId(modal.presetBankId);
      } else {
        setBankId(TELEBIRR_BANKS[0].id);
      }
      if (modal.serviceId === 'bills') {
        const selected = TELEBIRR_BILLERS[0];
        setBillerId(selected.id);
        setAmount(String(modal.presetAmount ?? selected.sampleDue));
      }
      if (modal.serviceId === 'cashout') {
        setCashMode('cashout');
        if (!modal.presetAmount) setAmount('1000');
      }
      if (modal.serviceId === 'cashin') {
        setCashMode('cashin');
        if (!modal.presetAmount) setAmount('2500');
      }
      if (modal.serviceId === 'sanduq' && !modal.presetAmount) {
        setAmount('1500');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalKey]);

  const handleLoginNext = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = loginPhoneInput.replace(/\D/g, '');
    if (digits.length >= 9) {
      const normalized = digits.startsWith('0') ? digits : `0${digits}`;
      setWallet((prev) => ({ ...prev, phone: normalized }));
      setEditPhone(normalized);
      setBillRef(normalized);
    }
    setIsLoginLoading(true);
    setTimeout(() => {
      setIsLoginLoading(false);
      setPinDigits('');
      setAuthStage('pin');
    }, 350);
  };

  const completePinEntry = () => {
    setAuthStage('loading');
    setTimeout(() => {
      setIsLoggedIn(true);
      setAuthStage('home');
    }, 650);
  };

  const handlePinKey = (digit: string) => {
    if (pinDigits.length >= 4) return;
    const next = pinDigits + digit;
    setPinDigits(next);
    if (next.length === 4) {
      setTimeout(() => completePinEntry(), 180);
    }
  };

  const handleOpenService = (
    serviceId: TelebirrServiceId,
    presetRecipient?: string,
    presetPhone?: string,
    presetAmount?: number,
    presetBankId?: string
  ) => {
    setModal({
      type: 'service',
      serviceId,
      presetRecipient,
      presetPhone,
      presetAmount,
      presetBankId,
    });
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setToast(isAm ? 'የቴሌብር ሂሳብ ታድሷል' : 'telebirr SuperApp synced');
    }, 450);
  };

  const executeTelebirrTransaction = (payload: {
    title: string;
    titleAm: string;
    counterparty: string;
    accountOrPhone: string;
    category: TransactionCategory;
    direction: 'debit' | 'credit';
    amountEtb: number;
    feeEtb: number;
    note?: string;
    recipientPhone?: string;
    recipientBalanceEtb?: number;
    sanduqDelta?: number;
  }): Transaction | null => {
    const totalDelta = payload.amountEtb + payload.feeEtb;
    if (payload.direction === 'debit' && totalDelta > wallet.balanceEtb) {
      return null;
    }

    const newBalance = Number(
      (payload.direction === 'credit'
        ? wallet.balanceEtb + payload.amountEtb
        : wallet.balanceEtb - totalDelta
      ).toFixed(2)
    );
    const newSanduq = Number((wallet.sanduqEtb + (payload.sanduqDelta ?? 0)).toFixed(2));

    const now = new Date();
    const datePart = now.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
    const timePart = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const timestamp = `${datePart} ${timePart}`;
    const reference = generateTelebirrReference();

    const tx: Transaction = {
      id: `tb-${Date.now()}`,
      reference,
      title: payload.title,
      titleAm: payload.titleAm,
      counterparty: payload.counterparty,
      accountOrPhone: payload.accountOrPhone,
      category: payload.category,
      direction: payload.direction,
      amountEtb: payload.amountEtb,
      feeEtb: payload.feeEtb,
      timestamp,
      note: payload.note,
      recipientPhone: payload.recipientPhone,
      recipientBalanceEtb: payload.recipientBalanceEtb,
      balanceAfterEtb: newBalance,
      status: 'Completed',
    };

    const smsText = buildTelebirrSmsText({
      holderName: payload.direction === 'debit' ? payload.counterparty : wallet.holderName,
      senderPhone: `251${wallet.phone.replace(/^0/, '')}`,
      amountEtb: payload.amountEtb,
      feeEtb: payload.feeEtb,
      currentBalanceEtb: payload.recipientBalanceEtb ?? newBalance,
      reference,
      timestamp,
      direction: payload.direction,
      counterparty: payload.counterparty,
    });

    setWallet((prev) => ({
      ...prev,
      balanceEtb: newBalance,
      sanduqEtb: Math.max(0, newSanduq),
      rewardPoints: Number((prev.rewardPoints + Math.max(2, payload.amountEtb * 0.01)).toFixed(2)),
    }));
    setTransactions((prev) => [tx, ...prev]);
    setNotifications((prev) => [
      {
        id: `tbn-${Date.now()}`,
        title: `127 · ${payload.title}`,
        titleAm: `127 · ${payload.titleAm}`,
        detail: smsText,
        detailAm: smsText,
        timeAgo: 'Just now',
        read: false,
      },
      ...prev,
    ]);
    setToast(isAm ? 'ክፍያው ተሳክቷል' : 'Transaction completed');
    return tx;
  };

  const handleUpdateTransactionSms = (
    txId: string,
    patch: { recipientPhone?: string; recipientBalanceEtb?: number }
  ) => {
    setTransactions((prev) => prev.map((item) => (item.id === txId ? { ...item, ...patch } : item)));
    setModal((prev) =>
      prev?.type === 'receipt' && prev.transaction.id === txId
        ? { ...prev, transaction: { ...prev.transaction, ...patch } }
        : prev
    );
  };

  const handleSubmitService = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (modal?.type !== 'service') return;

    const s = modal.serviceId;
    if (s === 'fayda') {
      const cleaned = faydaInput.replace(/\s+/g, '');
      if (cleaned.length < 8) {
        setFormError(isAm ? 'እባክዎ ትክክለኛ የፋይዳ ቁጥር ያስገቡ' : 'Enter a valid Fayda FAN / FIN number.');
        return;
      }
      setWallet((prev) => ({ ...prev, faydaLinked: true, faydaNumber: cleaned }));
      setToast(isAm ? 'የፋይዳ መታወቂያ ከቴሌብር ጋር ተገናኝቷል' : 'Fayda ID linked to telebirr');
      setModal(null);
      return;
    }

    const effectiveCash = s === 'cashin' || s === 'cashout' ? cashMode : s;
    const numAmount = Number(amount);
    if (!numAmount || Number.isNaN(numAmount) || numAmount <= 0) {
      setFormError(isAm ? 'ከ0 ብር በላይ ትክክለኛ መጠን ያስገቡ።' : 'Enter a valid amount greater than 0 ETB.');
      return;
    }

    let feeEtb = 0;
    if (effectiveCash === 'send') feeEtb = numAmount >= 500 ? 2.0 : 1.0;
    else if (effectiveCash === 'bank') feeEtb = TELEBIRR_BANKS.find((b) => b.id === bankId)?.fee ?? 5;
    else if (effectiveCash === 'bills') feeEtb = TELEBIRR_BILLERS.find((b) => b.id === billerId)?.fee ?? 0;
    else if (effectiveCash === 'cashout') feeEtb = 5;

    const isCredit = effectiveCash === 'cashin' || (effectiveCash === 'sanduq' && sanduqMode === 'loan');
    if (!isCredit && numAmount + feeEtb > wallet.balanceEtb) {
      setFormError(isAm ? 'መጠኑ ካለዎት የቴሌብር ቀሪ ሂሳብ ይበልጣል።' : 'Amount exceeds your telebirr balance.');
      return;
    }

    if (effectiveCash === 'cashout') {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const tx = executeTelebirrTransaction({
        title: 'Agent Cash Out',
        titleAm: 'ጥሬ ገንዘብ ማውጣት',
        counterparty: `Agent Token #${code}`,
        accountOrPhone: wallet.phone,
        category: 'cashout',
        direction: 'debit',
        amountEtb: numAmount,
        feeEtb: 5,
        note: 'Valid 30 mins at any telebirr Agent',
      });
      if (tx) setCashoutCode(code);
      return;
    }

    let created: Transaction | null = null;
    if (effectiveCash === 'send') {
      const targetName = recipientName.trim() || 'Blen Ermiyas';
      const targetPhone = recipientAccountOrPhone.trim() || '0921408255';
      const cleanedBal = recipientBalance.replace(/,/g, '').trim();
      const parsedBal =
        cleanedBal !== '' && !Number.isNaN(Number(cleanedBal)) ? Number(cleanedBal) : undefined;
      created = executeTelebirrTransaction({
        title: `Send Money · ${targetName}`,
        titleAm: `ገንዘብ ላክ · ${targetName}`,
        counterparty: targetName,
        accountOrPhone: targetPhone,
        category: 'transfer',
        direction: 'debit',
        amountEtb: numAmount,
        feeEtb,
        note: note.trim() || 'telebirr P2P transfer',
        recipientPhone: targetPhone,
        recipientBalanceEtb: parsedBal,
      });
    } else if (effectiveCash === 'bank') {
      const bank = TELEBIRR_BANKS.find((b) => b.id === bankId)!;
      const acct = recipientAccountOrPhone.trim() || '1000284913347';
      const holder = recipientName.trim() || bank.name;
      created = executeTelebirrTransaction({
        title: `Transfer to ${bank.name}`,
        titleAm: `ወደ ${bank.name} ዝውውር`,
        counterparty: holder,
        accountOrPhone: acct,
        category: 'transfer',
        direction: 'debit',
        amountEtb: numAmount,
        feeEtb,
        note: note.trim() || `To ${bank.name}`,
      });
    } else if (effectiveCash === 'airtime') {
      const phone = recipientAccountOrPhone.trim() || wallet.phone;
      created = executeTelebirrTransaction({
        title: `Airtime / Package · ${phone}`,
        titleAm: `አየር ሰዓት / ፓኬጅ · ${phone}`,
        counterparty: phone,
        accountOrPhone: phone,
        category: 'airtime',
        direction: 'debit',
        amountEtb: numAmount,
        feeEtb: 0,
        note: note.trim() || 'Ethio Telecom Package (+35% bonus)',
        recipientPhone: phone,
      });
    } else if (effectiveCash === 'merchant' || effectiveCash === 'zemen') {
      const till = recipientAccountOrPhone.trim() || '882914';
      const merchName =
        recipientName.trim() || (effectiveCash === 'zemen' ? 'Zemen GEBEYA' : `Merchant #${till}`);
      created = executeTelebirrTransaction({
        title: merchName,
        titleAm: merchName,
        counterparty: effectiveCash === 'zemen' ? 'Zemen GEBEYA' : `Till ${till}`,
        accountOrPhone: till,
        category: 'merchant',
        direction: 'debit',
        amountEtb: numAmount,
        feeEtb: 0,
        note: note.trim() || 'telebirr Merchant Pay',
      });
    } else if (effectiveCash === 'bills') {
      const biller = TELEBIRR_BILLERS.find((b) => b.id === billerId)!;
      created = executeTelebirrTransaction({
        title: biller.name,
        titleAm: biller.name,
        counterparty: `Ref ${billRef || wallet.phone}`,
        accountOrPhone: billRef || wallet.phone,
        category: 'bill',
        direction: 'debit',
        amountEtb: numAmount,
        feeEtb,
        note: note.trim() || 'telebirr Bill Payment',
      });
    } else if (effectiveCash === 'cashin') {
      const bank = TELEBIRR_BANKS.find((b) => b.id === bankId)!;
      created = executeTelebirrTransaction({
        title: `Cash In · ${bank.name}`,
        titleAm: `ከ${bank.name} ገቢ`,
        counterparty: bank.name,
        accountOrPhone: recipientAccountOrPhone.trim() || '1000284913347',
        category: 'income',
        direction: 'credit',
        amountEtb: numAmount,
        feeEtb: 0,
        note: note.trim() || 'telebirr Cash In',
      });
    } else if (effectiveCash === 'sanduq') {
      if (sanduqMode === 'save') {
        created = executeTelebirrTransaction({
          title: 'telebirr Sanduq Deposit',
          titleAm: 'የቴሌብር ሳንዱቅ ቁጠባ',
          counterparty: 'Sanduq Savings',
          accountOrPhone: wallet.phone,
          category: 'transfer',
          direction: 'debit',
          amountEtb: numAmount,
          feeEtb: 0,
          note: 'Transferred to Sanduq savings',
          sanduqDelta: numAmount,
        });
      } else {
        created = executeTelebirrTransaction({
          title: 'Endekise Micro-Loan',
          titleAm: 'የቴሌብር እንዴኪሴ ብድር',
          counterparty: 'telebirr Endekise',
          accountOrPhone: wallet.phone,
          category: 'loan',
          direction: 'credit',
          amountEtb: numAmount,
          feeEtb: 0,
          note: 'Instant telebirr Endekise loan',
        });
      }
    }

    if (created) {
      setModal({ type: 'receipt', transaction: created });
    }
  };

  const handleDownloadReceipt = (tx: Transaction) => {
    const content = [
      'ETHIO TELECOM · TELEBIRR SUPERAPP RECEIPT',
      '----------------------------------------',
      `Transaction Number: ${tx.reference}`,
      `Status:             Completed`,
      `Date & Time:        ${tx.timestamp}`,
      `From / Sender:      ${tx.direction === 'debit' ? `${wallet.holderName} (${wallet.phone})` : tx.counterparty}`,
      `To / Receiver:      ${tx.direction === 'debit' ? `${tx.counterparty} (${tx.accountOrPhone})` : `${wallet.holderName} (${wallet.phone})`}`,
      `Amount:             ${tx.amountEtb.toFixed(2)} ETB`,
      `Service Fee:        ${tx.feeEtb.toFixed(2)} ETB`,
      `Total Paid:         ${(tx.amountEtb + tx.feeEtb).toFixed(2)} ETB`,
      tx.note ? `Note:               ${tx.note}` : '',
      '----------------------------------------',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tx.reference}-telebirr-receipt.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setReceiptFeedback(isAm ? 'ደረሰኝ ተቀምጧል' : 'Receipt saved');
    setTimeout(() => setReceiptFeedback(null), 2000);
  };

  const handleScreenshotReceipt = async (tx: Transaction, qrPayload: string) => {
    try {
      const qrDataUrl = await QRCode.toDataURL(qrPayload, {
        width: 360,
        margin: 1,
        color: { dark: '#111111', light: '#FFFFFF' },
      });

      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 2340;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const buildRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y, w, h, r);
        } else {
          ctx.moveTo(x + r, y);
          ctx.lineTo(x + w - r, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + r);
          ctx.lineTo(x + w, y + h - r);
          ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
          ctx.lineTo(x + r, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - r);
          ctx.lineTo(x, y + r);
          ctx.quadraticCurveTo(x, y, x + r, y);
          ctx.closePath();
        }
      };

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 1080, 2340);

      const grad = ctx.createLinearGradient(0, 0, 1080, 500);
      grad.addColorStop(0, '#8DC63F');
      grad.addColorStop(1, '#0072BC');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 500);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 54px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('telebirr SuperApp', 72, 200);
      ctx.font = '400 32px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillText('Transaction Successful', 72, 256);

      ctx.fillStyle = '#FFFFFF';
      buildRoundedRect(0, 384, 1080, 1956, 96);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(540, 382, 126, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(540, 382, 112, 0, Math.PI * 2);
      ctx.fillStyle = '#8DC63F';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(488, 384);
      ctx.lineTo(525, 421);
      ctx.lineTo(594, 345);
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 68px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(
        `${tx.direction === 'credit' ? '+' : '-'}${formatCbeAmount(tx.amountEtb)} ETB`,
        540,
        610
      );
      ctx.fillStyle = '#6DAD2B';
      ctx.font = '600 34px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('Completed', 540, 668);

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.1)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#F4F7FA';
      buildRoundedRect(56, 730, 968, 1180, 40);
      ctx.fill();
      ctx.restore();

      const rows: [string, string][] = [
        ['Transaction Number', tx.reference],
        ['Transaction Time', tx.timestamp],
        ['From', tx.direction === 'debit' ? `${wallet.holderName} (${wallet.phone})` : tx.counterparty],
        ['To', tx.direction === 'debit' ? `${tx.counterparty} (${tx.accountOrPhone})` : `${wallet.holderName} (${wallet.phone})`],
        ['Amount Paid', `${formatCbeAmount(tx.amountEtb)} ETB`],
        ['Service Fee', `${tx.feeEtb.toFixed(2)} ETB`],
        ['Total', `${formatCbeAmount(tx.amountEtb + tx.feeEtb)} ETB`],
      ];

      let ry = 825;
      for (const [k, v] of rows) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#64748B';
        ctx.font = '400 34px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(k, 104, ry);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#000000';
        ctx.font = '700 34px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(v, 976, ry);
        ry += 86;
      }

      const qrImg = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error('QR error'));
        qrImg.src = qrDataUrl;
      });
      ctx.fillStyle = '#FFFFFF';
      buildRoundedRect(350, 1430, 380, 380, 28);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#94A3B8';
      ctx.stroke();
      ctx.drawImage(qrImg, 368, 1448, 344, 344);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#0072BC';
      ctx.font = '700 34px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('ethio telecom · telebirr SuperApp', 540, 1872);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${tx.reference}-telebirr-screenshot.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      setReceiptFeedback(isAm ? 'ስክሪንሾት ተቀምጧል' : 'Screenshot saved');
      setTimeout(() => setReceiptFeedback(null), 2000);
    } catch {
      handleDownloadReceipt(tx);
    }
  };

  const handleShareReceipt = async (tx: Transaction, summaryText: string) => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `telebirr Receipt · ${tx.reference}`,
          text: summaryText,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(summaryText);
    } catch {
      // Ignore clipboard failure
    }
    setReceiptFeedback(isAm ? 'ደረሰኙ ተቀድቷል' : 'Receipt copied to share');
    setTimeout(() => setReceiptFeedback(null), 2000);
  };

  // Official 8 Telebirr SuperApp Home Grid Tiles matching the user's video
  const homeGridTiles = [
    {
      id: 'send',
      label: isAm ? 'ገንዘብ ላክ' : 'Send Money',
      badge: null as string | null,
      icon: (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <circle cx="20" cy="14" r="7.5" fill="#F59E0B" />
          <path d="M20 10.5v7M17.5 13h5" stroke="#FFFBEB" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M9 27.5c3.5-2.5 7.5-2 11.5-.8 3 .9 6.5.2 9.5-2.2 1.2-.9 2.5.4 1.6 1.7-2.6 3.5-6.9 5.3-11.5 4.4-4-.8-7.4-1.5-10.6.4-1.1.7-1.6-2.7-.5-3.5Z"
            fill="#8DC63F"
          />
        </svg>
      ),
      onClick: () => handleOpenService('send'),
    },
    {
      id: 'cashinout',
      label: isAm ? 'ገንዘብ አስገባ/አውጣ' : 'Cash In/Out',
      badge: null as string | null,
      icon: (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <rect x="6" y="13" width="20" height="12" rx="2.5" fill="#8DC63F" />
          <rect x="14" y="17" width="20" height="12" rx="2.5" fill="#65A30D" stroke="#FFFFFF" strokeWidth="1.2" />
          <circle cx="24" cy="23" r="3" fill="#FDE047" />
          <path d="M12 10l3-2.5L18 10" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M28 31l-3 2.5-3-2.5" stroke="#0072BC" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      onClick: () => handleOpenService('cashin'),
    },
    {
      id: 'airtime',
      label: isAm ? 'አየር ሰዓት/ፓኬጅ' : 'Airtime/Buy Package',
      badge: isAm ? 'እስከ 35%' : 'Up to 35%',
      icon: (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <rect x="11" y="7" width="15" height="26" rx="3" fill="#E2E8F0" stroke="#475569" strokeWidth="1.6" />
          <rect x="13.5" y="11" width="10" height="15" rx="1.2" fill="#BAE6FD" />
          <circle cx="27" cy="25" r="7" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M27 21.5v7M24.5 24h5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ),
      onClick: () => handleOpenService('airtime'),
    },
    {
      id: 'zemen',
      label: 'Zemen GEBEYA',
      badge: null as string | null,
      icon: (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <path d="M10 11h20l-2 5H12l-2-5Z" fill="#8DC63F" />
          <path d="M11 16h19l-2.4 10.5H13.5L11 16Z" fill="#00A651" />
          <circle cx="15.5" cy="30.5" r="2.3" fill="#0072BC" />
          <circle cx="25.5" cy="30.5" r="2.3" fill="#0072BC" />
          <path d="M7.5 11h3.5" stroke="#0072BC" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      ),
      onClick: () => handleOpenService('zemen'),
    },
    {
      id: 'dashen',
      label: isAm ? 'ፋይናንስ ከዳሸን ጋር' : 'Financial Service with Dashen',
      badge: null as string | null,
      icon: (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <circle cx="20" cy="20" r="13" fill="#D97706" />
          <circle cx="20" cy="20" r="10.2" fill="#FEF3C7" />
          <path
            d="M15 24c1.2-3 2.5-6.5 5-6.5s3.8 3.5 5 6.5c-1.8-.8-3.3-1-5-1s-3.2.2-5 1Z"
            fill="#B45309"
          />
          <circle cx="20" cy="14.5" r="3.2" fill="#B45309" />
        </svg>
      ),
      onClick: () => handleOpenService('bank', 'Dashen Bank', undefined, undefined, 'dashen'),
    },
    {
      id: 'cbe',
      label: isAm ? 'ፋይናንስ ከሲቢኢ ጋር' : 'Financial Service with CBE',
      badge: null as string | null,
      icon: (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <circle cx="20" cy="20" r="13" fill="#B45309" />
          <circle cx="20" cy="20" r="10.2" fill="#FDE68A" />
          <circle cx="20" cy="20" r="5.5" fill="#78350F" />
          <path d="M12 14c4-3 12-3 16 0M12 26c4 3 12 3 16 0" stroke="#78350F" strokeWidth="1.4" />
        </svg>
      ),
      onClick: () => handleOpenService('bank', 'CBE Account', undefined, undefined, 'cbe'),
    },
    {
      id: 'siinqee',
      label: isAm ? 'ፋይናንስ ከሲንቄ ጋር' : 'Financial Service with Siinqee',
      badge: null as string | null,
      icon: (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <circle cx="20" cy="20" r="12.5" stroke="#00A651" strokeWidth="3.5" strokeDasharray="55 18" />
          <path d="M15 21.5c2.2-3.5 7.8-3.5 10 0" stroke="#8DC63F" strokeWidth="3" strokeLinecap="round" />
          <circle cx="20" cy="15.5" r="2.4" fill="#0072BC" />
        </svg>
      ),
      onClick: () => handleOpenService('bank', 'Siinqee Bank', undefined, undefined, 'siinqee'),
    },
    {
      id: 'bank',
      label: isAm ? 'ወደ ባንክ ላክ' : 'Transfer to Bank',
      badge: null as string | null,
      icon: (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <path d="M20 8 9 14h22L20 8Z" fill="#0072BC" />
          <rect x="11.5" y="15.5" width="3" height="9.5" rx="0.8" fill="#0072BC" />
          <rect x="18.5" y="15.5" width="3" height="9.5" rx="0.8" fill="#0072BC" />
          <rect x="25.5" y="15.5" width="3" height="9.5" rx="0.8" fill="#0072BC" />
          <rect x="8.5" y="26.5" width="23" height="3" rx="1" fill="#0072BC" />
          <path d="M13 32h14" stroke="#8DC63F" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      ),
      onClick: () => handleOpenService('bank'),
    },
  ];

  const filteredTransactions = transactions.filter((tx) => {
    if (historyFilter === 'income' && tx.direction !== 'credit') return false;
    if (historyFilter === 'transfers' && tx.category !== 'transfer' && tx.category !== 'cashout') {
      return false;
    }
    if (
      historyFilter === 'bills' &&
      tx.category !== 'bill' &&
      tx.category !== 'airtime' &&
      tx.category !== 'merchant'
    ) {
      return false;
    }
    if (historySearch.trim()) {
      const q = historySearch.trim().toLowerCase();
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.titleAm.toLowerCase().includes(q) ||
        tx.counterparty.toLowerCase().includes(q) ||
        tx.reference.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const modalTitleMap: Record<TelebirrServiceId, string> = {
    send: isAm ? 'ገንዘብ ላክ (ቴሌብር)' : 'Send Money',
    bank: isAm ? 'ወደ ባንክ ዝውውር' : 'Transfer to Bank',
    airtime: isAm ? 'አየር ሰዓት እና ፓኬጅ (+35%)' : 'Airtime / Buy Package',
    merchant: isAm ? 'ለነጋዴ ክፍያ' : 'Pay Merchant',
    bills: isAm ? 'ቢል እና አገልግሎት ክፍያ' : 'Pay Bills & Utilities',
    cashin: isAm ? 'ገንዘብ ማስገባት/ማውጣት' : 'Cash In / Out',
    cashout: isAm ? 'ገንዘብ ማስገባት/ማውጣት' : 'Cash In / Out',
    sanduq: isAm ? 'ቴሌብር ሳንዱቅ እና እንዴኪሴ' : 'telebirr Sanduq & Endekise',
    zemen: 'Zemen GEBEYA',
    fayda: isAm ? 'ቴሌብርን ከፋይዳ መታወቂያ ጋር ያገናኙ' : 'Link telebirr with FAYDA',
  };

  // =========================================================================
  // 1. SPLASH SCREEN (00:00 of Video)
  // =========================================================================
  if (authStage === 'splash') {
    return (
      <div
        onClick={() => setAuthStage('login')}
        className="relative flex min-h-screen cursor-pointer flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_42%,#C3DE87_0%,#8CC63F_55%,#6DB02B_100%)] px-6 text-center select-none"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[420px] w-[420px] rounded-full border-[24px] border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[640px] w-[640px] rounded-full border-[28px] border-white/8"
        />

        <div className="relative z-10 flex flex-col items-center">
          <div className="flex items-center gap-3">
            <svg width="70" height="70" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <path
                d="M28 12v25c0 6.5 4.8 11 11.2 11 5.8 0 10.2-3.9 10.2-9.2 0-5.1-3.9-8.8-9.2-8.8-3.8 0-6.8 1.9-8.4 4.5"
                stroke="#0072BC"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M15 24.5h26"
                stroke="#0072BC"
                strokeWidth="6"
                strokeLinecap="round"
              />
            </svg>
            <div className="text-left leading-[0.95]">
              <div className="text-3xl font-extrabold tracking-tight text-white">ቴሌብር</div>
              <div className="mt-1 text-3xl font-extrabold tracking-tight text-[#FACC15]">
                tele<span className="text-[#FFFBEB]">birr</span>
              </div>
            </div>
          </div>

          <p className="mt-4 text-3xl font-extrabold tracking-tight">
            <span className="text-[#0072BC]">Super</span>
            <span className="text-[#F59E0B]">App</span>
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. LOGIN / PIN / SPINNER FLOW (00:01 - 00:16 of Video)
  // =========================================================================
  if (authStage === 'login' || authStage === 'pin' || authStage === 'loading') {
    return (
      <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-white text-slate-900">
        {/* Subtle bottom-right concentric ring watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full border-[26px] border-[#8DC63F]/8"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 -right-36 h-[460px] w-[460px] rounded-full border-[28px] border-[#8DC63F]/6"
        />

        {/* Top White Header Bar */}
        <div className="relative z-10 mx-auto w-full max-w-md px-5 pt-4">
          <div className="flex items-center justify-between gap-2">
            <EthioTelecomLogo />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSwitchPlatform('cbe')}
                className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-[#5B2082] hover:bg-slate-50"
              >
                CBE Bank
              </button>
              <TelebirrLogo size={30} />
            </div>
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => onChangeLanguage(language === 'en' ? 'am' : 'en')}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <span>{language === 'en' ? 'English' : 'አማርኛ'}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            </button>
          </div>
        </div>

        {/* Center Login Card */}
        <div className="relative z-10 mx-auto w-full max-w-md px-6 py-4">
          <div className="overflow-hidden">
            <p className="animate-telebirr-marquee text-xl font-bold text-[#0072BC]">
              {isAm ? 'ወደ ቴሌብር ሱፐርአፕ እንኳን በደህና መጡ!' : 'Welcome to telebirr SuperApp!'}
            </p>
          </div>
          <p className="mt-1 text-center text-xs font-semibold text-[#0072BC]">
            {isAm ? 'ሁሉም በአንድ' : 'All-in-One'}
          </p>

          <div className="mt-7 text-center">
            <h1 className="inline-block border-b-[3px] border-[#8DC63F] pb-1 text-2xl font-bold text-slate-900">
              {isAm ? 'ግባ' : 'Login'}
            </h1>
          </div>

          <form onSubmit={handleLoginNext} className="mt-8 space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-500">
                {isAm ? 'የሞባይል ቁጥር' : 'Mobile Number'}
              </label>
              <div className="mt-1.5 flex min-h-[48px] items-center rounded-xl border border-slate-200 bg-white px-3.5 shadow-2xs focus-within:border-[#0072BC]">
                <span className="font-mono-nums text-sm font-medium text-slate-700">+251</span>
                <input
                  type="tel"
                  value={loginPhoneInput}
                  onChange={(e) => setLoginPhoneInput(e.target.value)}
                  placeholder="975782987"
                  className="ml-3 w-full bg-transparent font-mono-nums text-sm font-semibold text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoginLoading}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0072BC] text-sm font-semibold text-white shadow-sm hover:bg-[#0061A3] disabled:opacity-80"
            >
              {isLoginLoading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              )}
              <span>{isAm ? 'ቀጥል' : 'Next'}</span>
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-slate-600">
            {isAm ? 'አካውንት የለዎትም? ' : "Don't have an account? "}
            <button
              type="button"
              onClick={() =>
                setModal({
                  type: 'info',
                  title: isAm ? 'አዲስ አካውንት ይፍጠሩ' : 'Create telebirr Account',
                  body: isAm
                    ? 'በ+251 ስልክ ቁጥርዎ እና በፋይዳ/ቀበሌ መታወቂያ ወዲያውኑ መመዝገብ ይችላሉ።'
                    : 'Register instantly using your +251 mobile number and Fayda or Kebele ID.',
                })
              }
              className="font-semibold text-[#6DAD2B] hover:underline"
            >
              {isAm ? 'አዲስ አካውንት ይፍጠሩ' : 'Create New Account'}
            </button>
          </div>

          <div className="mt-4 flex items-center justify-center gap-16 text-xs font-semibold text-[#6DAD2B]">
            <button
              type="button"
              onClick={() =>
                setModal({
                  type: 'info',
                  title: 'teleHub',
                  body: '24/7 digital customer portal & Ethio Telecom self-service hub.',
                })
              }
              className="hover:underline"
            >
              teleHub
            </button>
            <button
              type="button"
              onClick={() =>
                setModal({
                  type: 'info',
                  title: isAm ? 'እገዛ (127 / 994)' : 'Help Center (127 / 994)',
                  body: isAm
                    ? 'ለማንኛውም የቴሌብር እገዛ ወደ 127 ወይም 994 ይደውሉ።'
                    : 'Dial 127 or 994 anytime for Ethio Telecom & telebirr support.',
                })
              }
              className="hover:underline"
            >
              {isAm ? 'እገዛ' : 'Help'}
            </button>
          </div>
        </div>

        {/* Footer Version */}
        <footer className="relative z-10 pb-5 text-center text-[11px] text-slate-400">
          <button
            type="button"
            onClick={() =>
              setModal({
                type: 'info',
                title: isAm ? 'ደንብ እና ሁኔታዎች' : 'Terms and Conditions',
                body: 'Ethio telecom telebirr SuperApp mobile financial service terms and privacy policy.',
              })
            }
            className="font-semibold text-[#6DAD2B] hover:underline"
          >
            {isAm ? 'ደንብ እና ሁኔታዎች' : 'Terms and Conditions'}
          </button>
          <p className="mt-1">@2026 Ethio telecom.All rights reserved 1.3.3 version</p>
        </footer>

        {/* PIN Entry Sheet (Secure PIN screen + Lime Green Dot Spinner matching 00:07-00:16) */}
        {authStage === 'pin' && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/70 backdrop-blur-xs sm:items-center sm:justify-center sm:p-4">
            <div className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-2xl">
              <div className="flex items-center justify-between">
                <TelebirrLogo size={28} />
                <button
                  type="button"
                  onClick={() => setAuthStage('login')}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  aria-label="Back"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 text-center">
                <h2 className="text-base font-bold text-slate-900">
                  {isAm ? 'የቴሌብር PIN ቁጥር ያስገቡ' : 'Enter telebirr PIN'}
                </h2>
                <p className="mt-1 font-mono-nums text-xs text-slate-500">
                  +251 {wallet.phone.replace(/^0/, '')}
                </p>

                {/* 4 PIN Dots */}
                <div className="mt-4 flex justify-center gap-3.5">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`h-4 w-4 rounded-full border-2 transition-colors ${
                        idx < pinDigits.length
                          ? 'border-[#0072BC] bg-[#0072BC]'
                          : 'border-slate-300 bg-white'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Numeric Keypad */}
              <div className="mt-6 grid grid-cols-3 gap-2.5">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handlePinKey(k)}
                    className="flex min-h-[48px] items-center justify-center rounded-xl bg-slate-100 font-mono-nums text-lg font-bold text-slate-900 active:bg-[#0072BC] active:text-white"
                  >
                    {k}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={completePinEntry}
                  className="flex min-h-[48px] items-center justify-center rounded-xl bg-[#8DC63F]/20 text-xs font-bold text-[#4D7C0F]"
                >
                  {isAm ? 'ፈጣን ግባ' : 'Quick Enter'}
                </button>
                <button
                  type="button"
                  onClick={() => handlePinKey('0')}
                  className="flex min-h-[48px] items-center justify-center rounded-xl bg-slate-100 font-mono-nums text-lg font-bold text-slate-900 active:bg-[#0072BC] active:text-white"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => setPinDigits((p) => p.slice(0, -1))}
                  aria-label="Backspace"
                  className="flex min-h-[48px] items-center justify-center rounded-xl bg-slate-100 text-slate-700"
                >
                  <Delete className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Green 8-Dot Loading Overlay matching 00:11-00:16 */}
        {authStage === 'loading' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-white shadow-2xl">
              <div className="relative h-11 w-11 animate-spin">
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => (
                  <span
                    key={deg}
                    style={{
                      transform: `rotate(${deg}deg) translate(0, -16px)`,
                      opacity: 0.25 + (i / 8) * 0.75,
                    }}
                    className="absolute left-1/2 top-1/2 -ml-1 -mt-1 h-2.5 w-2.5 rounded-full bg-[#74B72E]"
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Info modal on Login screen */}
        {modal?.type === 'info' && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setModal(null);
            }}
          >
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">{modal.title}</h2>
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-sm text-slate-600">{modal.body}</p>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="mt-4 min-h-[42px] w-full rounded-xl bg-[#0072BC] text-xs font-semibold text-white"
              >
                OK
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 3. TELEBIRR SUPERAPP HOME & TABS (00:18 - 00:26 of Video)
  // =========================================================================
  return (
    <div className="relative min-h-screen bg-[#F3F4F6] pb-24 lg:pb-10 text-slate-900">
      {/* Top White Brand Bar (ethio telecom | CBE Switch | telebirr) */}
      <div className="bg-white">
        <div className="mx-auto flex max-w-lg lg:max-w-5xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <EthioTelecomLogo />

          <div className="flex items-center gap-2.5">
            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-4 mr-2" aria-label="SuperApp desktop navigation">
              {(
                [
                  ['home', isAm ? 'መነሻ' : 'Home'],
                  ['payment', isAm ? 'ክፍያ' : 'Payment'],
                  ['apps', isAm ? 'አፕስ' : 'Apps'],
                  ['engage', isAm ? 'ኢንጌጅ' : 'Engage'],
                  ['account', isAm ? 'አካውንት' : 'Account'],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`text-xs font-semibold ${
                    activeTab === tab
                      ? 'text-[#6DAD2B] underline underline-offset-4'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>

            {/* Discreet CBE Bank Switcher */}
            <div
              role="group"
              aria-label="Switch banking app"
              className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 shrink-0"
            >
              <button
                type="button"
                aria-current="page"
                className="rounded-md bg-[#8DC63F] px-2 py-1 text-[10px] font-bold text-white whitespace-nowrap"
              >
                telebirr
              </button>
              <button
                type="button"
                onClick={() => onSwitchPlatform('cbe')}
                className="rounded-md px-2 py-1 text-[10px] font-semibold text-[#5B2082] hover:bg-white transition-colors whitespace-nowrap"
              >
                CBE
              </button>
            </div>

            <TelebirrLogo size={26} />
          </div>
        </div>
      </div>

      {/* Signature Lime-Green SuperApp Header Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#95CC46] via-[#83BE38] to-[#6DAD2B] text-white pb-6 pt-3">
        {/* Subtle Concentric Circles Matching Video */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-12 h-52 w-52 rounded-full border-[18px] border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-10 -bottom-24 h-56 w-56 rounded-full border-[18px] border-white/8"
        />

        <div className="relative z-10 mx-auto max-w-lg lg:max-w-5xl px-4 sm:px-6">
          {/* Greeting & Top Controls */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('account')}
              className="flex items-center gap-2.5 min-w-0 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/30 text-white">
                <User className="h-5 w-5" />
              </div>
              <span className="truncate text-sm sm:text-base font-bold text-white">
                {isAm ? `ሰላም፣ ${firstName}` : `Selam, ${firstName}`}
              </span>
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('payment')}
                aria-label="Search transactions"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/95 hover:bg-white/15"
              >
                <Search className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setModal({ type: 'notifications' })}
                aria-label="127 Notifications"
                className="relative flex h-8 w-8 items-center justify-center rounded-full text-white/95 hover:bg-white/15"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#F59E0B] ring-1 ring-white" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onChangeLanguage(language === 'en' ? 'am' : 'en')}
                className="flex h-8 items-center gap-0.5 rounded-lg px-1.5 text-xs font-semibold text-white hover:bg-white/15 whitespace-nowrap"
              >
                <span>{language === 'en' ? 'English' : 'አማርኛ'}</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Centered Balance, Endekise & Reward (Matches 00:18-00:26 of Video) */}
          {activeTab === 'home' && (
            <div className="mt-3 text-center">
              <button
                type="button"
                onClick={() => setShowMainBalance((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-white/95"
              >
                <span>{isAm ? 'ቀሪ ሂሳብ (ብር)' : 'Balance (ETB)'}</span>
                {showMainBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>

              <p className="mt-1 font-mono-nums text-3xl sm:text-4xl font-extrabold tracking-wider text-white">
                {showMainBalance ? formatCbeAmount(wallet.balanceEtb) : '******'}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-4 text-center">
                <div>
                  <button
                    type="button"
                    onClick={() => setShowEndekise((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-white/95"
                  >
                    <span>{isAm ? 'እንዴኪሴ (ብር)' : 'Endekise (ETB)'}</span>
                    {showEndekise ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <p className="mt-0.5 font-mono-nums text-sm font-bold tracking-widest text-white">
                    {showEndekise ? formatCbeAmount(wallet.endekiseEtb) : '••••••'}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowReward((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-white/95"
                  >
                    <span>{isAm ? 'ሽልማት (ብር)' : 'Reward (ETB)'}</span>
                    {showReward ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <p className="mt-0.5 font-mono-nums text-sm font-bold tracking-widest text-white">
                    {showReward ? formatCbeAmount(wallet.rewardPoints) : '••••••'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Overlapping Rounded Content Sheet */}
      <main className="relative z-10 mx-auto -mt-3 max-w-lg lg:max-w-5xl rounded-t-2xl bg-[#F3F4F6] px-3.5 pt-2.5 sm:px-6">
        {/* HOME TAB */}
        {activeTab === 'home' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-3.5 lg:col-span-7">
              {/* Green Scrolling Ticker */}
              <div className="overflow-hidden px-1">
                <p className="animate-telebirr-marquee text-[11px] font-extrabold tracking-wide text-[#74B72E]">
                  {isAm ? 'ለሁሉም ፍላጎትዎ አንድ መተግበሪያ!' : 'ONE APP FOR ALL YOUR NEEDS!'}
                </p>
              </div>

              {/* 4x2 White Service Cards Grid (Exact match to 00:19-00:26) */}
              <section aria-label="telebirr SuperApp Services" className="grid grid-cols-4 gap-2 sm:gap-3">
                {homeGridTiles.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={tile.onClick}
                    className="relative flex min-h-[104px] flex-col items-center justify-start rounded-xl bg-white px-1.5 pb-2.5 pt-3 text-center shadow-xs transition-transform active:scale-[0.97] hover:shadow-md"
                  >
                    {tile.badge && (
                      <span className="absolute -top-1.5 right-1 rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs">
                        {tile.badge}
                      </span>
                    )}
                    <div className="flex h-10 w-10 items-center justify-center">{tile.icon}</div>
                    <span className="mt-1.5 line-clamp-3 text-[10.5px] sm:text-[11px] font-medium leading-[1.2] text-slate-800">
                      {tile.label}
                    </span>
                  </button>
                ))}
              </section>

              {/* Carousel Banner: Fayda ID & Zemen GEBEYA */}
              <section aria-label="Featured promotions" className="relative">
                {bannerSlide === 0 ? (
                  <button
                    type="button"
                    onClick={() => handleOpenService('fayda')}
                    className="flex w-full items-center justify-between overflow-hidden rounded-xl bg-gradient-to-r from-[#0072BC] via-[#0B84D0] to-[#0E9AE0] px-4 py-3 text-left text-white shadow-sm"
                  >
                    <div className="min-w-0 pr-2">
                      <span className="inline-block rounded bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-[#0072BC]">
                        ethio telecom · telebirr
                      </span>
                      <p className="mt-1.5 text-sm font-bold leading-tight">
                        {isAm ? 'ቴሌብርዎን ከፋይዳ ጋር ያገናኙ' : 'Link your telebirr with'}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-lg font-extrabold tracking-wider text-white">FAYDA</span>
                        {wallet.faydaLinked && (
                          <span className="rounded bg-[#8DC63F] px-1.5 py-0.5 text-[9px] font-bold text-white">
                            Linked
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex h-14 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-white/15 border border-white/25">
                      <ShieldCheck className="h-7 w-7 text-[#B9F266]" />
                      <span className="text-[9px] font-bold text-white/90">ID</span>
                    </div>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenService('zemen')}
                    className="flex w-full items-center justify-between overflow-hidden rounded-xl bg-gradient-to-r from-[#166534] via-[#15803D] to-[#65A30D] px-4 py-3 text-left text-white shadow-sm"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-lg font-extrabold tracking-tight text-white">
                        Zemen <span className="text-[#FDE047]">GEBEYA</span>
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-white/90">
                        {isAm ? 'ኢትዮጵያ በዲጂታል የምትገበያይበት' : 'Where Ethiopia Shops Digitally'}
                      </p>
                    </div>
                    <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/25">
                      <ShoppingBag className="h-7 w-7 text-[#FDE047]" />
                    </div>
                  </button>
                )}

                <div className="mt-1.5 flex justify-center gap-1.5">
                  {[0, 1].map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Banner slide ${idx + 1}`}
                      onClick={() => setBannerSlide(idx as 0 | 1)}
                      className={`h-1.5 rounded-full transition-all ${
                        bannerSlide === idx ? 'w-4 bg-[#0072BC]' : 'w-1.5 bg-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </section>

              {/* Full-Width Blue Scan QR Action Button */}
              <button
                type="button"
                onClick={() => setModal({ type: 'qr', mode: 'scan' })}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0072BC] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#0061A3] active:scale-[0.99]"
              >
                <ScanLine className="h-5 w-5" />
                <span>{isAm ? 'QR ስካን' : 'Scan QR'}</span>
              </button>
            </div>

            {/* Right Column: Recent Activity & Quick Contacts */}
            <div className="space-y-4 lg:col-span-5">
              <section className="rounded-xl border border-slate-200/80 bg-white p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    {isAm ? 'ፈጣን ገንዘብ መላኪያ' : 'Quick Send Money'}
                  </h2>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0072BC]"
                  >
                    <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>{isAm ? 'አድስ' : 'Sync'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {TELEBIRR_CONTACTS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        handleOpenService('send', isAm ? c.nameAm : c.name, c.phone)
                      }
                      className="flex min-h-[50px] items-center gap-2.5 rounded-xl border border-slate-200/75 bg-[#F8FAFC] px-2.5 py-2 text-left hover:border-[#8DC63F] hover:bg-white"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8DC63F] to-[#0072BC] text-[11px] font-bold text-white">
                        {c.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {isAm ? c.nameAm : c.name}
                        </p>
                        <p className="truncate font-mono-nums text-[10px] text-slate-500">{c.phone}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200/80 bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    {isAm ? 'የቅርብ ጊዜ ግብይቶች' : 'Recent Transactions'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('payment')}
                    className="text-xs font-semibold text-[#0072BC] hover:underline"
                  >
                    {isAm ? 'ሁሉም' : 'View All'}
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {transactions.slice(0, 4).map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => setModal({ type: 'receipt', transaction: tx })}
                      className="flex min-h-[54px] w-full items-center justify-between gap-2.5 py-2 text-left hover:bg-slate-50 rounded-lg px-1.5 -mx-1.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                            tx.direction === 'credit'
                              ? 'bg-[#8DC63F]/18 text-[#5E9C28]'
                              : 'bg-[#0072BC]/12 text-[#0072BC]'
                          }`}
                        >
                          {tx.direction === 'credit' ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {isAm ? tx.titleAm : tx.title}
                          </p>
                          <p className="truncate text-[10px] text-slate-500">
                            {tx.timestamp} · <span className="font-mono-nums">{tx.reference}</span>
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-mono-nums text-xs font-bold whitespace-nowrap ${
                          tx.direction === 'credit' ? 'text-[#5E9C28]' : 'text-slate-900'
                        }`}
                      >
                        {tx.direction === 'credit' ? '+' : '-'}
                        {formatEtb(tx.amountEtb, showMainBalance)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* PAYMENT TAB (Bills, Merchant Pay & Full History) */}
        {activeTab === 'payment' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => handleOpenService('bills')}
                className="flex items-center gap-2.5 rounded-xl bg-white p-3.5 text-left shadow-xs hover:ring-1 hover:ring-[#8DC63F]"
              >
                <Receipt className="h-5 w-5 text-[#0072BC]" />
                <span className="text-xs font-semibold text-slate-900">
                  {isAm ? 'ቢል ክፍያ' : 'Pay Utility Bills'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenService('merchant')}
                className="flex items-center gap-2.5 rounded-xl bg-white p-3.5 text-left shadow-xs hover:ring-1 hover:ring-[#8DC63F]"
              >
                <Store className="h-5 w-5 text-[#6DAD2B]" />
                <span className="text-xs font-semibold text-slate-900">
                  {isAm ? 'ለነጋዴ ክፈል' : 'Pay Merchant'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setModal({ type: 'qr', mode: 'scan' })}
                className="flex items-center gap-2.5 rounded-xl bg-white p-3.5 text-left shadow-xs hover:ring-1 hover:ring-[#8DC63F]"
              >
                <ScanLine className="h-5 w-5 text-[#0072BC]" />
                <span className="text-xs font-semibold text-slate-900">
                  {isAm ? 'QR ስካን' : 'Scan QR Pay'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setModal({ type: 'qr', mode: 'myqr' })}
                className="flex items-center gap-2.5 rounded-xl bg-white p-3.5 text-left shadow-xs hover:ring-1 hover:ring-[#8DC63F]"
              >
                <QrCode className="h-5 w-5 text-[#6DAD2B]" />
                <span className="text-xs font-semibold text-slate-900">
                  {isAm ? 'የእኔ QR' : 'Receive QR'}
                </span>
              </button>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder={isAm ? 'ግብይት ይፈልጉ...' : 'Search name, phone, or reference...'}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-3 text-sm focus:border-[#0072BC] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1 rounded-xl bg-[#F1F5F9] p-1 overflow-x-auto">
                  {(
                    [
                      ['all', isAm ? 'ሁሉም' : 'All'],
                      ['income', isAm ? 'ገቢ' : 'Income'],
                      ['transfers', isAm ? 'ዝውውር' : 'Transfers'],
                      ['bills', isAm ? 'ቢል/ፓኬጅ' : 'Bills'],
                    ] as const
                  ).map(([fid, flabel]) => (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => setHistoryFilter(fid)}
                      className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap ${
                        historyFilter === fid ? 'bg-white text-[#0072BC] shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {flabel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 divide-y divide-slate-100">
                {filteredTransactions.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    {isAm ? 'ምንም ግብይት አልተገኘም' : 'No matching transactions.'}
                  </p>
                ) : (
                  filteredTransactions.map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => setModal({ type: 'receipt', transaction: tx })}
                      className="flex min-h-[60px] w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-slate-50 rounded-xl px-2 -mx-2"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            tx.direction === 'credit'
                              ? 'bg-[#8DC63F]/18 text-[#5E9C28]'
                              : 'bg-[#0072BC]/12 text-[#0072BC]'
                          }`}
                        >
                          {tx.direction === 'credit' ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {isAm ? tx.titleAm : tx.title}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {tx.timestamp} · <span className="font-mono-nums">{tx.reference}</span>
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-mono-nums text-sm font-bold whitespace-nowrap ${
                          tx.direction === 'credit' ? 'text-[#5E9C28]' : 'text-slate-900'
                        }`}
                      >
                        {tx.direction === 'credit' ? '+' : '-'}
                        {formatEtb(tx.amountEtb)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* APPS TAB (Mini-Apps Directory) */}
        {activeTab === 'apps' && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              {
                title: 'Zemen GEBEYA',
                sub: isAm ? 'ዲጂታል ገበያ' : 'Digital Marketplace',
                icon: <ShoppingBag className="h-5 w-5 text-[#6DAD2B]" />,
                onClick: () => handleOpenService('zemen'),
              },
              {
                title: 'telebirr Sanduq',
                sub: isAm ? 'ቁጠባ እና ብድር' : 'Savings & Endekise Loan',
                icon: <Wallet className="h-5 w-5 text-[#0072BC]" />,
                onClick: () => handleOpenService('sanduq'),
              },
              {
                title: 'Fayda National ID',
                sub: wallet.faydaLinked ? 'Linked' : 'Link Fayda FAN',
                icon: <ShieldCheck className="h-5 w-5 text-[#0072BC]" />,
                onClick: () => handleOpenService('fayda'),
              },
              {
                title: 'Ethiopian Airlines',
                sub: isAm ? 'የበረራ ትኬት ክፍያ' : 'Flight Ticket Pay',
                icon: <Globe className="h-5 w-5 text-[#6DAD2B]" />,
                onClick: () => handleOpenService('bills', undefined, undefined, 4850),
              },
              {
                title: 'Nearby Agents',
                sub: isAm ? 'የቴሌብር ወኪሎች' : 'Find Cash In/Out',
                icon: <MapPin className="h-5 w-5 text-[#0072BC]" />,
                onClick: () => setModal({ type: 'agents' }),
              },
              {
                title: 'CBE Bank App',
                sub: isAm ? 'ወደ ሲቢኢ ባንክ ቀይር' : 'Open CBE Mobile',
                icon: <Building2 className="h-5 w-5 text-[#5B2082]" />,
                onClick: () => onSwitchPlatform('cbe'),
              },
            ].map((app) => (
              <button
                key={app.title}
                type="button"
                onClick={app.onClick}
                className="flex min-h-[104px] flex-col items-start justify-between rounded-xl bg-white p-4 text-left shadow-xs hover:ring-1 hover:ring-[#8DC63F]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
                  {app.icon}
                </div>
                <div className="mt-2">
                  <p className="text-sm font-bold text-slate-900">{app.title}</p>
                  <p className="text-[11px] text-slate-500">{app.sub}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* ENGAGE TAB (127 Messages & Rewards) */}
        {activeTab === 'engage' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5 rounded-xl bg-gradient-to-br from-[#8DC63F] to-[#0072BC] p-5 text-white shadow-sm">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#FDE047]" />
                <h2 className="text-base font-bold">
                  {isAm ? 'የቴሌብር ሽልማት ነጥቦች' : 'telebirr Reward Balance'}
                </h2>
              </div>
              <p className="mt-3 font-mono-nums text-3xl font-extrabold">
                {formatCbeAmount(wallet.rewardPoints)} ETB
              </p>
              <p className="mt-1 text-xs text-white/90">
                {isAm
                  ? 'በእያንዳንዱ ግብይት እና የ35% ፓኬጅ ግዢ ነጥብ ያግኙ።'
                  : 'Earn rewards on every transfer and +35% bonus airtime package.'}
              </p>
              <button
                type="button"
                onClick={() => handleOpenService('airtime')}
                className="mt-4 min-h-[40px] rounded-xl bg-white px-4 text-xs font-bold text-[#0072BC]"
              >
                {isAm ? 'ፓኬጅ ይግዙ' : 'Redeem on Packages'}
              </button>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  {isAm ? 'የ127 መልዕክቶች' : '127 Alerts & Promos'}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                  }
                  className="text-xs font-semibold text-[#0072BC]"
                >
                  {isAm ? 'ሁሉንም አንብቧል' : 'Mark all read'}
                </button>
              </div>
              <div className="mt-2 divide-y divide-slate-100">
                {notifications.map((n) => (
                  <div key={n.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">
                        {isAm ? n.titleAm : n.title}
                      </p>
                      <span className="text-[11px] text-slate-400">{n.timeAgo}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-xs text-slate-600">
                      {isAm ? n.detailAm : n.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ACCOUNT TAB */}
        {activeTab === 'account' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-6 rounded-xl border border-slate-200/80 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#8DC63F]/20 text-[#5E9C28]">
                    <User className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{wallet.holderName}</h2>
                    <p className="font-mono-nums text-xs text-slate-500">
                      +251 {wallet.phone.replace(/^0/, '')} · {wallet.kycLevel}
                    </p>
                  </div>
                </div>
                <PWAInstallButton language={language} variant="settings" />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-slate-100 pt-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    {isAm ? 'ሙሉ ስም' : 'Holder Name'}
                  </label>
                  <input
                    type="text"
                    value={editHolderName}
                    onChange={(e) => setEditHolderName(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    {isAm ? 'ስልክ ቁጥር' : 'Mobile Number'}
                  </label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-mono-nums text-sm"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const cleanName = editHolderName.trim() || 'Teka Wondimu';
                  const cleanPhone = editPhone.trim() || '0975782987';
                  setWallet((prev) => ({
                    ...prev,
                    holderName: cleanName,
                    phone: cleanPhone,
                  }));
                  setToast(isAm ? 'መገለጫው ተቀምጧል' : 'Profile updated');
                }}
                className="min-h-[42px] w-full rounded-xl bg-[#0072BC] text-xs font-semibold text-white hover:bg-[#0061A3]"
              >
                {isAm ? 'ለውጦችን አስቀምጥ' : 'Save Profile'}
              </button>
            </div>

            <div className="lg:col-span-6 rounded-xl border border-slate-200/80 bg-white p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-[#0072BC]" />
                <h3 className="text-sm font-bold text-slate-900">
                  {isAm ? 'ቅንብሮች እና መተግበሪያ' : 'Preferences & App Controls'}
                </h3>
              </div>

              <label className="flex cursor-pointer items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm font-medium text-slate-800">
                  {isAm ? 'መጀመሪያ ላይ ቀሪ ሂሳብ ደብቅ' : 'Hide balance on start'}
                </span>
                <input
                  type="checkbox"
                  checked={hideBalanceOnStart}
                  onChange={(e) => setHideBalanceOnStart(e.target.checked)}
                  className="h-5 w-5 accent-[#8DC63F] rounded cursor-pointer"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onSwitchPlatform('cbe')}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#5B2082] px-3 text-xs font-semibold text-white hover:bg-[#49186A]"
                >
                  <Building2 className="h-4 w-4" />
                  <span>{isAm ? 'CBE Bank ክፈት' : 'Open CBE Bank'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setWallet(INITIAL_TELEBIRR_WALLET);
                    setTransactions(INITIAL_TELEBIRR_TRANSACTIONS);
                    setNotifications(INITIAL_TELEBIRR_NOTIFICATIONS);
                    setEditHolderName(INITIAL_TELEBIRR_WALLET.holderName);
                    setEditPhone(INITIAL_TELEBIRR_WALLET.phone);
                    setToast(isAm ? 'ሂሳብ ወደ መጀመሪያ ተመልሷል' : 'Balance restored');
                  }}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4 text-[#0072BC]" />
                  <span>{isAm ? 'ሂሳብ አድስ' : 'Restore Balance'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsLoggedIn(false);
                  setAuthStage('login');
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <LogOut className="h-4 w-4" />
                <span>{isAm ? 'ውጣ (ወደ መግቢያ ገጽ)' : 'Log Out to Login Screen'}</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Floating Green Location Pin Button above Bottom-Right (Matches 00:18-00:26 of Video) */}
      {activeTab === 'home' && (
        <button
          type="button"
          onClick={() => setModal({ type: 'agents' })}
          aria-label="Nearby telebirr Agents"
          className="fixed bottom-[74px] right-3.5 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[#74B72E] shadow-lg hover:scale-105 lg:bottom-6 lg:right-6"
        >
          <MapPin className="h-5 w-5 fill-[#74B72E] text-white" />
        </button>
      )}

      {/* 5-Tab Bottom Navigation Bar: Home | Payment | Apps | Engage | Account (Matches Video) */}
      <nav
        aria-label="telebirr SuperApp navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-[64px] grid-cols-5 border-t border-slate-200 bg-white lg:hidden"
      >
        {(
          [
            ['home', isAm ? 'መነሻ' : 'Home', <Home className="h-5 w-5" />],
            ['payment', isAm ? 'ክፍያ' : 'Payment', <Receipt className="h-5 w-5" />],
            ['apps', isAm ? 'አፕስ' : 'Apps', <LayoutGrid className="h-5 w-5" />],
            ['engage', isAm ? 'ኢንጌጅ' : 'Engage', <Users className="h-5 w-5" />],
            ['account', isAm ? 'አካውንት' : 'Account', <User className="h-5 w-5" />],
          ] as const
        ).map(([tab, label, icon]) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px]"
          >
            <span className={activeTab === tab ? 'text-[#74B72E]' : 'text-slate-500'}>{icon}</span>
            <span
              className={
                activeTab === tab ? 'font-bold text-[#74B72E]' : 'font-medium text-slate-500'
              }
            >
              {label}
            </span>
          </button>
        ))}
      </nav>

      {/* MODALS: Service Form / QR / Nearby Agents / 127 Notifications / Telebirr Receipt */}
      {modal && (
        <div
          className={`fixed inset-0 z-50 flex justify-center ${
            modal.type === 'receipt'
              ? 'items-stretch bg-white sm:items-center sm:bg-slate-950/55 sm:backdrop-blur-xs sm:p-4'
              : 'items-end bg-slate-950/50 backdrop-blur-xs sm:items-center sm:p-4'
          }`}
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >
          <div
            className={`w-full max-w-lg bg-white ${
              modal.type === 'receipt'
                ? 'h-[100dvh] overflow-y-auto sm:h-auto sm:max-h-[92vh] sm:rounded-2xl sm:shadow-2xl p-0'
                : 'max-h-[92vh] overflow-y-auto rounded-t-3xl shadow-2xl sm:rounded-2xl p-5 sm:p-6'
            }`}
          >
            {/* 127 Notifications Modal */}
            {modal.type === 'notifications' && (
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-slate-900">
                    {isAm ? 'የ127 ማሳወቂያዎች' : '127 Notifications'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="mt-2 divide-y divide-slate-100">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">
                          {isAm ? n.titleAm : n.title}
                        </p>
                        <span className="text-[11px] text-slate-400">{n.timeAgo}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-xs text-slate-600">
                        {isAm ? n.detailAm : n.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Nearby Agents Modal */}
            {modal.type === 'agents' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-slate-900">
                    {isAm ? 'በአቅራቢያ ያሉ የቴሌብር ወኪሎች' : 'Nearby telebirr Agents & Centers'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {[
                  { name: 'Ethio Telecom Churchill Service Center', dist: '0.4 km', services: 'Cash In/Out · Fayda Link' },
                  { name: 'Bole Medhanialem telebirr Agent', dist: '0.8 km', services: 'Cash In/Out · SIM Swap' },
                  { name: 'Megenagna Tele Shop', dist: '1.4 km', services: 'Cash In/Out · Device Shop' },
                ].map((ag) => (
                  <div
                    key={ag.name}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">{ag.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{ag.services}</p>
                    </div>
                    <span className="font-mono-nums text-xs font-bold text-[#6DAD2B]">
                      {ag.dist}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Scan / Receive QR Modal */}
            {modal.type === 'qr' && (
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-slate-900">
                    {isAm ? 'የቴሌብር QR ክፍያ' : 'telebirr QR Pay'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-3 flex items-center gap-1 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setQrMode('scan')}
                    className={`min-h-[38px] flex-1 rounded-lg text-xs font-semibold ${
                      qrMode === 'scan' ? 'bg-white text-[#0072BC] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {isAm ? 'QR ስካን' : 'Scan QR'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrMode('myqr')}
                    className={`min-h-[38px] flex-1 rounded-lg text-xs font-semibold ${
                      qrMode === 'myqr' ? 'bg-white text-[#0072BC] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {isAm ? 'የእኔ QR' : 'Receive QR'}
                  </button>
                </div>

                {qrMode === 'scan' ? (
                  <div className="mt-4 space-y-4">
                    <div className="mx-auto flex h-44 w-full max-w-xs flex-col items-center justify-center rounded-2xl bg-slate-950 text-white">
                      <div className="relative h-28 w-28">
                        <span className="absolute left-0 top-0 h-5 w-5 rounded-tl-lg border-l-3 border-t-3 border-[#8DC63F]" />
                        <span className="absolute right-0 top-0 h-5 w-5 rounded-tr-lg border-r-3 border-t-3 border-[#8DC63F]" />
                        <span className="absolute bottom-0 left-0 h-5 w-5 rounded-bl-lg border-b-3 border-l-3 border-[#8DC63F]" />
                        <span className="absolute bottom-0 right-0 h-5 w-5 rounded-br-lg border-b-3 border-r-3 border-[#8DC63F]" />
                        <div className="flex h-full w-full items-center justify-center">
                          <ScanLine className="h-8 w-8 text-white/75" />
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] text-white/75">
                        {isAm ? 'ከታች ካሉት የነጋዴ QR ይምረጡ' : 'Tap a merchant QR below to pay'}
                      </p>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {QR_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            const tx = executeTelebirrTransaction({
                              title: preset.merchant,
                              titleAm: preset.merchant,
                              counterparty: `Till #${preset.merchantId}`,
                              accountOrPhone: preset.merchantId,
                              category: 'merchant',
                              direction: 'debit',
                              amountEtb: preset.amountEtb,
                              feeEtb: 0,
                              note: preset.note,
                            });
                            if (tx) setModal({ type: 'receipt', transaction: tx });
                          }}
                          className="flex min-h-[54px] w-full items-center justify-between py-2 text-left hover:bg-slate-50 rounded-lg px-2"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900">{preset.merchant}</p>
                            <p className="text-[11px] text-slate-500">
                              {preset.note} · #{preset.merchantId}
                            </p>
                          </div>
                          <span className="font-mono-nums text-xs font-bold text-[#6DAD2B]">
                            {formatEtb(preset.amountEtb)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-col items-center space-y-3">
                    <QrMatrix
                      payload={`TELEBIRR:${wallet.phone}:${qrRequestAmount ? Number(qrRequestAmount).toFixed(2) : 'ANY'}`}
                      size={190}
                    />
                    <p className="text-sm font-bold text-slate-900">{wallet.holderName}</p>
                    <p className="font-mono-nums text-xs text-slate-500">
                      +251 {wallet.phone.replace(/^0/, '')}
                    </p>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={qrRequestAmount}
                      onChange={(e) => setQrRequestAmount(e.target.value)}
                      placeholder={isAm ? 'መጠን (ብር) አማራጭ' : 'Request amount (ETB, optional)'}
                      className="min-h-[42px] w-full max-w-xs rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-mono-nums text-sm"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Service Form Modal */}
            {modal.type === 'service' && (
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                  <h2 className="text-base font-bold text-slate-900">
                    {modalTitleMap[modal.serviceId]}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {cashoutCode ? (
                  <div className="mt-5 space-y-4 text-center">
                    <p className="text-sm font-medium text-slate-600">
                      {isAm ? 'የቴሌብር ኤጀንት ማውጫ ኮድ' : 'Active telebirr Agent Code'}
                    </p>
                    <div className="rounded-2xl bg-[#F1F5F9] py-6">
                      <p className="font-mono-nums text-4xl font-bold tracking-[0.25em] text-[#0072BC]">
                        {cashoutCode}
                      </p>
                    </div>
                    <p className="font-mono-nums text-sm font-bold text-slate-900">
                      {formatEtb(Number(amount))}
                    </p>
                    <button
                      type="button"
                      onClick={() => setModal(null)}
                      className="min-h-[44px] w-full rounded-xl bg-[#0072BC] text-sm font-semibold text-white"
                    >
                      {isAm ? 'ዝጋ' : 'Close'}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitService} className="mt-4 space-y-4">
                    {(modal.serviceId === 'cashin' || modal.serviceId === 'cashout') && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setCashMode('cashin')}
                          className={`min-h-[40px] rounded-xl border text-xs font-bold ${
                            cashMode === 'cashin'
                              ? 'border-[#8DC63F] bg-[#8DC63F]/15 text-[#4D7C0F]'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          {isAm ? 'ገንዘብ አስገባ (Cash In)' : 'Cash In (+ETB)'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCashMode('cashout')}
                          className={`min-h-[40px] rounded-xl border text-xs font-bold ${
                            cashMode === 'cashout'
                              ? 'border-[#0072BC] bg-[#0072BC]/12 text-[#0072BC]'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          {isAm ? 'ገንዘብ አውጣ (Cash Out)' : 'Cash Out (Agent)'}
                        </button>
                      </div>
                    )}

                    {modal.serviceId === 'fayda' && (
                      <div className="space-y-3">
                        <div className="rounded-xl bg-[#0072BC]/10 p-3 text-xs text-slate-700">
                          {isAm
                            ? 'የ12-አሃዝ የፋይዳ (FIN/FAN) መታወቂያ ቁጥርዎን በማስገባት የቴሌብር አካውንትዎን ያረጋግጡ።'
                            : 'Enter your 12-digit Fayda National ID (FAN/FIN) to link your telebirr SuperApp.'}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600">
                            Fayda FAN / FIN Number
                          </label>
                          <input
                            type="text"
                            value={faydaInput}
                            onChange={(e) => setFaydaInput(e.target.value)}
                            placeholder="1234 5678 9012"
                            required
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 font-mono-nums text-sm"
                          />
                        </div>
                      </div>
                    )}

                    {modal.serviceId === 'zemen' && (
                      <div className="grid grid-cols-1 gap-2">
                        {ZEMEN_GEBEYA_ITEMS.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setRecipientName(item.seller);
                              setRecipientAccountOrPhone(item.merchantId);
                              setAmount(String(item.price));
                              setNote(item.name);
                            }}
                            className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-left hover:border-[#8DC63F]"
                          >
                            <div>
                              <p className="text-xs font-bold text-slate-900">{item.name}</p>
                              <p className="text-[11px] text-slate-500">{item.seller}</p>
                            </div>
                            <span className="font-mono-nums text-xs font-bold text-[#6DAD2B]">
                              {formatEtb(item.price)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {modal.serviceId === 'send' && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {TELEBIRR_CONTACTS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setRecipientName(isAm ? c.nameAm : c.name);
                              setRecipientAccountOrPhone(c.phone);
                            }}
                            className={`min-h-[36px] rounded-xl border px-3 text-xs font-semibold whitespace-nowrap ${
                              recipientAccountOrPhone === c.phone
                                ? 'border-[#0072BC] bg-[#0072BC]/10 text-[#0072BC]'
                                : 'border-slate-200 bg-[#F8FAFC] text-slate-700'
                            }`}
                          >
                            {isAm ? c.nameAm : c.name}
                          </button>
                        ))}
                      </div>
                    )}

                    {(modal.serviceId === 'bank' ||
                      ((modal.serviceId === 'cashin' || modal.serviceId === 'cashout') &&
                        cashMode === 'cashin')) && (
                      <div>
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-medium text-slate-600">
                            {isAm ? 'ባንክ ይምረጡ' : 'Select Ethiopian Bank'}
                          </label>
                          {bankId === 'cbe' && (
                            <button
                              type="button"
                              onClick={() => {
                                setModal(null);
                                onSwitchPlatform('cbe');
                              }}
                              className="text-[11px] font-bold text-[#5B2082] hover:underline"
                            >
                              {isAm ? 'ወደ CBE መተግበሪያ ሂድ' : 'Open CBE Bank App →'}
                            </button>
                          )}
                        </div>
                        <select
                          value={bankId}
                          onChange={(e) => setBankId(e.target.value)}
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm"
                        >
                          {TELEBIRR_BANKS.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name} {modal.serviceId === 'bank' ? `(${b.fee} ETB fee)` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {modal.serviceId === 'airtime' && (
                      <div className="flex flex-wrap gap-2">
                        {TELEBIRR_PACKAGES.map((pkg) => (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() => {
                              setAmount(String(pkg.amount));
                              setNote(pkg.label);
                            }}
                            className="min-h-[36px] rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-slate-700 hover:border-[#8DC63F] hover:text-[#4D7C0F]"
                          >
                            {pkg.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {modal.serviceId === 'bills' && (
                      <div className="space-y-3">
                        <select
                          value={billerId}
                          onChange={(e) => {
                            const next = TELEBIRR_BILLERS.find((b) => b.id === e.target.value);
                            setBillerId(e.target.value);
                            if (next) setAmount(String(next.sampleDue));
                          }}
                          className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm"
                        >
                          {TELEBIRR_BILLERS.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={billRef}
                          onChange={(e) => setBillRef(e.target.value)}
                          placeholder="Customer / Bill Reference"
                          required
                          className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 font-mono-nums text-sm"
                        />
                      </div>
                    )}

                    {modal.serviceId === 'sanduq' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSanduqMode('loan')}
                          className={`min-h-[40px] rounded-xl border text-xs font-bold ${
                            sanduqMode === 'loan'
                              ? 'border-[#8DC63F] bg-[#8DC63F]/15 text-[#4D7C0F]'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          Endekise Loan (+ETB)
                        </button>
                        <button
                          type="button"
                          onClick={() => setSanduqMode('save')}
                          className={`min-h-[40px] rounded-xl border text-xs font-bold ${
                            sanduqMode === 'save'
                              ? 'border-[#0072BC] bg-[#0072BC]/12 text-[#0072BC]'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          Save to Sanduq
                        </button>
                      </div>
                    )}

                    {(modal.serviceId === 'send' ||
                      modal.serviceId === 'bank' ||
                      modal.serviceId === 'merchant') && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-slate-600">
                            {modal.serviceId === 'send'
                              ? isAm
                                ? 'የተቀባይ ስልክ'
                                : 'Phone Number'
                              : modal.serviceId === 'bank'
                                ? isAm
                                  ? 'የባንክ ሂሳብ ቁጥር'
                                  : 'Bank Account Number'
                                : isAm
                                  ? 'የነጋዴ ቁጥር'
                                  : 'Merchant Till ID'}
                          </label>
                          <input
                            type="text"
                            value={recipientAccountOrPhone}
                            onChange={(e) => setRecipientAccountOrPhone(e.target.value)}
                            required
                            placeholder={
                              modal.serviceId === 'send'
                                ? '0921408255'
                                : modal.serviceId === 'bank'
                                  ? '1000284913347'
                                  : '882914'
                            }
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-mono-nums text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600">
                            {isAm ? 'የተቀባይ ስም' : 'Recipient Name'}
                          </label>
                          <input
                            type="text"
                            value={recipientName}
                            onChange={(e) => setRecipientName(e.target.value)}
                            placeholder="Blen Ermiyas"
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    {modal.serviceId === 'send' && (
                      <div>
                        <label className="block text-xs font-medium text-slate-600">
                          {isAm ? 'የተቀባይ ቀሪ ሂሳብ (ለ127 SMS)' : 'Reception Current Balance (ETB · for 127 SMS)'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={recipientBalance}
                          onChange={(e) => setRecipientBalance(e.target.value)}
                          placeholder="e.g. 5400.00"
                          className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-mono-nums text-sm"
                        />
                      </div>
                    )}

                    {modal.serviceId !== 'fayda' && (
                      <>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-medium text-slate-600">
                              {isAm ? 'መጠን (ብር)' : 'Amount (ETB)'}
                            </label>
                            <input
                              type="number"
                              min="1"
                              step="0.01"
                              value={amount}
                              onChange={(e) => setAmount(e.target.value)}
                              required
                              placeholder="0.00"
                              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-mono-nums text-base font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600">
                              {isAm ? 'PIN ቁጥር' : 'telebirr PIN'}
                            </label>
                            <input
                              type="password"
                              value={pin}
                              onChange={(e) => setPin(e.target.value)}
                              maxLength={6}
                              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-mono-nums text-sm"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600">
                            {isAm ? 'ማስታወሻ' : 'Note (Optional)'}
                          </label>
                          <input
                            type="text"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Reason / Note"
                            className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm"
                          />
                        </div>
                      </>
                    )}

                    {formError && <p className="text-xs font-medium text-rose-600">{formError}</p>}

                    <button
                      type="submit"
                      className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0072BC] text-sm font-semibold text-white hover:bg-[#0061A3]"
                    >
                      {modal.serviceId === 'fayda'
                        ? isAm
                          ? 'ፋይዳን አገናኝ'
                          : 'Link Fayda ID'
                        : isAm
                          ? 'ክፍያውን አረጋግጥ'
                          : 'Confirm & Pay'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Single-Screen Telebirr Receipt Modal */}
            {modal.type === 'receipt' &&
              (() => {
                const tx = modal.transaction;
                const totalDebited = Number((tx.amountEtb + tx.feeEtb).toFixed(2));
                const fromLabel =
                  tx.direction === 'debit' ? `${wallet.holderName} (${wallet.phone})` : tx.counterparty;
                const toLabel =
                  tx.direction === 'debit' ? `${tx.counterparty} (${tx.accountOrPhone})` : `${wallet.holderName} (${wallet.phone})`;
                const qrPayload = `https://transactioninfo.ethiotelecom.et/receipt/${tx.reference}`;

                const parsedBal = Number(receiptSmsBalance.replace(/,/g, '').trim());
                const effectiveBal =
                  receiptSmsBalance.trim() !== '' && !Number.isNaN(parsedBal) && parsedBal >= 0
                    ? parsedBal
                    : (tx.recipientBalanceEtb ?? tx.balanceAfterEtb ?? wallet.balanceEtb);

                const smsText = buildTelebirrSmsText({
                  holderName: tx.direction === 'debit' ? tx.counterparty : wallet.holderName,
                  senderPhone: `251${wallet.phone.replace(/^0/, '')}`,
                  amountEtb: tx.amountEtb,
                  feeEtb: tx.feeEtb,
                  currentBalanceEtb: effectiveBal,
                  reference: tx.reference,
                  timestamp: tx.timestamp,
                  direction: tx.direction,
                  counterparty: tx.counterparty,
                });

                const cleanSmsNumber = (receiptSmsPhone || tx.accountOrPhone).replace(/\s+/g, '');
                const smsHref = `sms:${encodeURIComponent(cleanSmsNumber)}?body=${encodeURIComponent(smsText)}`;
                const shareSummary = `telebirr SuperApp Receipt\nRef: ${tx.reference}\nAmount: ${formatCbeAmount(tx.amountEtb)} ETB\nTo: ${toLabel}\nDate: ${tx.timestamp}`;

                return (
                  <div className="flex min-h-full flex-col bg-white">
                    <div className="relative bg-gradient-to-r from-[#8DC63F] to-[#0072BC] px-5 pb-12 pt-5 text-white">
                      <div className="flex items-start justify-between">
                        <div>
                          <h2 className="text-lg font-bold tracking-tight text-white">
                            {isAm ? 'እናመሰግናለን' : 'Thank you'}
                          </h2>
                          <p className="text-xs text-white/90">
                            {isAm ? 'ክፍያው ተሳክቷል' : 'Transaction Successful'}
                          </p>
                        </div>
                        <TelebirrLogo size={24} lightText />
                      </div>

                      <div className="absolute -bottom-8 left-1/2 -translate-x-1/2">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full border-[4px] border-white bg-[#8DC63F] shadow-md">
                          <Check className="h-8 w-8 stroke-[3.2] text-white" />
                        </div>
                      </div>
                    </div>

                    <div className="relative -mt-3 flex flex-1 flex-col rounded-t-[26px] bg-white px-4 pb-4 pt-9">
                      <p className="text-center font-mono-nums text-2xl font-extrabold text-slate-900">
                        {tx.direction === 'credit' ? '+' : '-'}
                        {formatCbeAmount(tx.amountEtb)} ETB
                      </p>
                      <p className="text-center text-xs font-bold text-[#6DAD2B]">
                        {isAm ? 'ተጠናቋል' : 'Completed'}
                      </p>

                      <div className="mt-3 rounded-2xl bg-[#F4F7FA] px-4 py-3.5 shadow-sm">
                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500">{isAm ? 'መለያ ቁጥር' : 'Transaction No.'}</span>
                            <span className="font-mono-nums font-bold text-black">{tx.reference}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500">{isAm ? 'ጊዜ' : 'Time'}</span>
                            <span className="font-bold text-black">{tx.timestamp}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500">{isAm ? 'ከ' : 'From'}</span>
                            <span className="truncate font-bold text-black">{fromLabel}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500">{isAm ? 'ወደ' : 'To'}</span>
                            <span className="truncate font-bold text-black">{toLabel}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500">{isAm ? 'አገልግሎት ክፍያ' : 'Service Fee'}</span>
                            <span className="font-mono-nums font-bold text-black">
                              {tx.feeEtb.toFixed(2)} ETB
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-1.5">
                            <span className="text-slate-600 font-semibold">{isAm ? 'ጠቅላላ' : 'Total Paid'}</span>
                            <span className="font-mono-nums font-extrabold text-black">
                              {formatCbeAmount(totalDebited)} ETB
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-col items-center">
                          <button
                            type="button"
                            onClick={() => setShowQrPayload((prev) => !prev)}
                            className="rounded-xl border border-slate-400 bg-white p-1"
                          >
                            <QrMatrix payload={qrPayload} size={96} />
                          </button>
                          {showQrPayload && (
                            <pre className="mt-2 w-full whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-2 text-[11px] text-slate-700">
                              {qrPayload}
                            </pre>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDownloadReceipt(tx)}
                          className="flex min-h-[36px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                        >
                          <ReceiptText className="h-3.5 w-3.5 text-slate-700" />
                          <span>{isAm ? 'ደረሰኝ' : 'Receipt'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleScreenshotReceipt(tx, qrPayload)}
                          className="flex min-h-[36px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                        >
                          <Scan className="h-3.5 w-3.5 text-slate-700" />
                          <span>{isAm ? 'ስክሪንሾት' : 'Screenshot'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareReceipt(tx, shareSummary)}
                          className="flex min-h-[36px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                        >
                          <Share2 className="h-3.5 w-3.5 text-slate-700" />
                          <span>{isAm ? 'አጋራ' : 'Share'}</span>
                        </button>
                      </div>

                      {receiptFeedback && (
                        <p className="mt-1 text-center text-[11px] font-medium text-[#0072BC]">
                          {receiptFeedback}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => setModal(null)}
                        className="mt-1.5 flex min-h-[42px] w-full items-center justify-center rounded-full bg-[#E3E5EA] px-6 text-sm font-semibold text-slate-700 hover:bg-[#D5D8E0]"
                      >
                        {isAm ? 'ዝጋ' : 'Close'}
                      </button>

                      {/* Subtle Single Dot Toggle for telebirr 127 SMS */}
                      <div className="mt-1 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setShowReceiptSms((prev) => !prev)}
                          aria-expanded={showReceiptSms}
                          aria-label={isAm ? 'የ127 ኤስኤምኤስ አሳይ' : 'Show telebirr 127 SMS'}
                          className="flex min-h-[24px] min-w-[44px] items-center justify-center rounded-full px-3 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
                        </button>
                      </div>

                      {showReceiptSms && (
                        <div className="mt-2 rounded-2xl border border-slate-200/80 bg-[#1B1D24] p-4 text-white">
                          <div className="flex items-center gap-2 border-b border-white/10 pb-2.5">
                            <MessageSquare className="h-4 w-4 text-[#8DC63F]" />
                            <span className="text-xs font-semibold text-[#8DC63F]">
                              {isAm ? 'የቴሌብር 127 ኤስኤምኤስ' : 'telebirr 127 SMS'}
                            </span>
                          </div>
                          <p className="mt-3 whitespace-pre-line break-words text-xs leading-relaxed text-slate-100">
                            {smsText}
                          </p>

                          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div>
                              <label className="block text-[11px] font-medium text-white/70">
                                {isAm ? 'የተቀባይ ስልክ ቁጥር' : 'Recipient Phone Number'}
                              </label>
                              <input
                                type="tel"
                                value={receiptSmsPhone}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setReceiptSmsPhone(v);
                                  handleUpdateTransactionSms(tx.id, {
                                    recipientPhone: v.trim() || undefined,
                                  });
                                }}
                                placeholder="+251 921 408 255"
                                className="mt-1 min-h-[40px] w-full rounded-xl border border-white/15 bg-white/10 px-3 font-mono-nums text-xs text-white focus:border-[#8DC63F] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-white/70">
                                {isAm ? 'የተቀባይ የአሁን ቀሪ ሂሳብ (ብር)' : 'Reception Current Balance (ETB)'}
                              </label>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={receiptSmsBalance}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setReceiptSmsBalance(v);
                                  const cleaned = v.replace(/,/g, '').trim();
                                  const num = Number(cleaned);
                                  if (cleaned !== '' && !Number.isNaN(num) && num >= 0) {
                                    handleUpdateTransactionSms(tx.id, { recipientBalanceEtb: num });
                                  }
                                }}
                                onBlur={() => {
                                  const cleaned = receiptSmsBalance.replace(/,/g, '').trim();
                                  const num = Number(cleaned);
                                  if (cleaned !== '' && !Number.isNaN(num) && num >= 0) {
                                    setReceiptSmsBalance(formatCbeAmount(num));
                                  }
                                }}
                                className="mt-1 min-h-[40px] w-full rounded-xl border border-white/15 bg-white/10 px-3 font-mono-nums text-xs text-white focus:border-[#8DC63F] focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(smsText);
                                } catch {
                                  // Ignore clipboard errors
                                }
                                setSmsCopied(true);
                                setTimeout(() => setSmsCopied(false), 1800);
                              }}
                              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/15"
                            >
                              {smsCopied ? (
                                <Check className="h-3.5 w-3.5 text-[#8DC63F]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>{smsCopied ? (isAm ? 'ተቀድቷል' : 'Copied') : isAm ? 'ኤስኤምኤስ ቅዳ' : 'Copy SMS'}</span>
                            </button>

                            <a
                              href={smsHref}
                              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#8DC63F] px-3 text-xs font-semibold text-slate-950 hover:bg-[#7DB632]"
                            >
                              <Send className="h-3.5 w-3.5" />
                              <span>{isAm ? 'SMS ላክ' : 'Send SMS Text'}</span>
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg lg:bottom-6 lg:left-auto lg:right-6 lg:translate-x-0"
        >
          {toast}
        </div>
      )}

      <OfflineIndicator language={language} />
    </div>
  );
};
