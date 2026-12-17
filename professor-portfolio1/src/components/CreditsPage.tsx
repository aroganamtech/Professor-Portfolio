import React, { useState, useEffect, useRef } from 'react';
import {
  Coins,
  CreditCard,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  Zap,
  FileText,
  MessageSquare,
  TrendingUp,
  Download,
  Smartphone,
  Building2,
  RefreshCw,
  Info,
  AlertCircle
} from 'lucide-react';
import { Professor } from '../types';
import { useCredits } from '../context/CreditsContext';
import { authHeaders } from '../utils/authService';
import {
  formatInrFromPaise,
  formatIstDateTime,
  openPaymentReceiptPdf,
  ReceiptPaymentData,
  ReceiptSettingsData
} from '../utils/receiptPdf';
import {
  CREDIT_PACKS,
  DEFAULT_PACK_ID,
  CREDITS_PER_CONNECTION,
  CUSTOM_CREDIT_RATE_INR,
  CUSTOM_MIN_INR,
  CUSTOM_MAX_INR,
  getPerCreditRate,
  getSavingsPercent,
  getConnectionRequestsCount,
  calculateGstBreakdown
} from '../config/creditPacks';

interface CreditsPageProps {
  currentUser: Professor | null;
  onUpdateCredits: (newCredits: number) => void;
  onNavigateHome: () => void;
  onNavigateProfile?: (id?: string) => void;
  onNavigateDashboard?: () => void;
  onNavigateLogin?: () => void;
}

interface CreditHistoryRow {
  id: string;
  user_id: string;
  amount: number;
  reason: string;
  timestamp: string;
}

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function getInitialSelectedPack(currentBalance: number, neededCredits: number): string {
  if (neededCredits > currentBalance) {
    const shortfall = neededCredits - currentBalance;
    const sorted = [...CREDIT_PACKS].sort((a, b) => a.credits - b.credits);
    const match = sorted.find((p) => p.credits >= shortfall);
    if (match) return match.id;
  }
  return DEFAULT_PACK_ID;
}

export const CreditsPage: React.FC<CreditsPageProps> = ({
  currentUser,
  onUpdateCredits,
  onNavigateHome,
  onNavigateProfile,
  onNavigateDashboard,
  onNavigateLogin
}) => {
  const { credits: currentCredits, updateCredits } = useCredits();

  // Read ?needed= from URL (e.g. ?needed=10 after a failed Connect attempt)
  const neededParam =
    typeof window !== 'undefined'
      ? Number(new URLSearchParams(window.location.search).get('needed') || 0)
      : 0;
  const shortfall =
    Number.isFinite(neededParam) && neededParam > 0 && neededParam > currentCredits
      ? neededParam - currentCredits
      : 0;

  // Selection state
  const [selectedPackageId, setSelectedPackageId] = useState<string>(() =>
    getInitialSelectedPack(currentCredits, neededParam)
  );
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [customAmountRaw, setCustomAmountRaw] = useState<string>(String(CUSTOM_MIN_INR));

  // Re-evaluate preselected pack if URL has ?needed= and balance loads
  useEffect(() => {
    if (neededParam > 0 && neededParam > currentCredits) {
      setSelectedPackageId(getInitialSelectedPack(currentCredits, neededParam));
    }
  }, [neededParam, currentCredits]);

  // Payment gateway config & state
  const [paymentsMode, setPaymentsMode] = useState<'test' | 'live'>('test');
  const [razorpayKeyId, setRazorpayKeyId] = useState<string>('rzp_test_demo');
  const [receiptSettings, setReceiptSettings] = useState<ReceiptSettingsData>({});
  const [connectionCost, setConnectionCost] = useState<number>(CREDITS_PER_CONNECTION);
  const [myPayments, setMyPayments] = useState<ReceiptPaymentData[]>([]);
  const [lastPaymentRecord, setLastPaymentRecord] = useState<ReceiptPaymentData | null>(null);
  const [testCheckoutOrder, setTestCheckoutOrder] = useState<{
    orderId: string;
    paymentId: string;
    amountPaise: number;
    credits: number;
    packName: string;
  } | null>(null);

  // Checkout transaction state + idempotency
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingStep, setProcessingStep] = useState<string>('');
  const isSubmittingRef = useRef<boolean>(false);
  const idempotencyKeyRef = useRef<string | null>(null);
  const packRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Toast state
  const [toastMessage, setToastMessage] = useState<string>('');
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('');
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const [lastReceipt, setLastReceipt] = useState<{
    txnId: string;
    creditsAdded: number;
    amountPaid: number;
    timestamp: string;
    paymentMethod: string;
  } | null>(null);

  // Credit history rows (loaded from backend + updated live)
  const [creditHistory, setCreditHistory] = useState<CreditHistoryRow[]>([]);

  const refreshPaymentsAndHistory = () => {
    if (!currentUser) return;
    fetch('/api/credit-history', { headers: authHeaders(), credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.history)) {
          setCreditHistory(data.history);
        }
      })
      .catch(() => {});
    fetch('/api/payments/my', { headers: authHeaders(), credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.payments)) {
          setMyPayments(data.payments);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetch('/api/payments/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setPaymentsMode(d.mode === 'live' ? 'live' : 'test');
          setRazorpayKeyId(d.keyId || 'rzp_test_demo');
          setReceiptSettings({
            platformName: d.platformName,
            gstin: d.gstin,
            supportEmail: d.supportEmail
          });
        }
      })
    fetch('/api/site/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        if (s && Number(s.connectionCost) > 0) {
          setConnectionCost(Number(s.connectionCost));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    refreshPaymentsAndHistory();
  }, [currentUser?.id]);

  // Reset idempotency key when selection changes
  useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [selectedPackageId, isCustomMode, customAmountRaw]);

  // Custom amount validation (INR -> Credits at ₹3.90 per credit, min ₹39, max ₹5,000)
  const parsedCustomAmount = Number(customAmountRaw);
  const isCustomValid =
    customAmountRaw.trim() !== '' &&
    Number.isFinite(parsedCustomAmount) &&
    parsedCustomAmount >= CUSTOM_MIN_INR &&
    parsedCustomAmount <= CUSTOM_MAX_INR;
  const customAmountInr = isCustomValid ? Math.round(parsedCustomAmount * 100) / 100 : 0;
  const customCreditsCount = isCustomValid
    ? Math.floor(customAmountInr / CUSTOM_CREDIT_RATE_INR)
    : 0;

  const canPay =
    !isProcessing && (!isCustomMode || (isCustomValid && customCreditsCount > 0));

  // Compute selected package or custom calculation
  const selectedPackage =
    CREDIT_PACKS.find((p) => p.id === selectedPackageId) ||
    CREDIT_PACKS.find((p) => p.id === DEFAULT_PACK_ID) ||
    CREDIT_PACKS[0];

  const creditsToBuy = isCustomMode ? customCreditsCount : selectedPackage.credits;
  const totalAmountInr = isCustomMode ? customAmountInr : selectedPackage.priceInr;
  const { subtotal: subtotalInr, gst: gstInr } = calculateGstBreakdown(totalAmountInr);

  // Keyboard arrow navigation for pack radiogroup
  const handlePackKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, idx: number) => {
    const total = CREDIT_PACKS.length;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      nextIdx = (idx + 1) % total;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      nextIdx = (idx - 1 + total) % total;
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      setSelectedPackageId(CREDIT_PACKS[idx].id);
      return;
    }
    if (nextIdx !== null) {
      setSelectedPackageId(CREDIT_PACKS[nextIdx].id);
      packRefs.current[nextIdx]?.focus();
    }
  };

  // Complete Razorpay verification on server
  const verifyRazorpayPayment = async (params: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    method?: string;
  }) => {
    setIsProcessing(true);
    setProcessingStep('Verifying payment...');
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify(params)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payment verification failed.');

      const newTotal = data.credits ?? currentCredits + creditsToBuy;
      await updateCredits(newTotal);
      onUpdateCredits(newTotal);

      if (data.payment) {
        setLastPaymentRecord(data.payment);
        setLastReceipt({
          txnId: data.payment.receipt_number || data.payment.id,
          creditsAdded: data.payment.credits,
          amountPaid: Math.round((data.payment.total || 0) / 100),
          timestamp: formatIstDateTime(data.payment.paid_at || data.payment.created_at),
          paymentMethod: String(data.payment.method || 'razorpay').toUpperCase()
        });
      }
      refreshPaymentsAndHistory();
      showToast(`${data.payment?.credits || creditsToBuy} credits added`);
      idempotencyKeyRef.current = null;
    } catch (err: any) {
      showToast(err?.message || 'Verification failed.');
    } finally {
      setIsProcessing(false);
      setProcessingStep('');
      isSubmittingRef.current = false;
    }
  };

  const reportPaymentFailure = async (orderId: string, reason: string) => {
    try {
      await fetch('/api/payments/fail', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify({ razorpay_order_id: orderId, reason })
      });
      refreshPaymentsAndHistory();
    } catch {
      // ignore
    }
  };

  // Handle Razorpay order creation + checkout
  const handlePurchase = async () => {
    if (!currentUser && onNavigateLogin) {
      onNavigateLogin();
      return;
    }
    if (isSubmittingRef.current || !canPay || creditsToBuy <= 0) return;

    isSubmittingRef.current = true;
    setIsProcessing(true);
    setProcessingStep('Creating Razorpay order...');

    try {
      const payload = isCustomMode
        ? { mode: 'custom', customAmountInr }
        : { packId: selectedPackage.id };

      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const orderData = await res.json();
      if (!res.ok) {
        throw new Error(orderData.error || 'Could not create payment order.');
      }

      // If no live/test Razorpay key is configured, open interactive Test Checkout modal
      if (!orderData.keyId || orderData.keyId === 'rzp_test_demo' || orderData.isSimulatedOrder) {
        setTestCheckoutOrder({
          orderId: orderData.orderId,
          paymentId: orderData.paymentId,
          amountPaise: orderData.amountPaise,
          credits: orderData.credits,
          packName: orderData.packName
        });
        setIsProcessing(false);
        setProcessingStep('');
        isSubmittingRef.current = false;
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Failed to load Razorpay Checkout script.');
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency || 'INR',
        name: receiptSettings.platformName || 'Professor Portfolio',
        description: `${orderData.packName} (${orderData.credits} Credits)`,
        order_id: orderData.orderId,
        prefill: {
          name: currentUser?.name || '',
          email: currentUser?.email || ''
        },
        theme: { color: '#52268A' },
        handler: (response: any) => {
          verifyRazorpayPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            method: 'razorpay'
          });
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
            setProcessingStep('');
            isSubmittingRef.current = false;
          }
        }
      });

      rzp.on('payment.failed', (resp: any) => {
        reportPaymentFailure(orderData.orderId, resp?.error?.description || 'Payment failed');
        showToast(resp?.error?.description || 'Payment failed. Please try again.');
        setIsProcessing(false);
        setProcessingStep('');
        isSubmittingRef.current = false;
      });

      rzp.open();
    } catch (err: any) {
      showToast(err?.message || 'Unable to start payment.');
      setIsProcessing(false);
      setProcessingStep('');
      isSubmittingRef.current = false;
    }
  };

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#403047] pb-28 lg:pb-16 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-24 right-4 sm:right-6 z-50 px-4 py-3 rounded-xl bg-[#403047] text-white text-xs sm:text-sm font-bold shadow-lg flex items-center gap-2 animate-fadeIn"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header / Breadcrumbs Bar */}
      <div className="w-full bg-[#ffffff] border-b border-slate-200/80 sticky top-0 z-30 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (currentUser && onNavigateProfile) {
                  onNavigateProfile(currentUser.username || currentUser.userId || currentUser.id);
                } else {
                  onNavigateHome();
                }
              }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full neu-btn-secondary text-xs font-bold text-[#403047] hover:text-[#54258A] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A]"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-[#4B4352]">
              <button
                type="button"
                onClick={onNavigateHome}
                className="hover:text-[#54258A] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded"
              >
                Home
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-[#54258A] font-bold">Credits & Workspace Wallet</span>
            </nav>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 space-y-5">
        {/* Shortfall Banner when arriving from failed Connect attempt (?needed=10) */}
        {shortfall > 0 && (
          <div
            role="alert"
            className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 flex items-center gap-3 text-sm font-bold text-[#403047]"
          >
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
            <span>You need {shortfall} more credits to send a connection request.</span>
          </div>
        )}

        {/* HERO SECTION */}
        <div className="neu-card rounded-2xl p-4 sm:p-5 border border-[#EAE6ED]">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F5F0FA] border border-[#54258A]/20 text-[#54258A] text-[11px] font-black uppercase tracking-wider">
                <Coins className="w-3 h-3" aria-hidden="true" />
                Academic Credits Wallet
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#403047] tracking-tight">
                Buy & Manage Academic Credits
              </h1>
              <p className="text-xs sm:text-sm text-[#4B4352] max-w-2xl font-medium">
                Use credits to send connection requests, download verified academic CVs, and message faculty directly.
              </p>
            </div>

            {/* Current Available Credits */}
            <div className="w-full lg:w-auto shrink-0">
              <div className="px-4 py-3 rounded-2xl neu-raised bg-[#F5F0FA]/50 border border-[#54258A]/20 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#54258A] text-white flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#4B4352]">
                    Your Current Balance
                  </div>
                  <div className="text-2xl font-black text-[#54258A] leading-tight">
                    {currentCredits}{' '}
                    <span className="text-xs font-bold text-[#403047]">Credits</span>
                  </div>
                  <div className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> Ready for immediate use
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RECEIPT / SUCCESS BANNER */}
        {lastReceipt && (
          <div className="neu-card rounded-2xl p-5 border-2 border-emerald-500 bg-emerald-50/40 animate-slideDown">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black uppercase">
                    Payment Successful
                  </div>
                  <h3 className="text-lg font-black text-[#403047] mt-1">
                    +{lastReceipt.creditsAdded} Credits Added to Workspace!
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4B4352] font-medium mt-0.5">
                    Transaction ID: <span className="font-mono font-bold text-[#403047]">{lastReceipt.txnId}</span> • Paid:{' '}
                    <span className="font-bold text-[#54258A]">₹{lastReceipt.amountPaid} INR</span> via {lastReceipt.paymentMethod}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                {lastPaymentRecord && (
                  <button
                    type="button"
                    onClick={() => openPaymentReceiptPdf(lastPaymentRecord, receiptSettings)}
                    className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-white border border-emerald-600 text-emerald-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-emerald-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Download Receipt
                  </button>
                )}
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="flex-1 md:flex-none px-4 py-2 rounded-xl neu-btn-primary text-xs font-bold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A]"
                >
                  Go to Directory →
                </button>
                {onNavigateDashboard && (
                  <button
                    type="button"
                    onClick={onNavigateDashboard}
                    className="flex-1 md:flex-none px-4 py-2 rounded-xl neu-btn-secondary text-xs font-bold text-[#403047] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A]"
                  >
                    Open Dashboard
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MAIN PURCHASE & CALCULATOR GRID: Desktop 2 columns, Tablet/Mobile 1 column */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT 7 COLUMNS: Choose Credit Options */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-[#403047]">Select Credit Package</h2>
                <p className="text-xs text-[#4B4352] font-semibold mt-0.5">
                  1 connection request = {connectionCost} credits
                </p>
              </div>

              {/* Mode Toggle: Preset vs Custom */}
              <div
                role="tablist"
                aria-label="Credit purchase mode"
                className="inline-flex items-center gap-1.5 p-1 rounded-full neu-inset text-xs font-bold self-start sm:self-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isCustomMode}
                  onClick={() => setIsCustomMode(false)}
                  className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] ${
                    !isCustomMode
                      ? 'bg-[#54258A] text-white shadow-sm'
                      : 'text-[#403047] hover:text-[#54258A]'
                  }`}
                >
                  Preset Packs
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isCustomMode}
                  onClick={() => setIsCustomMode(true)}
                  className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] ${
                    isCustomMode
                      ? 'bg-[#54258A] text-white shadow-sm'
                      : 'text-[#403047] hover:text-[#54258A]'
                  }`}
                >
                  Custom Amount
                </button>
              </div>
            </div>

            {/* PRESET PACKAGES LIST (3 Packs from config) */}
            {!isCustomMode ? (
              <div
                role="radiogroup"
                aria-label="Preset credit packages"
                className="flex flex-col gap-3.5"
              >
                {CREDIT_PACKS.map((pkg, idx) => {
                  const isSelected = selectedPackageId === pkg.id;
                  const perCreditRate = getPerCreditRate(pkg);
                  const savingsPercent = getSavingsPercent(pkg);
                  const connectionCount = getConnectionRequestsCount(pkg.credits);

                  return (
                    <div
                      key={pkg.id}
                      ref={(el) => {
                        packRefs.current[idx] = el;
                      }}
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => setSelectedPackageId(pkg.id)}
                      onKeyDown={(e) => handlePackKeyDown(e, idx)}
                      className={`p-5 sm:p-6 rounded-2xl transition-all cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] ${
                        isSelected
                          ? 'border-2 border-[#54258A] bg-[#F5F0FA] shadow-sm'
                          : 'border border-[#EAE6ED] bg-white hover:border-[#54258A]/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                          {/* Selection Radio Circle */}
                          <div
                            aria-hidden="true"
                            className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'border-[#54258A] bg-[#54258A]'
                                : 'border-gray-400 bg-white'
                            }`}
                          >
                            {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                          </div>

                          <div className="min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-extrabold text-base sm:text-lg text-[#403047]">
                                {pkg.name}
                              </h3>
                              <span className="px-2.5 py-0.5 rounded-md bg-white border border-[#EAE6ED] text-xs font-black text-[#54258A]">
                                {pkg.credits} Credits
                              </span>
                              {savingsPercent > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">
                                  Save {savingsPercent}%
                                </span>
                              )}
                            </div>

                            <p className="text-xs sm:text-sm text-[#4B4352] font-medium">
                              {pkg.description}
                            </p>

                            <p className="text-xs font-bold text-[#54258A]">
                              = {connectionCount} connection {connectionCount === 1 ? 'request' : 'requests'}
                            </p>
                          </div>
                        </div>

                        {/* Top-Right Badge (inside card) + Bold Price + Per-credit Rate */}
                        <div className="flex flex-col items-end gap-1 shrink-0 text-right">
                          {pkg.badge && (
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wide uppercase mb-0.5 ${
                                pkg.popular
                                  ? 'bg-[#54258A] text-white'
                                  : 'bg-emerald-700 text-white'
                              }`}
                            >
                              {pkg.badge}
                            </span>
                          )}
                          <div className="text-2xl font-black text-[#403047] leading-tight">
                            ₹{pkg.priceInr}
                          </div>
                          <div className="text-[11px] font-semibold text-[#595160]">
                            ₹{perCreditRate.toFixed(2)} per credit
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* CUSTOM AMOUNT CALCULATOR (₹39 to ₹5,000 at ₹3.90 per credit) */
              <div className="rounded-2xl border border-[#EAE6ED] bg-white p-6 sm:p-7 space-y-5">
                <div className="space-y-1">
                  <h3 className="font-black text-lg text-[#403047]">Custom Amount</h3>
                  <p className="text-xs text-[#4B4352] font-medium">
                    Enter an amount between ₹{CUSTOM_MIN_INR} and ₹{CUSTOM_MAX_INR.toLocaleString()} (₹{CUSTOM_CREDIT_RATE_INR.toFixed(2)} per credit).
                  </p>
                </div>

                {/* Amount Input in INR */}
                <div className="space-y-2.5">
                  <label htmlFor="custom-amount-input" className="block text-xs font-bold text-[#403047]">
                    Amount in INR (₹):
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-3 text-lg font-black text-[#4B4352]">
                      ₹
                    </span>
                    <input
                      id="custom-amount-input"
                      type="number"
                      min={CUSTOM_MIN_INR}
                      max={CUSTOM_MAX_INR}
                      step="1"
                      value={customAmountRaw}
                      onChange={(e) => setCustomAmountRaw(e.target.value)}
                      aria-invalid={!isCustomValid}
                      aria-describedby={!isCustomValid ? 'custom-amount-error' : undefined}
                      className={`w-full h-12 pl-9 pr-16 text-lg font-black text-[#403047] bg-white border rounded-xl focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] ${
                        isCustomValid ? 'border-[#EAE6ED]' : 'border-red-600'
                      }`}
                    />
                    <span className="absolute right-4 top-3.5 text-xs font-bold text-[#4B4352]">
                      INR
                    </span>
                  </div>

                  {!isCustomValid && (
                    <p id="custom-amount-error" role="alert" className="text-xs font-semibold text-red-700">
                      Enter an amount between ₹{CUSTOM_MIN_INR} and ₹{CUSTOM_MAX_INR.toLocaleString()}.
                    </p>
                  )}
                </div>

                {/* Live Conversion Summary */}
                <div className="p-4 rounded-xl bg-[#F5F0FA] border border-[#54258A]/20 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Coins className="w-5 h-5 text-[#54258A]" aria-hidden="true" />
                    <span className="text-sm font-bold text-[#403047]">
                      {isCustomValid ? `₹${customAmountInr} INR` : 'Invalid amount'}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[#4B4352] font-semibold">Converted Credits: </span>
                    <span className="text-xl font-black text-[#54258A]">
                      {isCustomValid ? `${customCreditsCount} Credits` : '—'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* WHAT YOU CAN DO WITH CREDITS (Utility Breakdown) */}
            <div className="neu-card rounded-2xl p-5 space-y-3.5 border border-[#EAE6ED]">
              <h3 className="font-extrabold text-base text-[#403047] flex items-center gap-2">
                <Info className="w-4 h-4 text-[#54258A]" aria-hidden="true" />
                How Academic Credits Are Used
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl neu-inset flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-slate-100 text-[#54258A] flex items-center justify-center shrink-0 font-bold">
                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="font-black text-[#403047] block">10 Credits</span>
                    <span className="text-[#4B4352] font-medium">Send a Faculty Connection Request</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl neu-inset flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-slate-100 text-[#54258A] flex items-center justify-center shrink-0 font-bold">
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="font-black text-[#403047] block">1 Credit</span>
                    <span className="text-[#4B4352] font-medium">Download Full Official Academic CV (PDF)</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl neu-inset flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-slate-100 text-[#54258A] flex items-center justify-center shrink-0 font-bold">
                    <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="font-black text-[#403047] block">2 Credits</span>
                    <span className="text-[#4B4352] font-medium">Boost / Feature Profile in National Directory</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl neu-inset flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-slate-100 text-[#54258A] flex items-center justify-center shrink-0 font-bold">
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="font-black text-[#403047] block">2 Credits</span>
                    <span className="text-[#4B4352] font-medium">Export Citation Metrics & Publications Dossier</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT 5 COLUMNS: Sticky Order Summary & Payment Checkout */}
          <div className="lg:col-span-5 lg:sticky lg:top-[100px]">
            <div className="neu-card rounded-3xl p-6 space-y-5 border border-[#EAE6ED]">
              <div className="border-b border-slate-200/80 pb-3.5">
                <h2 className="text-lg font-black text-[#403047]">Order Summary</h2>
                <p className="text-xs text-[#4B4352] font-medium">Instant credit delivery to your account</p>
              </div>

              {/* Order Breakdown (18% GST Inclusive) */}
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-[#4B4352] font-medium">Base credits</span>
                  <span className="font-bold text-[#403047]">{creditsToBuy}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-[#4B4352] font-medium">Credits to Add</span>
                  <span className="font-black text-[#54258A]">{creditsToBuy} Credits</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-[#4B4352] font-medium">Subtotal</span>
                  <span className="font-semibold text-[#403047]">₹{subtotalInr.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-[#4B4352] font-medium">GST (18% incl.)</span>
                  <span className="font-semibold text-[#403047]">₹{gstInr.toFixed(2)}</span>
                </div>

                <div className="border-t border-slate-200/80 pt-3 flex justify-between items-baseline">
                  <span className="text-base font-black text-[#403047]">Total Payable</span>
                  <div className="text-right">
                    <span className="text-2xl sm:text-3xl font-black text-[#54258A]">
                      ₹{totalAmountInr}
                    </span>
                    <span className="text-xs font-bold text-[#4B4352] ml-1">INR</span>
                  </div>
                </div>
              </div>

              {/* RAZORPAY CHECKOUT INFO */}
              <div className="p-3.5 rounded-xl bg-[#F7F5FB] border border-[#E4DAF2] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#2B1F3D]">Pay via Razorpay</span>
                  {paymentsMode === 'test' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FEF4E6] text-[#B26A00] text-[11px] font-bold">
                      Test mode, no real money
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[#5B5570]">
                  Supports UPI, Credit/Debit Cards, NetBanking &amp; Wallets inside Razorpay Checkout.
                </p>
              </div>

              {/* DESKTOP PAY BUTTON */}
              <div className="hidden lg:block">
                <button
                  type="button"
                  disabled={!canPay}
                  onClick={handlePurchase}
                  className={`w-full py-3.5 px-4 rounded-2xl bg-[#54258A] text-white font-black text-sm tracking-wide shadow-md transition-all flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] ${
                    !canPay
                      ? 'opacity-50 cursor-not-allowed'
                      : 'cursor-pointer hover:bg-[#431d70]'
                  }`}
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>{processingStep || 'Processing Payment...'}</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Pay ₹{totalAmountInr} & Add {creditsToBuy} Credits</span>
                    </>
                  )}
                </button>
              </div>

              {/* Security Footnote */}
              <div className="flex items-center justify-center gap-2 text-[11px] text-[#4B4352] font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>Secured by Razorpay</span>
              </div>
            </div>
          </div>
        </div>

        {/* PAYMENT HISTORY (WITH RECEIPT DOWNLOAD) */}
        {myPayments.length > 0 && (
          <div className="neu-card rounded-3xl p-6 sm:p-7 space-y-4 border border-[#EAE6ED]">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg text-[#403047]">Payment History</h3>
              <span className="text-xs font-bold text-[#4B4352]">Receipts &amp; Tax Invoices</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 text-[#4B4352] font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-2.5 px-3">Date (IST)</th>
                    <th className="py-2.5 px-3">Receipt #</th>
                    <th className="py-2.5 px-3">Pack</th>
                    <th className="py-2.5 px-3">Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-50">
                  {myPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/40 font-medium">
                      <td className="py-3 px-3 text-[#4B4352]">{formatIstDateTime(p.paid_at || p.created_at)}</td>
                      <td className="py-3 px-3 font-mono font-bold text-[#54258A]">{p.receipt_number}</td>
                      <td className="py-3 px-3 text-[#403047]">{p.pack_name} ({p.credits} cr)</td>
                      <td className="py-3 px-3 font-bold text-[#403047]">{formatInrFromPaise(p.total)}</td>
                      <td className="py-3 px-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          p.status === 'success' ? 'bg-emerald-100 text-emerald-800' :
                          p.status === 'refunded' ? 'bg-amber-100 text-amber-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {p.status === 'success' ? (
                          <button
                            type="button"
                            onClick={() => openPaymentReceiptPdf(p, receiptSettings)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F3EDFB] text-[#52268A] font-bold hover:bg-[#E4DAF2] cursor-pointer"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            PDF
                          </button>
                        ) : (
                          <span className="text-[#5B5570]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CREDIT HISTORY TABLE */}
        <div className="neu-card rounded-3xl p-6 sm:p-7 space-y-4 border border-[#EAE6ED]">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-lg text-[#403047]">Credit History</h3>
            <span className="text-xs font-bold text-[#4B4352]">Live Workspace Ledger</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 text-[#4B4352] font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3">User ID</th>
                  <th className="py-2.5 px-3">Reason</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {creditHistory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 px-3 text-center text-[#4B4352] font-medium">
                      No credit transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  creditHistory.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/40 font-medium">
                      <td className="py-3 px-3 font-mono font-bold text-[#403047]">{row.user_id}</td>
                      <td className="py-3 px-3 text-[#403047]">{row.reason}</td>
                      <td
                        className={`py-3 px-3 font-black ${
                          row.amount >= 0 ? 'text-emerald-700' : 'text-[#54258A]'
                        }`}
                      >
                        {row.amount >= 0 ? `+${row.amount}` : row.amount}
                      </td>
                      <td className="py-3 px-3 text-[#4B4352]">
                        {new Date(row.timestamp).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short'
                        })}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                          <CheckCircle2 className="w-2.5 h-2.5" aria-hidden="true" /> Completed
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* RAZORPAY TEST CHECKOUT MODAL (when keyId is rzp_test_demo) */}
      {testCheckoutOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Razorpay Test Checkout"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-[#E4DAF2] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FEF4E6] text-[#B26A00] text-[11px] font-bold">
                  Razorpay Test Mode
                </span>
                <h3 className="text-lg font-bold text-[#2B1F3D] mt-1">{testCheckoutOrder.packName}</h3>
              </div>
              <div className="text-xl font-black text-[#52268A]">
                {formatInrFromPaise(testCheckoutOrder.amountPaise)}
              </div>
            </div>
            <p className="text-xs text-[#5B5570]">
              Order ID: <span className="font-mono font-semibold">{testCheckoutOrder.orderId}</span> • Credits:{' '}
              <strong>{testCheckoutOrder.credits}</strong>
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const order = testCheckoutOrder;
                  setTestCheckoutOrder(null);
                  verifyRazorpayPayment({
                    razorpay_order_id: order.orderId,
                    razorpay_payment_id: `pay_test_${Date.now()}`,
                    razorpay_signature: 'test_mode_signature',
                    method: 'upi'
                  });
                }}
                className="w-full h-11 rounded-xl bg-[#52268A] hover:bg-[#43206F] text-white font-bold text-sm cursor-pointer"
              >
                Complete Test Payment (Success)
              </button>
              <button
                type="button"
                onClick={() => {
                  const order = testCheckoutOrder;
                  setTestCheckoutOrder(null);
                  reportPaymentFailure(order.orderId, 'Cancelled or failed in test checkout');
                  showToast('Test payment marked as failed.');
                }}
                className="w-full h-10 rounded-xl border border-[#E4DAF2] text-[#C0262D] font-semibold text-xs hover:bg-[#FCEAEA] cursor-pointer"
              >
                Simulate Payment Failure
              </button>
              <button
                type="button"
                onClick={() => setTestCheckoutOrder(null)}
                className="w-full h-9 text-xs text-[#5B5570] hover:text-[#2B1F3D] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE FIXED BOTTOM BAR WITH PAY BUTTON */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#EAE6ED] shadow-[0_-4px_20px_rgba(64,48,71,0.1)] px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-[#4B4352] truncate">
            {creditsToBuy} Credits
          </div>
          <div className="text-lg font-black text-[#54258A] leading-tight">
            ₹{totalAmountInr} <span className="text-[11px] font-bold text-[#4B4352]">INR</span>
          </div>
        </div>
        <button
          type="button"
          disabled={!canPay}
          onClick={handlePurchase}
          className={`flex-1 max-w-xs py-3 px-4 rounded-xl bg-[#54258A] text-white font-black text-xs sm:text-sm tracking-wide transition-all flex items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] ${
            !canPay ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-[#431d70]'
          }`}
        >
          {isProcessing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Processing...</span>
            </>
          ) : (
            <span>Pay ₹{totalAmountInr} & Add {creditsToBuy} Credits</span>
          )}
        </button>
      </div>
    </div>
  );
};

export default CreditsPage;
