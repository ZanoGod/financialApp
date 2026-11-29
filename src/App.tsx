import React, { useCallback, useEffect, useState } from "react";
import {
  Home,
  CreditCard,
  Plus,
  ArrowRightLeft,
  X,
  History,
  Landmark,
  Wallet,
  Banknote,
  TrendingUp,
  TrendingDown,
  PlusCircle,
  Trash2,
  RefreshCw,
  PiggyBank,
  Pencil,
  Sun,
  Moon,
  Smartphone,
  LoaderCircle,
  Search,
} from "lucide-react";
import "./App.css";
import { useToast } from "./components/toastContext";

import {
  ApiError,
  api,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from "./services/api";

interface AccountData {
  id: number;
  name: string;
  balance: number;
  type: string;
  color: string;
  bg: string;
}

interface TransactionData {
  id: number;
  account_id?: number;
  category_id?: number | null;
  amount: number;
  type: string;
  category: string;
  account: string;
  date: string;
  desc: string;
  period_id?: number | null;
  period_name?: string | null;
  period_status?: string | null;
}

interface FinancialPeriod {
  id: number;
  name: string | null;
  start_date: string;
  end_date: string | null;
  status: "active" | "archived";
  closed_at?: string | null;
  transaction_count?: number;
  total_income?: number;
  total_expenses?: number;
  net_income?: number;
}

interface MonthlySummary {
  id: number;
  year: number;
  month: number;
  total_income: number;
  total_expense: number;
  net_savings: number;
  account_snapshot: Array<Record<string, unknown>>;
  category_breakdown: Array<Record<string, unknown>>;
  notes: string | null;
  closed_at: string;
}

interface LoanData {
  id: number;
  name: string;
  total: number;
  remaining: number;
  type: string;
}

interface SavingsData {
  id: number;
  name: string;
  target: number;
  saved: number;
  target_date?: string | null;
}

interface CategoryData {
  id: number;
  name: string;
  type: string;
}

interface PinResponse {
  token: string;
  expires_at: number;
  remember_hours: 24 | 72;
}

const formatMMK = (num: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(num);

const getAccountTypeIcon = (type: string) =>
  type === "cash" ? Banknote : type === "ewallet" ? Wallet : Landmark;

const AccountTypeIcon = ({ type, size = 17 }: { type: string; size?: number }) => {
  const Icon = getAccountTypeIcon(type);
  return <Icon size={size} />;
};

const groupExpensesByAccount = (
  items: TransactionData[],
  accounts: AccountData[],
) => {
  const grouped = new Map<
    string,
    { name: string; type: string; total: number; count: number }
  >();
  items
    .filter((item) => item.type === "expense")
    .forEach((item) => {
      const name = item.account?.trim() || "Unassigned account";
      const key = item.account_id ? `account-${item.account_id}` : name.toLowerCase();
      const account = accounts.find(
        (candidate) =>
          candidate.id === item.account_id ||
          candidate.name.toLowerCase() === name.toLowerCase(),
      );
      const current = grouped.get(key) ?? {
        name,
        type: account?.type ?? "bank",
        total: 0,
        count: 0,
      };
      current.total += Number(item.amount) || 0;
      current.count += 1;
      grouped.set(key, current);
    });
  return [...grouped.entries()]
    .map(([key, value]) => ({ key, ...value }))
    .sort((a, b) => b.total - a.total);
};

const formatInputValue = (value: string) => {
  const numeric = value.replace(/[^0-9]/g, "");
  return numeric
    ? new Intl.NumberFormat("en-US").format(parseInt(numeric, 10))
    : "";
};

const parseInputValue = (value: string) =>
  value ? parseFloat(value.replace(/,/g, "")) : 0;

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const today = new Date();
  if (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  ) {
    return "Today";
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

const errorMessage = (error: unknown) => {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong.";
};

const LoadingButton = ({
  children,
  loading = false,
  loadingLabel,
  disabled,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  loadingLabel: React.ReactNode;
}) => (
  <button
    {...props}
    className={className}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
  >
    <span className="action-button-content">
      {loading && <LoaderCircle className="liquid-button-spinner" size={17} />}
      <span>{loading ? loadingLabel : children}</span>
    </span>
  </button>
);

/* UPGRADED: Sleek Swipeable Item to prevent glass color bleed */
const SwipeableItem = ({
  children,
  onDelete,
  className = "",
}: {
  children: React.ReactNode;
  onDelete: () => void | Promise<void>;
  className?: string;
}) => {
  const [startX, setStartX] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const start = (x: number) => {
    if (deleting) return;
    setStartX(x);
    setDragging(true);
  };

  const move = (x: number) => {
    if (!dragging || startX === null) return;
    setOffset(Math.max(-80, Math.min(0, x - startX)));
  };

  const end = () => {
    if (deleting) return;
    setDragging(false);
    setOffset(offset < -40 ? -80 : 0);
    setStartX(null);
  };

  const deleteItem = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await onDelete();
    } finally {
      setDeleting(false);
      setOffset(0);
    }
  };

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Background action layer is only visible during swipe */}
      <div
        className="absolute inset-y-0 right-0 w-24 flex items-center justify-end pr-5 transition-opacity duration-200"
        style={{ opacity: offset < -10 ? 1 : 0 }}
      >
        <button
          onClick={deleteItem}
          disabled={deleting}
          className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center text-white shadow-md active:scale-[0.96] transition-transform"
          aria-label={deleting ? "Deleting" : "Delete"}
          aria-busy={deleting || undefined}
        >
          {deleting ? (
            <LoaderCircle className="liquid-button-spinner" size={18} />
          ) : (
            <Trash2 size={18} />
          )}
        </button>
      </div>

      <div
        className="relative z-10 w-full h-full"
        style={{
          transform: `translateX(${offset}px)`,
          transition: dragging
            ? "none"
            : "transform 250ms cubic-bezier(0.2, 0, 0, 1)",
          touchAction: "pan-y",
        }}
        onTouchStart={(e) => start(e.touches[0].clientX)}
        onTouchMove={(e) => move(e.touches[0].clientX)}
        onTouchEnd={end}
        onMouseDown={(e) => start(e.clientX)}
        onMouseMove={(e) => move(e.clientX)}
        onMouseUp={end}
        onMouseLeave={() => dragging && end()}
      >
        {children}
      </div>
    </div>
  );
};

const TopBar = ({
  title,
  syncStatus,
  isError,
  isSyncing,
  onSync,
  darkMode,
  onToggleTheme,
  onInstallHelp,
}: {
  title: string;
  syncStatus: string;
  isError: boolean;
  isSyncing: boolean;
  onSync: () => void | Promise<void>;
  darkMode: boolean;
  onToggleTheme: () => void;
  onInstallHelp: () => void;
}) => (
  <header className="app-topbar">
    <h1>{title}</h1>

    <div className="sync-area">
      <button
        className="theme-toggle ios-glass-clear install-icon-button"
        onClick={onInstallHelp}
        aria-label="Installation help"
        title="Install app"
      >
        <Smartphone size={16} />
      </button>
      <button
        className="theme-toggle ios-glass"
        onClick={onToggleTheme}
        aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
        title={darkMode ? "Light mode" : "Dark mode"}
      >
        {darkMode ? <Sun size={17} /> : <Moon size={17} />}
      </button>
      <button
        onClick={onSync}
        disabled={isSyncing || syncStatus === "Syncing..."}
        className="sync-button"
        aria-label={isSyncing ? "Syncing data" : "Sync data"}
        aria-busy={isSyncing || undefined}
        title={isSyncing ? "Syncing data..." : "Sync data"}
      >
        <RefreshCw
          size={14}
          className={isSyncing ? "animate-spin" : ""}
        />
      </button>
      <span className={`sync-status ${isError ? "error" : ""}`}>
        <span className="sync-dot" />
        {syncStatus}
      </span>
    </div>
  </header>
);

const DashboardSkeletonContent = () => (
  <div className="dashboard-skeleton-content" aria-hidden="true">
    <section className="skeleton-balance-card" style={{ "--skeleton-delay": "0ms" } as React.CSSProperties}>
      <span className="skeleton-block skeleton-label" />
      <span className="skeleton-block skeleton-balance-value" />
      <div className="skeleton-balance-stats">
        <span className="skeleton-block skeleton-stat" />
        <span className="skeleton-block skeleton-stat" />
      </div>
    </section>

    <section className="skeleton-section" style={{ "--skeleton-delay": "70ms" } as React.CSSProperties}>
      <div className="skeleton-section-heading">
        <span className="skeleton-block skeleton-heading" />
        <span className="skeleton-block skeleton-link" />
      </div>
      <div className="skeleton-account-row">
        {[0, 1, 2].map((item) => (
          <div className="skeleton-account-card" key={item}>
            <span className="skeleton-block skeleton-account-icon" />
            <span className="skeleton-block skeleton-account-name" />
            <span className="skeleton-block skeleton-account-amount" />
          </div>
        ))}
      </div>
    </section>

    <section className="skeleton-section skeleton-transactions" style={{ "--skeleton-delay": "140ms" } as React.CSSProperties}>
      <div className="skeleton-section-heading">
        <span className="skeleton-block skeleton-heading" />
        <span className="skeleton-block skeleton-link" />
      </div>
      <div className="skeleton-transaction-card">
        {[0, 1, 2, 3].map((item) => (
          <div className="skeleton-transaction-row" key={item}>
            <span className="skeleton-block skeleton-transaction-icon" />
            <span className="skeleton-transaction-copy">
              <span className="skeleton-block skeleton-transaction-title" />
              <span className="skeleton-block skeleton-transaction-subtitle" />
            </span>
            <span className="skeleton-block skeleton-transaction-amount" />
          </div>
        ))}
      </div>
    </section>
  </div>
);

const DashboardSkeleton = ({ darkMode }: { darkMode: boolean }) => (
  <div className={`app-outer${darkMode ? " dark" : ""}`}>
    <div
      className={`app-shell finance-app-shell ios-surface loading-dashboard${darkMode ? " dark" : ""}`}
      role="status"
      aria-label="Loading your finance dashboard"
      aria-busy="true"
    >
      <span className="visually-hidden">Loading your finance dashboard</span>
      <header className="app-topbar skeleton-topbar" aria-hidden="true">
        <span className="skeleton-block skeleton-title" />
        <div className="skeleton-topbar-actions">
          <span className="skeleton-block skeleton-action" />
          <span className="skeleton-block skeleton-action" />
          <span className="skeleton-block skeleton-action" />
        </div>
      </header>

      <main className="app-scroll hide-scrollbar">
        <DashboardSkeletonContent />
      </main>

      <div className="skeleton-bottom-nav" aria-hidden="true">
        {[0, 1, 2, 3].map((item) => (
          <span className="skeleton-nav-item" key={item}>
            <span className="skeleton-block skeleton-nav-icon" />
            <span className="skeleton-block skeleton-nav-label" />
          </span>
        ))}
      </div>
    </div>
  </div>
);

const BottomNav = ({
  activeTab,
  setActiveTab,
}: {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}) => (
  <nav
    className="glass-bottom-nav ios-glass-clear"
    aria-label="Main navigation"
  >
    <button
      className={`glass-nav-item ${activeTab === "home" ? "active" : ""}`}
      aria-current={activeTab === "home" ? "page" : undefined}
      onClick={() => setActiveTab("home")}
    >
      <Home size={20} />
      <span>Home</span>
    </button>

    <button
      className={`glass-nav-item ${activeTab === "accounts" ? "active" : ""}`}
      aria-current={activeTab === "accounts" ? "page" : undefined}
      onClick={() => setActiveTab("accounts")}
    >
      <CreditCard size={20} />
      <span>Accounts</span>
    </button>

    <div className="glass-nav-spacer" />

    <button
      className={`glass-nav-item ${activeTab === "records" ? "active" : ""}`}
      aria-current={activeTab === "records" ? "page" : undefined}
      onClick={() => setActiveTab("records")}
    >
      <History size={20} />
      <span>History</span>
    </button>

    <button
      className={`glass-nav-item ${activeTab === "budgets" ? "active" : ""}`}
      aria-current={activeTab === "budgets" ? "page" : undefined}
      onClick={() => setActiveTab("budgets")}
    >
      <PiggyBank size={20} />
      <span>Plans</span>
    </button>
  </nav>
);

const Sheet = ({
  children,
  onClose,
  isBusy = false,
}: {
  children: React.ReactNode;
  onClose: () => void;
  isBusy?: boolean;
}) => {
  const requestClose = useCallback(() => {
    if (!isBusy) onClose();
  }, [isBusy, onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [requestClose]);

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/45 backdrop-blur-md flex items-end justify-center transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-busy={isBusy || undefined}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div className="finance-sheet" onMouseDown={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
};

const AddTransactionModal = ({
  open,
  accounts,
  onClose,
  onAdd,
}: {
  open: boolean;
  accounts: AccountData[];
  onClose: () => void;
  onAdd: (data: {
    amount: number;
    type: string;
    desc: string;
    account: string;
    date: string;
    category: string;
  }) => Promise<void>;
}) => {
  const { showToast } = useToast();
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [account, setAccount] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setType("expense");
    setAmount("");
    setDesc("");
    setAccount("");
    setError("");
  };

  const close = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const value = parseInputValue(amount);
    if (!value || value <= 0) {
      const message = "Enter a valid amount.";
      setError(message);
      showToast({ type: "error", message });
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      await onAdd({
        amount: value,
        type,
        desc,
        account: account || accounts[0]?.name || "",
        date: new Date().toISOString().slice(0, 10),
        category: type === "expense" ? "General" : "Income",
      });
      showToast({
        type: "success",
        message: type === "expense" ? "Expense recorded" : "Income saved",
      });
      resetForm();
      onClose();
    } catch (err) {
      const message = errorMessage(err);
      setError(message);
      showToast({ type: "error", message: `Failed to save transaction: ${message}` });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet onClose={close} isBusy={isSubmitting}>
      <div className="sheet-header">
        <div>
          <span className="sheet-eyebrow">TRANSACTION</span>
          <h2>New Transaction</h2>
        </div>
        <button
          type="button"
          className="sheet-close"
          onClick={close}
          disabled={isSubmitting}
          aria-label="Close transaction form"
        >
          <X size={18} />
        </button>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div
          className="form-segment"
          role="group"
          aria-label="Transaction type"
        >
          <button
            type="button"
            aria-pressed={type === "expense"}
            className={type === "expense" ? "active expense" : ""}
            onClick={() => setType("expense")}
            disabled={isSubmitting}
          >
            Expense
          </button>
          <button
            type="button"
            aria-pressed={type === "income"}
            className={type === "income" ? "active income" : ""}
            onClick={() => setType("income")}
            disabled={isSubmitting}
          >
            Income
          </button>
        </div>

        <div>
          <label className="finance-label" htmlFor="transaction-amount">
            Amount (MMK)
          </label>
          <input
            id="transaction-amount"
            className="finance-input amount-input"
            value={amount}
            inputMode="numeric"
            onChange={(e) => setAmount(formatInputValue(e.target.value))}
            placeholder="0"
            required
            disabled={isSubmitting}
          />
        </div>

        <div>
          <label className="finance-label" htmlFor="transaction-description">
            Description
          </label>
          <input
            id="transaction-description"
            className="finance-input"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="e.g. Lunch"
            required
            disabled={isSubmitting}
          />
        </div>

        <div>
          <label className="finance-label" htmlFor="transaction-account">
            Account
          </label>
          <select
            id="transaction-account"
            className="finance-input"
            value={account || accounts[0]?.name || ""}
            onChange={(e) => setAccount(e.target.value)}
            disabled={isSubmitting}
          >
            {accounts.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name} ({formatMMK(item.balance)} MMK)
              </option>
            ))}
          </select>
        </div>

        {error && <div className="form-error">{error}</div>}

        <LoadingButton
          className={`primary-action ${type}`}
          type="submit"
          loading={isSubmitting}
          loadingLabel={type === "expense" ? "Saving expense..." : "Saving income..."}
        >
          Add {type === "expense" ? "Expense" : "Income"}
        </LoadingButton>
      </form>
    </Sheet>
  );
};

const TransferModal = ({
  open,
  accounts,
  onClose,
  onTransfer,
}: {
  open: boolean;
  accounts: AccountData[];
  onClose: () => void;
  onTransfer: (data: {
    fromAccountId: number;
    toAccountId: number;
    amount: number;
    desc: string;
  }) => Promise<void>;
}) => {
  const { showToast } = useToast();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setFrom("");
    setTo("");
    setAmount("");
    setDesc("");
    setError("");
  };

  const close = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  if (!open) return null;

  const fromId = from || accounts[0]?.id.toString() || "";
  const toId = to || (accounts[1]?.id ?? accounts[0]?.id)?.toString() || "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const value = parseInputValue(amount);

    if (fromId === toId) {
      const message = "Choose two different accounts.";
      setError(message);
      showToast({ type: "error", message });
      return;
    }
    if (!value || value <= 0) {
      const message = "Enter a valid amount.";
      setError(message);
      showToast({ type: "error", message });
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      await onTransfer({
        fromAccountId: Number(fromId),
        toAccountId: Number(toId),
        amount: value,
        desc,
      });
      showToast({ type: "success", message: "Transfer completed" });
      resetForm();
      onClose();
    } catch (err) {
      const message = errorMessage(err);
      setError(message);
      showToast({ type: "error", message: `Transfer failed: ${message}` });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet onClose={close} isBusy={isSubmitting}>
      <div className="sheet-header">
        <div>
          <span className="sheet-eyebrow">MONEY MOVEMENT</span>
          <h2>Transfer Funds</h2>
        </div>
        <button
          className="sheet-close"
          onClick={close}
          disabled={isSubmitting}
          aria-label="Close dialog"
        >
          <X size={18} />
        </button>
      </div>

      <>
        {error && <div className="form-error">{error}</div>}

        <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="finance-label">From</label>
              <select
                className="finance-input"
                value={fromId}
                onChange={(e) => setFrom(e.target.value)}
                disabled={isSubmitting}
              >
                {accounts.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({formatMMK(item.balance)} MMK)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="finance-label">To</label>
              <select
                className="finance-input"
                value={toId}
                onChange={(e) => setTo(e.target.value)}
                disabled={isSubmitting}
              >
                {accounts.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="finance-label">Amount (MMK)</label>
              <input
                className="finance-input amount-input"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(formatInputValue(e.target.value))}
                placeholder="0"
                required
                disabled={isSubmitting}
              />
            </div>

            <div>
              <label className="finance-label">Note</label>
              <input
                className="finance-input"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Optional"
                disabled={isSubmitting}
              />
            </div>

            <LoadingButton
              className="primary-action transfer"
              type="submit"
              loading={isSubmitting}
              loadingLabel="Transferring..."
            >
              Confirm Transfer
            </LoadingButton>
        </form>
      </>
    </Sheet>
  );
};

const PinScreen = ({
  onUnlocked,
  darkMode,
}: {
  onUnlocked: () => Promise<void>;
  darkMode: boolean;
}) => {
  const { showToast } = useToast();
  const [pin, setPin] = useState("");
  const [remember, setRemember] = useState<24 | 72>(72);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      const response = await api.post<PinResponse>("auth/pin.php", {
        pin,
        remember_hours: remember,
      });

      const expirationMs =
        Date.now() +
        (remember === 24 ? 24 * 60 * 60 * 1000 : 72 * 60 * 60 * 1000);
      setAuthToken(response.data.token, expirationMs);
      await onUnlocked();
    } catch (err) {
      const message = errorMessage(err);
      setError(message);
      showToast({ type: "error", message: `Could not unlock: ${message}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`app-outer${darkMode ? " dark" : ""}`}>
      <div className={`app-shell pin-shell${darkMode ? " dark" : ""}`}>
        <div className="pin-content">
          <span className="pin-eyebrow">PERSONAL FINANCE</span>
          <h1>Enter PIN</h1>
          <p>Unlock your finance dashboard on this device.</p>

          <form onSubmit={submit} className="space-y-5 mt-8">
            <div>
              <label className="finance-label">4-digit PIN</label>
              <input
                className="pin-input"
                type="password"
                inputMode="numeric"
                maxLength={4}
                pattern="\d{4}"
                value={pin}
                onChange={(e) =>
                  setPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                }
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="finance-label">Remember on this device</label>
              <div className="form-segment">
                {[24, 72].map((hours) => (
                  <button
                    type="button"
                    key={hours}
                    className={remember === hours ? "active" : ""}
                    onClick={() => setRemember(hours as 24 | 72)}
                    disabled={loading}
                  >
                    {hours === 24 ? "1 Day (24 hours)" : "3 Days (72 hours)"}
                  </button>
                ))}
              </div>
            </div>

            {error && <div className="form-error">{error}</div>}

            <LoadingButton
              className="primary-action"
              type="submit"
              loading={loading}
              loadingLabel="Unlocking..."
            >
              Unlock
            </LoadingButton>
          </form>
        </div>
      </div>
    </div>
  );
};

const SkeletonBlock = ({ className = "" }: { className?: string }) => (
  <span aria-hidden="true" className={`skeleton-block ${className}`} />
);

const SkeletonTransactions = ({ count = 5 }: { count?: number }) => (
  <div className="transaction-card skeleton-transaction-list">
    {Array.from({ length: count }, (_, index) => (
      <div
        className={`transaction-row skeleton-transaction-row${index ? " transaction-divider" : ""}`}
        key={index}
      >
        <SkeletonBlock className="skeleton-transaction-icon" />
        <div className="skeleton-transaction-copy">
          <SkeletonBlock className="skeleton-line skeleton-line-medium" />
          <SkeletonBlock className="skeleton-line skeleton-line-short" />
        </div>
        <SkeletonBlock className="skeleton-line skeleton-amount" />
      </div>
    ))}
  </div>
);

const ScreenSkeleton = ({
  activeTab,
  recordsTab,
  planTab,
  hasSelectedArchive,
  hasSelectedMonthlySummary,
  hasActivePeriod,
}: {
  activeTab: string;
  recordsTab: "history" | "archive";
  planTab: "loans" | "savings";
  hasSelectedArchive: boolean;
  hasSelectedMonthlySummary: boolean;
  hasActivePeriod: boolean;
}) => {
  const accountRows = (count: number) =>
    Array.from({ length: count }, (_, index) => (
      <div className="account-list-card glass-surface skeleton-account-row" key={index}>
        <SkeletonBlock className="skeleton-account-icon" />
        <div className="skeleton-account-copy">
          <SkeletonBlock className="skeleton-line skeleton-line-medium" />
          <SkeletonBlock className="skeleton-line skeleton-line-short" />
        </div>
        <SkeletonBlock className="skeleton-line skeleton-account-balance" />
      </div>
    ));

  let screen: React.ReactNode;

  if (activeTab === "accounts") {
    screen = (
      <div className="page-content">
        <div className="subheader-row skeleton-subheader-row">
          <SkeletonBlock className="skeleton-line skeleton-line-medium" />
          <div className="skeleton-actions">
            <SkeletonBlock className="skeleton-pill" />
            <SkeletonBlock className="skeleton-pill skeleton-pill-small" />
          </div>
        </div>
        <div className="stack-list skeleton-account-list">{accountRows(5)}</div>
      </div>
    );
  } else if (activeTab === "records" && recordsTab === "history") {
    screen = (
      <div className="records-page">
        <div className="plans-segmented records-segmented skeleton-segmented">
          <SkeletonBlock className="skeleton-segment" />
          <SkeletonBlock className="skeleton-segment" />
        </div>
        <div className="page-content">
          <div className="subheader-block skeleton-copy-heading">
            <SkeletonBlock className="skeleton-line skeleton-heading" />
            <SkeletonBlock className="skeleton-line skeleton-line-long" />
          </div>
          <div className="skeleton-filter-row">
            {Array.from({ length: 4 }, (_, index) => (
              <SkeletonBlock className="skeleton-filter" key={index} />
            ))}
          </div>
          <SkeletonTransactions count={6} />
        </div>
      </div>
    );
  } else if (activeTab === "records") {
    screen = (
      <div className="records-page">
        <div className="plans-segmented records-segmented skeleton-segmented">
          <SkeletonBlock className="skeleton-segment" />
          <SkeletonBlock className="skeleton-segment" />
        </div>
        <div className="page-content">
          {hasSelectedArchive ? hasSelectedMonthlySummary ? (
            <>
              <SkeletonBlock className="skeleton-pill skeleton-back-button" />
              <section className="legacy-summary-report">
                <div className="archive-detail legacy-summary-detail skeleton-archive-detail">
                  <SkeletonBlock className="skeleton-line skeleton-line-short" />
                  <SkeletonBlock className="skeleton-line skeleton-heading" />
                  <SkeletonBlock className="skeleton-line skeleton-line-long" />
                  <div className="skeleton-archive-totals">
                    {Array.from({ length: 3 }, (_, index) => (
                      <div className="skeleton-archive-total" key={index}>
                        <SkeletonBlock className="skeleton-line skeleton-line-short" />
                        <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                      </div>
                    ))}
                  </div>
                </div>
                {["Category breakdown", "Account balances at archive"].map((heading) => (
                  <section className="legacy-breakdown" key={heading}>
                    <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                    {Array.from({ length: 3 }, (_, index) => (
                      <div className="skeleton-breakdown-row" key={index}>
                        <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                        <SkeletonBlock className="skeleton-line skeleton-line-short" />
                        <SkeletonBlock className="skeleton-line skeleton-breakdown-amount" />
                      </div>
                    ))}
                  </section>
                ))}
              </section>
            </>
          ) : (
            <>
              <SkeletonBlock className="skeleton-pill skeleton-back-button" />
              <section className="archive-detail glass-surface skeleton-archive-detail">
                <SkeletonBlock className="skeleton-line skeleton-line-short" />
                <SkeletonBlock className="skeleton-line skeleton-heading" />
                <SkeletonBlock className="skeleton-line skeleton-line-long" />
                <div className="skeleton-archive-totals">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div className="skeleton-archive-total" key={index}>
                      <SkeletonBlock className="skeleton-line skeleton-line-short" />
                      <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                    </div>
                  ))}
                </div>
              </section>
              <SkeletonTransactions count={5} />
            </>
          ) : (
            <>
              {hasActivePeriod ? (
                <section className="archive-close-card ios-glass-prominent skeleton-active-period">
                  <SkeletonBlock className="skeleton-archive-icon" />
                  <div className="skeleton-archive-copy">
                    <SkeletonBlock className="skeleton-line skeleton-line-short" />
                    <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                    <SkeletonBlock className="skeleton-line skeleton-line-long" />
                  </div>
                  <SkeletonBlock className="skeleton-pill skeleton-pill-close" />
                </section>
              ) : (
                <section className="period-empty archive-start-card skeleton-start-period">
                  <div className="skeleton-archive-copy">
                    <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                    <SkeletonBlock className="skeleton-line skeleton-line-long" />
                  </div>
                  <SkeletonBlock className="skeleton-pill" />
                </section>
              )}
              <div className="subheader-block archive-heading skeleton-copy-heading">
                <SkeletonBlock className="skeleton-line skeleton-heading" />
                <SkeletonBlock className="skeleton-line skeleton-line-long" />
              </div>
              <div className="skeleton-archive-list">
                {Array.from({ length: 3 }, (_, index) => (
                  <div className="archive-card skeleton-archive-card" key={index}>
                    <SkeletonBlock className="skeleton-line skeleton-line-short" />
                    <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                    <SkeletonBlock className="skeleton-line skeleton-line-long" />
                    <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                  </div>
                ))}
              </div>
              <div className="subheader-block archive-heading skeleton-copy-heading">
                <SkeletonBlock className="skeleton-line skeleton-heading" />
                <SkeletonBlock className="skeleton-line skeleton-line-long" />
              </div>
              <div className="skeleton-archive-list">
                {Array.from({ length: 2 }, (_, index) => (
                  <div className="archive-card skeleton-archive-card" key={index}>
                    <SkeletonBlock className="skeleton-line skeleton-line-short" />
                    <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                    <SkeletonBlock className="skeleton-line skeleton-line-long" />
                    <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  } else if (activeTab === "budgets") {
    screen = (
      <div className="page-content">
        <div className="subheader-row skeleton-subheader-row">
          <SkeletonBlock className="skeleton-line skeleton-line-medium" />
          <SkeletonBlock className="skeleton-pill" />
        </div>
        <div className="plans-segmented glass-surface skeleton-plans-segmented">
          <SkeletonBlock className="skeleton-segment" />
          <SkeletonBlock className="skeleton-segment" />
        </div>
        <div
          className={`stack-list skeleton-plan-list ${planTab === "savings" ? "skeleton-savings-list" : "skeleton-loans-list"}`}
        >
          {Array.from({ length: 4 }, (_, index) => (
            <div
              className={`plan-card glass-surface skeleton-plan-card ${planTab === "savings" ? "skeleton-savings-card" : "skeleton-loan-card"}`}
              key={index}
            >
              <div className="skeleton-plan-heading">
                {planTab === "savings" && (
                  <SkeletonBlock className="skeleton-saving-icon" />
                )}
                <div className="skeleton-plan-copy">
                  <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                  <SkeletonBlock className="skeleton-line skeleton-line-short" />
                </div>
                <SkeletonBlock className="skeleton-edit-icon" />
              </div>
              <div className="skeleton-plan-values">
                <SkeletonBlock className="skeleton-line skeleton-line-short" />
                <SkeletonBlock className="skeleton-line skeleton-line-medium" />
              </div>
              <SkeletonBlock className="skeleton-progress" />
            </div>
          ))}
        </div>
      </div>
    );
  } else {
    screen = (
      <div className="space-y-7 skeleton-home">
        <section className="balance-card skeleton-balance-card">
          <SkeletonBlock className="skeleton-line skeleton-line-medium" />
          <SkeletonBlock className="skeleton-line skeleton-balance-value" />
          <div className="skeleton-balance-stats">
            <SkeletonBlock className="skeleton-line skeleton-line-medium" />
            <SkeletonBlock className="skeleton-line skeleton-line-medium" />
          </div>
        </section>
        <section>
          <div className="section-heading skeleton-section-heading">
            <SkeletonBlock className="skeleton-line skeleton-line-medium" />
            <SkeletonBlock className="skeleton-line skeleton-line-short" />
          </div>
          <div className="accounts-scroller skeleton-account-scroller">
            {Array.from({ length: 3 }, (_, index) => (
              <div className="account-card glass-surface skeleton-home-account" key={index}>
                <SkeletonBlock className="skeleton-account-icon" />
                <SkeletonBlock className="skeleton-line skeleton-line-medium" />
                <SkeletonBlock className="skeleton-line skeleton-line-short" />
              </div>
            ))}
          </div>
        </section>
        <section className="px-4">
          <div className="section-heading compact skeleton-section-heading">
            <SkeletonBlock className="skeleton-line skeleton-line-medium" />
            <SkeletonBlock className="skeleton-line skeleton-line-short" />
          </div>
          <SkeletonTransactions count={4} />
        </section>
      </div>
    );
  }

  return (
    <div className="screen-skeleton" role="status" aria-label="Loading screen">
      <span className="sr-only">Loading screen</span>
      {screen}
    </div>
  );
};

export default function App() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState("home");
  const [recordsTab, setRecordsTab] = useState<"history" | "archive">(
    "history",
  );
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem("finance_theme") === "dark";
    } catch {
      return false;
    }
  });
  const [accounts, setAccounts] = useState<AccountData[]>([]);
  const [transactions, setTransactions] = useState<TransactionData[]>([]);
  const [loans, setLoans] = useState<LoanData[]>([]);
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [savings, setSavings] = useState<SavingsData[]>([]);
  const [activePeriod, setActivePeriod] = useState<FinancialPeriod | null>(
    null,
  );
  const [archivedPeriods, setArchivedPeriods] = useState<FinancialPeriod[]>([]);
  const [monthlySummaries, setMonthlySummaries] = useState<MonthlySummary[]>(
    [],
  );
  const [periodModal, setPeriodModal] = useState(false);
  const [periodBusy, setPeriodBusy] = useState(false);
  const [periodError, setPeriodError] = useState("");
  const [selectedPeriod, setSelectedPeriod] = useState<FinancialPeriod | null>(
    null,
  );
  const [selectedMonthlySummary, setSelectedMonthlySummary] =
    useState<MonthlySummary | null>(null);
  const [historyFilter, setHistoryFilter] = useState("all");
  const [historySearch, setHistorySearch] = useState("");
  const [archiveDetailSearch, setArchiveDetailSearch] = useState("");
  const [accountSearch, setAccountSearch] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  const [unlocked, setUnlocked] = useState(() => Boolean(getAuthToken()));
  const [initializing, setInitializing] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [syncStatus, setSyncStatus] = useState("Connecting...");
  const [isError, setIsError] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [accountModal, setAccountModal] = useState(false);
  const [loanModal, setLoanModal] = useState(false);
  const [savingsModal, setSavingsModal] = useState(false);

  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState("bank");
  const [accountBalance, setAccountBalance] = useState("");
  const [isAccountSubmitting, setIsAccountSubmitting] = useState(false);

  const [loanEditingId, setLoanEditingId] = useState<number | null>(null);
  const [loanName, setLoanName] = useState("");
  const [loanType, setLoanType] = useState("borrowed");
  const [loanTotal, setLoanTotal] = useState("");
  const [loanRemaining, setLoanRemaining] = useState("");
  const [isLoanSubmitting, setIsLoanSubmitting] = useState(false);

  const [planTab, setPlanTab] = useState<"loans" | "savings">("loans");

  const [savingEditingId, setSavingEditingId] = useState<number | null>(null);
  const [savingName, setSavingName] = useState("");
  const [savingTarget, setSavingTarget] = useState("");
  const [savingSaved, setSavingSaved] = useState("");
  const [savingDate, setSavingDate] = useState("");
  const [isSavingSubmitting, setIsSavingSubmitting] = useState(false);

  const loadFinanceData = useCallback(async () => {
    setSyncStatus("Syncing...");
    const t = Date.now();

    const [
      accountsResponse,
      transactionsResponse,
      loansResponse,
      categoriesResponse,
      savingsResponse,
      periodsResponse,
    ] = await Promise.all([
      api.get<{ accounts: AccountData[] }>(`accounts/index.php?_t=${t}`),
      api.get<{ transactions: TransactionData[] }>(
        `transactions/index.php?_t=${t}`,
      ),
      api.get<{ loans: LoanData[] }>(`loans/index.php?_t=${t}`),
      api.get<{ categories: CategoryData[] }>(`categories/index.php?_t=${t}`),
      api.get<{ savings: SavingsData[] }>(`savings/index.php?_t=${t}`),
      api.get<{
        active: FinancialPeriod | null;
        archived: FinancialPeriod[];
        monthly_summaries?: MonthlySummary[];
      }>(`periods/index.php?_t=${t}`),
    ]);

    setAccounts(accountsResponse.data.accounts);
    setTransactions(transactionsResponse.data.transactions);
    setLoans(loansResponse.data.loans);
    setCategories(categoriesResponse.data.categories);
    setSavings(savingsResponse.data.savings);
    setActivePeriod(periodsResponse.data.active);
    setArchivedPeriods(periodsResponse.data.archived);
    setMonthlySummaries(periodsResponse.data.monthly_summaries ?? []);
    setSyncStatus("API Synced");
    setIsError(false);
  }, []);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("finance_theme", darkMode ? "dark" : "light");
    } catch {
      // Theme persistence is optional; keep the app usable if storage is blocked.
    }
    document.querySelector(".ios-surface")?.classList.toggle("dark", darkMode);
    document.querySelector(".app-outer")?.classList.toggle("dark", darkMode);
    document.documentElement.classList.toggle("dark", darkMode);
    document.documentElement.style.colorScheme = darkMode ? "dark" : "light";
  }, [darkMode]);

  useEffect(() => {
    const install = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    window.addEventListener("beforeinstallprompt", install);
    return () => window.removeEventListener("beforeinstallprompt", install);
  }, []);

  const closeMonth = async () => {
    if (!activePeriod || periodBusy) return;
    if (
      !window.confirm(
        "Close and archive this month? The app will save its totals and transaction history, remove those entries from the dashboard summary, and leave account balances unchanged.",
      )
    )
      return;
    setPeriodBusy(true);
    setPeriodError("");
    try {
      await api.post("periods/close.php", {});
      await loadFinanceData();
      setPeriodModal(false);
      setRecordsTab("archive");
      setActiveTab("records");
      showToast({ type: "success", message: "Month archived" });
    } catch (error) {
      const message = errorMessage(error);
      setPeriodError(message);
      showToast({ type: "error", message: `Could not close month: ${message}` });
    } finally {
      setPeriodBusy(false);
    }
  };

  const startPeriod = async () => {
    if (periodBusy) return;
    setPeriodBusy(true);
    setPeriodError("");
    try {
      await api.post("periods/create.php", {});
      await loadFinanceData();
      setPeriodModal(false);
      showToast({ type: "success", message: "New month started" });
    } catch (error) {
      const message = errorMessage(error);
      setPeriodError(message);
      showToast({ type: "error", message: `Could not start month: ${message}` });
    } finally {
      setPeriodBusy(false);
    }
  };

  useEffect(() => {
    const boot = async () => {
      let token: string | null = null;
      try {
        token = getAuthToken();
      } catch {
        clearAuthToken();
      }

      if (!token) {
        setSyncStatus("PIN required");
        setInitializing(false);
        return;
      }

      try {
        await loadFinanceData();
        setUnlocked(true);
      } catch {
        clearAuthToken();
        setUnlocked(false);
        setSyncStatus("PIN required");
      } finally {
        setInitializing(false);
      }
    };

    boot();
  }, [loadFinanceData]);

  useEffect(() => {
    const onExpired = () => {
      setUnlocked(false);
      setAccounts([]);
      setTransactions([]);
      setLoans([]);
      setCategories([]);
      setSavings([]);
      setSyncStatus("Session expired");
      setIsError(true);
    };

    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && unlocked) {
        loadFinanceData().catch(() => {
          setSyncStatus("API Error");
          setIsError(true);
        });
      }
    };

    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [unlocked, loadFinanceData]);

  const deleteTransaction = async (id: number) => {
    try {
      const response = await api.delete<{ accounts: AccountData[] }>(
        `transactions/delete.php?id=${id}`,
      );
      setTransactions((items) => items.filter((item) => item.id !== id));
      setAccounts(response.data.accounts);
      showToast({ type: "success", message: "Transaction deleted" });
    } catch (error) {
      setIsError(true);
      setSyncStatus("API Error");
      showToast({
        type: "error",
        message: `Could not delete transaction: ${errorMessage(error)}`,
      });
    }
  };

  const deleteAccount = async (id: number) => {
    try {
      await api.delete(`accounts/delete.php?id=${id}`);
      setAccounts((items) => items.filter((item) => item.id !== id));
      showToast({ type: "success", message: "Account deleted" });
    } catch (error) {
      setIsError(true);
      setSyncStatus("API Error");
      showToast({
        type: "error",
        message: `Could not delete account: ${errorMessage(error)}`,
      });
    }
  };

  const deleteLoan = async (id: number) => {
    try {
      await api.delete(`loans/delete.php?id=${id}`);
      setLoans((items) => items.filter((item) => item.id !== id));
      showToast({ type: "success", message: "Loan deleted" });
    } catch (error) {
      setIsError(true);
      setSyncStatus("API Error");
      showToast({
        type: "error",
        message: `Could not delete loan: ${errorMessage(error)}`,
      });
    }
  };

  const deleteSaving = async (id: number) => {
    try {
      await api.delete(`savings/delete.php?id=${id}`);
      setSavings((items) => items.filter((item) => item.id !== id));
      showToast({ type: "success", message: "Savings goal deleted" });
    } catch (error) {
      setIsError(true);
      setSyncStatus("API Error");
      showToast({
        type: "error",
        message: `Could not delete savings goal: ${errorMessage(error)}`,
      });
    }
  };

  const addTransaction = async (data: {
    amount: number;
    type: string;
    desc: string;
    account: string;
    date: string;
    category: string;
  }) => {
    const account = accounts.find((item) => item.name === data.account);
    if (!account) throw new Error("Account not found.");

    const category = categories.find(
      (item) =>
        item.type === data.type &&
        item.name.toLowerCase() === data.category.toLowerCase(),
    );

    const response = await api.post<{
      transaction: TransactionData;
      accounts: AccountData[];
    }>("transactions/create.php", {
      account_id: account.id,
      category_id: category?.id ?? null,
      amount: data.amount,
      type: data.type,
      desc: data.desc,
      date: data.date,
    });

    setTransactions((items) => [response.data.transaction, ...items]);
    setAccounts(response.data.accounts);
  };

  const transfer = async (data: {
    fromAccountId: number;
    toAccountId: number;
    amount: number;
    desc: string;
  }) => {
    await api.post("transactions/transfer.php", {
      from_account_id: data.fromAccountId,
      to_account_id: data.toAccountId,
      amount: data.amount,
    });
    await loadFinanceData();
  };

  const createAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAccountSubmitting) return;
    const balance = parseInputValue(accountBalance);
    if (!accountName.trim() || balance < 0) {
      showToast({ type: "error", message: "Enter a valid account name and balance." });
      return;
    }

    setIsAccountSubmitting(true);
    try {
      const response = await api.post<{ account: AccountData }>(
        "accounts/create.php",
        {
          name: accountName.trim(),
          balance,
          type: accountType,
        },
      );

      setAccounts((items) => [...items, response.data.account]);
      setAccountModal(false);
      setAccountName("");
      setAccountType("bank");
      setAccountBalance("");
      showToast({ type: "success", message: "Account created" });
    } catch (error) {
      showToast({
        type: "error",
        message: `Could not create account: ${errorMessage(error)}`,
      });
    } finally {
      setIsAccountSubmitting(false);
    }
  };

  const resetLoan = () => {
    setLoanEditingId(null);
    setLoanName("");
    setLoanType("borrowed");
    setLoanTotal("");
    setLoanRemaining("");
  };

  const editLoan = (loan: LoanData) => {
    setLoanEditingId(loan.id);
    setLoanName(loan.name);
    setLoanType(loan.type);
    setLoanTotal(formatInputValue(String(loan.total)));
    setLoanRemaining(formatInputValue(String(loan.remaining)));
    setLoanModal(true);
  };

  const saveLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoanSubmitting) return;
    const total = parseInputValue(loanTotal);
    const remaining =
      loanRemaining.trim() === "" ? total : parseInputValue(loanRemaining);

    if (!loanName.trim() || total <= 0 || remaining < 0 || remaining > total) {
      showToast({ type: "error", message: "Enter valid loan details." });
      return;
    }

    const payload = {
      name: loanName.trim(),
      total,
      remaining,
      type: loanType,
    };

    const isEditing = loanEditingId !== null;
    setIsLoanSubmitting(true);
    try {
      const response =
        loanEditingId === null
          ? await api.post<{ loan: LoanData }>("loans/create.php", payload)
          : await api.put<{ loan: LoanData }>(
              `loans/update.php?id=${loanEditingId}`,
              payload,
            );

      if (loanEditingId === null) {
        setLoans((items) => [...items, response.data.loan]);
      } else {
        setLoans((items) =>
          items.map((item) =>
            item.id === loanEditingId ? response.data.loan : item,
          ),
        );
      }

      setLoanModal(false);
      resetLoan();
      showToast({
        type: "success",
        message: isEditing ? "Loan updated" : "Loan created",
      });
    } catch (error) {
      showToast({
        type: "error",
        message: `Could not save loan: ${errorMessage(error)}`,
      });
    } finally {
      setIsLoanSubmitting(false);
    }
  };

  const resetSaving = () => {
    setSavingEditingId(null);
    setSavingName("");
    setSavingTarget("");
    setSavingSaved("");
    setSavingDate("");
  };

  const editSaving = (saving: SavingsData) => {
    setSavingEditingId(saving.id);
    setSavingName(saving.name);
    setSavingTarget(formatInputValue(String(saving.target)));
    setSavingSaved(formatInputValue(String(saving.saved)));
    setSavingDate(saving.target_date ?? "");
    setSavingsModal(true);
  };

  const saveSaving = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingSubmitting) return;
    const target = parseInputValue(savingTarget);
    const saved = parseInputValue(savingSaved);

    if (!savingName.trim() || target <= 0 || saved < 0 || saved > target) {
      showToast({ type: "error", message: "Enter valid savings goal details." });
      return;
    }

    const payload = {
      name: savingName.trim(),
      target,
      saved,
      target_date: savingDate || null,
    };

    const isEditing = savingEditingId !== null;
    setIsSavingSubmitting(true);
    try {
      const response =
        savingEditingId === null
          ? await api.post<{ saving: SavingsData }>("savings/create.php", payload)
          : await api.put<{ saving: SavingsData }>(
              `savings/update.php?id=${savingEditingId}`,
              payload,
            );

      if (savingEditingId === null) {
        setSavings((items) => [...items, response.data.saving]);
      } else {
        setSavings((items) =>
          items.map((item) =>
            item.id === savingEditingId ? response.data.saving : item,
          ),
        );
      }

      setSavingsModal(false);
      resetSaving();
      showToast({
        type: "success",
        message: isEditing ? "Savings goal updated" : "Savings goal created",
      });
    } catch (error) {
      showToast({
        type: "error",
        message: `Could not save savings goal: ${errorMessage(error)}`,
      });
    } finally {
      setIsSavingSubmitting(false);
    }
  };

  const totalBalance = accounts.reduce((sum, item) => sum + item.balance, 0);
  const periodTransactions = activePeriod
    ? transactions.filter((item) => item.period_id === activePeriod.id)
    : [];
  const income = periodTransactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0);
  const expense = periodTransactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);

  const title =
    activeTab === "home"
      ? "Overview"
      : activeTab === "accounts"
        ? "Accounts"
        : activeTab === "records"
          ? "History & Archive"
          : "Plans";

  const renderHome = () => (
    <div className="space-y-7">
      <section className="balance-card">
        <div className="balance-glow" />
        <span className="balance-label">LIFETIME ACCOUNT BALANCE</span>
        <div className="balance-value">
          {formatMMK(totalBalance)}
          <span>MMK</span>
        </div>

        <div className="balance-stats">
          <div>
            <span>
              <TrendingUp size={13} /> Income
            </span>
            <strong>+ {formatMMK(income)}</strong>
          </div>
          <div>
            <span>
              <TrendingDown size={13} /> Expenses
            </span>
            <strong>- {formatMMK(expense)}</strong>
          </div>
        </div>
      </section>

      <section>
        <div className="section-heading">
          <h2>My Accounts</h2>
          <button onClick={() => setActiveTab("accounts")}>See All</button>
        </div>

        <div className="accounts-scroller">
          {accounts.map((account) => {
            const Icon =
              account.type === "cash"
                ? Banknote
                : account.type === "ewallet"
                  ? Wallet
                  : Landmark;

            return (
              <div className="account-card glass-surface" key={account.id}>
                <div className={`account-icon ${account.type}`}>
                  <Icon size={20} />
                </div>
                <span>{account.name}</span>
                <strong>{formatMMK(account.balance)}</strong>
              </div>
            );
          })}
        </div>
      </section>

      <section className="px-4">
        <div className="section-heading compact">
          <h2>Recent Transactions</h2>
          <button
            onClick={() => {
              setRecordsTab("history");
              setActiveTab("records");
            }}
          >
            See All
          </button>
        </div>

        <div className="transaction-card">
          {periodTransactions.slice(0, 5).map((tx, index) => (
            <SwipeableItem
              key={tx.id}
              onDelete={() => deleteTransaction(tx.id)}
              className={index ? "transaction-divider" : ""}
            >
              <div className="transaction-row">
                <div
                  className={`transaction-icon ${
                    tx.type === "expense" ? "expense" : "income"
                  }`}
                >
                  {tx.type === "expense" ? (
                    <TrendingDown size={18} />
                  ) : (
                    <TrendingUp size={18} />
                  )}
                </div>

                <div className="transaction-info">
                  <strong>{tx.desc || "Transaction"}</strong>
                  <span>
                    {tx.account} · {formatDate(tx.date)}
                  </span>
                </div>

                <strong
                  className={`transaction-amount ${
                    tx.type === "expense" ? "expense" : "income"
                  }`}
                >
                  {tx.type === "expense" ? "-" : "+"}
                  {formatMMK(tx.amount)}
                </strong>
              </div>
            </SwipeableItem>
          ))}

          {!periodTransactions.length && (
            <div className="empty-state">
              {activePeriod
                ? "No transactions this month yet."
                : "No open month. Start one from Archive when ready."}
            </div>
          )}
        </div>
      </section>
    </div>
  );

  const renderAccounts = () => {
    const query = accountSearch.trim().toLowerCase();
    const filteredAccounts = accounts.filter((account) =>
      `${account.name} ${account.type} ${account.balance}`
        .toLowerCase()
        .includes(query),
    );

    return (
      <div className="page-content">
        <div className="subheader-row">
          <p>Manage bank balances & wallets</p>
          <div className="button-group">
            <button
              className="secondary-action"
              onClick={() => setTransferOpen(true)}
            >
              <ArrowRightLeft size={15} />
              Transfer
            </button>
            <button
              className="plans-add-button"
              onClick={() => setAccountModal(true)}
            >
              <PlusCircle size={15} />
              Add
            </button>
          </div>
        </div>

        <label className="account-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={accountSearch}
            onChange={(event) => setAccountSearch(event.target.value)}
            placeholder="Search accounts"
            aria-label="Search accounts"
          />
          {accountSearch && (
            <button
              type="button"
              onClick={() => setAccountSearch("")}
              aria-label="Clear account search"
            >
              <X size={15} />
            </button>
          )}
        </label>

        <div className="stack-list">
          {filteredAccounts.map((account) => {
            const Icon = getAccountTypeIcon(account.type);

            return (
              <SwipeableItem
                key={account.id}
                onDelete={() => deleteAccount(account.id)}
                className="rounded-3xl shadow-sm"
              >
                <div className="account-list-card glass-surface rounded-2xl">
                  <div className={`account-icon ${account.type}`}>
                    <Icon size={21} />
                  </div>
                  <div className="account-list-info">
                    <strong>{account.name}</strong>
                    <span>{account.type}</span>
                  </div>
                  <strong>{formatMMK(account.balance)} MMK</strong>
                </div>
              </SwipeableItem>
            );
          })}
          {accounts.length > 0 && !filteredAccounts.length && (
            <div className="empty-state">No accounts match your search.</div>
          )}
        </div>
      </div>
    );
  };

  const renderHistory = () => {
    const query = historySearch.trim().toLowerCase();
    const visibleHistoryTransactions = transactions.filter((tx) => {
      const matchesFilter =
        historyFilter === "all" ||
        (historyFilter === "unassigned"
          ? !tx.period_id
          : historyFilter === "active"
            ? tx.period_id === activePeriod?.id
            : tx.period_status === "archived");
      const matchesSearch = [
        tx.desc,
        tx.account,
        tx.category,
        tx.date,
        tx.period_name,
        tx.type,
        formatMMK(tx.amount),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
      return matchesFilter && matchesSearch;
    });

    return (
      <div className="page-content">
        <div className="subheader-block">
          <h2>History</h2>
          <p>All activity remains available here, including archived months.</p>
        </div>

        <div className="history-filters">
          {[
            ["all", "All"],
            ["active", "Active"],
            ["archived", "Archived"],
            ["unassigned", "Unassigned"],
          ].map(([value, label]) => (
            <button
              className={historyFilter === value ? "active" : ""}
              key={value}
              onClick={() => setHistoryFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="records-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={historySearch}
            onChange={(event) => setHistorySearch(event.target.value)}
            placeholder="Search transactions"
            aria-label="Search transaction history"
          />
          {historySearch && (
            <button
              type="button"
              onClick={() => setHistorySearch("")}
              aria-label="Clear history search"
            >
              <X size={15} />
            </button>
          )}
        </label>

        <div className="transaction-card">
          {visibleHistoryTransactions.map((tx, index) => (
            <SwipeableItem
              key={tx.id}
              onDelete={() => deleteTransaction(tx.id)}
              className={index ? "transaction-divider" : ""}
            >
              <div className="transaction-row">
                <div
                  className={`transaction-icon ${tx.type === "expense" ? "expense" : "income"}`}
                >
                  {tx.type === "expense" ? (
                    <TrendingDown size={18} />
                  ) : (
                    <TrendingUp size={18} />
                  )}
                </div>
                <div className="transaction-info">
                  <strong>{tx.desc || "Transaction"}</strong>
                  <span>
                    {tx.account} · {tx.category} · {formatDate(tx.date)} ·{" "}
                    {tx.period_name || "Unassigned"}
                  </span>
                </div>
                <strong
                  className={`transaction-amount ${tx.type === "expense" ? "expense" : "income"}`}
                >
                  {tx.type === "expense" ? "-" : "+"}
                  {formatMMK(tx.amount)}
                </strong>
              </div>
            </SwipeableItem>
          ))}
          {!visibleHistoryTransactions.length && (
            <div className="empty-state">
              {query
                ? "No transactions match your search."
                : "No transactions match this filter."}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderArchive = () => {
    const selectedPeriodTransactions = selectedPeriod
      ? transactions.filter((tx) => tx.period_id === selectedPeriod.id)
      : [];
    const archiveQuery = archiveDetailSearch.trim().toLowerCase();
    const visibleArchivedTransactions = selectedPeriodTransactions.filter(
      (tx) =>
        [
          tx.desc,
          tx.category,
          tx.account,
          tx.date,
          tx.type,
          formatMMK(tx.amount),
        ]
          .join(" ")
          .toLowerCase()
          .includes(archiveQuery),
    );
    const selectedMonthlyTransactions = selectedMonthlySummary
      ? transactions.filter((tx) => {
          const dateKey = tx.date?.slice(0, 7);
          return (
            dateKey ===
            `${selectedMonthlySummary.year}-${String(selectedMonthlySummary.month).padStart(2, "0")}`
          );
        })
      : [];
    const accountExpenses = groupExpensesByAccount(
      selectedPeriod ? selectedPeriodTransactions : selectedMonthlyTransactions,
      accounts,
    );
    const largestAccountExpense = accountExpenses[0]?.total || 0;

    return (
    <div className="page-content">
      {!selectedPeriod &&
        !selectedMonthlySummary &&
        (activePeriod ? (
          <section className="archive-close-card ios-glass-prominent">
            <div className="archive-close-icon">
              <History size={19} />
            </div>
            <div className="archive-close-copy">
              <span>MONTH IN PROGRESS</span>
              <h2>{activePeriod.name || "Current Month"}</h2>
              <p>{periodTransactions.length} transactions ready to archive</p>
            </div>
            <button onClick={() => setPeriodModal(true)}>Close Month</button>
          </section>
        ) : (
          <section className="period-empty archive-start-card">
            <div>
              <span>READY FOR A NEW MONTH?</span>
              <p>
                Start a fresh month whenever you are ready. The archived reports
                stay saved.
              </p>
            </div>
            <LoadingButton
              onClick={startPeriod}
              loading={periodBusy}
              loadingLabel="Starting..."
            >
              Start Month
            </LoadingButton>
          </section>
        ))}
      {periodError && (
        <div className="form-error archive-error">{periodError}</div>
      )}
      {selectedMonthlySummary ? (
        <section className="legacy-summary-report">
          <button
            className="secondary-action"
            onClick={() => setSelectedMonthlySummary(null)}
          >
            ← All archived reports
          </button>
          <div className="archive-detail legacy-summary-detail">
            <span>PREVIOUS MONTHLY ARCHIVE</span>
            <h2>
              {new Date(
                selectedMonthlySummary.year,
                selectedMonthlySummary.month - 1,
              ).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </h2>
            <p>
              Saved{" "}
              {new Date(selectedMonthlySummary.closed_at).toLocaleString()}
              {selectedMonthlySummary.notes
                ? ` · ${selectedMonthlySummary.notes}`
                : ""}
            </p>
            <div className="archive-totals">
              <div>
                Income
                <strong>
                  {formatMMK(selectedMonthlySummary.total_income)}
                </strong>
              </div>
              <div>
                Expenses
                <strong>
                  {formatMMK(selectedMonthlySummary.total_expense)}
                </strong>
              </div>
              <div>
                Net savings
                <strong>{formatMMK(selectedMonthlySummary.net_savings)}</strong>
              </div>
            </div>
          </div>
          {accountExpenses.length > 0 && (
            <section className="account-expense-report" aria-label="Expenses by account">
              <div className="account-expense-heading">
                <div>
                  <span>SPENDING BREAKDOWN</span>
                  <h3>Expenses by account</h3>
                </div>
                <strong>{accountExpenses.length} accounts</strong>
              </div>
              <div className="account-expense-grid">
                {accountExpenses.map((account) => (
                  <article className="account-expense-card" key={account.key}>
                    <div className="account-expense-card-top">
                      <span className={`account-expense-icon ${account.type}`}>
                        <AccountTypeIcon type={account.type} />
                      </span>
                      <span className="account-expense-transactions">
                        {account.count} {account.count === 1 ? "expense" : "expenses"}
                      </span>
                    </div>
                    <strong className="account-expense-name">{account.name}</strong>
                    <b>{formatMMK(account.total)}</b>
                    <div className="account-expense-track" aria-hidden="true">
                      <span style={{ width: `${Math.max(8, (account.total / largestAccountExpense) * 100)}%` }} />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
          {!!selectedMonthlySummary.category_breakdown?.length && (
            <section className="legacy-breakdown">
              <h3>Category breakdown</h3>
              {selectedMonthlySummary.category_breakdown.map((item, index) => (
                <div className="legacy-breakdown-row" key={index}>
                  <span>
                    {String(item.category_name ?? item.name ?? "Uncategorized")}
                  </span>
                  <small>{String(item.type ?? "")}</small>
                  <strong>
                    {formatMMK(Number(item.total_amount ?? item.total ?? 0))}
                  </strong>
                </div>
              ))}
            </section>
          )}
          {!!selectedMonthlySummary.account_snapshot?.length && (
            <section className="legacy-breakdown">
              <h3>Account balances at archive</h3>
              {selectedMonthlySummary.account_snapshot.map((item, index) => (
                <div className="legacy-breakdown-row" key={index}>
                  <span>{String(item.name ?? "Account")}</span>
                  <small>{String(item.type ?? "")}</small>
                  <strong>{formatMMK(Number(item.balance ?? 0))}</strong>
                </div>
              ))}
            </section>
          )}
        </section>
      ) : null}
      {!selectedMonthlySummary &&
        (selectedPeriod ? (
          <>
            <button
              className="secondary-action"
              onClick={() => {
                setSelectedPeriod(null);
                setSelectedMonthlySummary(null);
                setArchiveDetailSearch("");
              }}
            >
              ← All archived periods
            </button>
            <div className="archive-detail">
              <span>ARCHIVED REPORT</span>
              <h2>{selectedPeriod.name || "Financial Period"}</h2>
              <p>
                {selectedPeriod.start_date} – {selectedPeriod.end_date} · Closed{" "}
                {selectedPeriod.closed_at
                  ? new Date(selectedPeriod.closed_at).toLocaleString()
                  : ""}
              </p>
              <div className="archive-totals">
                <div>
                  Income
                  <strong>{formatMMK(selectedPeriod.total_income || 0)}</strong>
                </div>
                <div>
                  Expenses
                  <strong>
                    {formatMMK(selectedPeriod.total_expenses || 0)}
                  </strong>
                </div>
                <div>
                  Net
                  <strong>{formatMMK(selectedPeriod.net_income || 0)}</strong>
                </div>
                <div>
                  Transactions
                  <strong>{selectedPeriod.transaction_count || 0}</strong>
                </div>
              </div>
            </div>
            {accountExpenses.length > 0 && (
              <section className="account-expense-report" aria-label="Expenses by account">
                <div className="account-expense-heading">
                  <div>
                    <span>SPENDING BREAKDOWN</span>
                    <h3>Expenses by account</h3>
                  </div>
                  <strong>{accountExpenses.length} accounts</strong>
                </div>
                <div className="account-expense-grid">
                  {accountExpenses.map((account) => (
                    <article className="account-expense-card" key={account.key}>
                      <div className="account-expense-card-top">
                      <span className={`account-expense-icon ${account.type}`}>
                        <AccountTypeIcon type={account.type} />
                      </span>
                        <span className="account-expense-transactions">
                          {account.count} {account.count === 1 ? "expense" : "expenses"}
                        </span>
                      </div>
                      <strong className="account-expense-name">{account.name}</strong>
                      <b>{formatMMK(account.total)}</b>
                      <div className="account-expense-track" aria-hidden="true">
                        <span style={{ width: `${Math.max(8, (account.total / largestAccountExpense) * 100)}%` }} />
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
            <div className="transaction-card archived-transactions">
              <div className="archived-transactions-heading">
                <h3>All transactions</h3>
                <span>
                  {archiveQuery
                    ? `${visibleArchivedTransactions.length} of ${selectedPeriodTransactions.length}`
                    : `${selectedPeriodTransactions.length} records`}
                </span>
              </div>
              <label className="records-search archive-records-search">
                <Search size={17} aria-hidden="true" />
                <input
                  type="search"
                  value={archiveDetailSearch}
                  onChange={(event) => setArchiveDetailSearch(event.target.value)}
                  placeholder="Search this report"
                  aria-label="Search archived report transactions"
                />
                {archiveDetailSearch && (
                  <button
                    type="button"
                    onClick={() => setArchiveDetailSearch("")}
                    aria-label="Clear archived report search"
                  >
                    <X size={15} />
                  </button>
                )}
              </label>
              {visibleArchivedTransactions.map((tx) => (
                  <div className="transaction-row" key={tx.id}>
                    <div className={`transaction-icon ${tx.type}`}>
                      <span>{tx.type === "income" ? "+" : "−"}</span>
                    </div>
                    <div className="transaction-info">
                      <strong>{tx.desc || tx.category}</strong>
                      <span>
                        {tx.category} · {tx.account} · {formatDate(tx.date)}
                      </span>
                    </div>
                    <strong className={`transaction-amount ${tx.type}`}>
                      {tx.type === "income" ? "+" : "−"}
                      {formatMMK(tx.amount)}
                    </strong>
                  </div>
                ))}
              {!visibleArchivedTransactions.length && (
                <div className="empty-state">
                  {archiveQuery
                    ? "No transactions match your search."
                    : "No transactions were saved in this period."}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {!selectedPeriod && (
              <div className="subheader-block archive-heading">
                <h2>Archived Months</h2>
                <p>
                  Totals and transaction details from every month you closed.
                </p>
              </div>
            )}
            {archivedPeriods.map((period) => (
              <button
                className="archive-card"
                key={period.id}
                onClick={() => {
                  setSelectedMonthlySummary(null);
                  setSelectedPeriod(period);
                  setArchiveDetailSearch("");
                }}
              >
                <span>
                  {period.start_date} – {period.end_date}
                </span>
                <strong>{period.name || "Financial Period"}</strong>
                <div>
                  Income {formatMMK(period.total_income || 0)} · Expenses{" "}
                  {formatMMK(period.total_expenses || 0)}
                </div>
                <small>
                  Net {formatMMK(period.net_income || 0)} ·{" "}
                  {period.transaction_count || 0} transactions
                </small>
              </button>
            ))}
            {!!monthlySummaries.length && (
              <div className="subheader-block archive-heading legacy-archive-heading">
                <h2>Monthly Summaries</h2>
                <p>Saved directly from your monthly_summaries records.</p>
              </div>
            )}
            {monthlySummaries.map((summary) => (
              <button
                className="archive-card legacy-summary-card"
                key={`monthly-${summary.id}`}
                onClick={() => {
                  setSelectedPeriod(null);
                  setSelectedMonthlySummary(summary);
                }}
              >
                <span>
                  PREVIOUS ARCHIVE ·{" "}
                  {new Date(summary.year, summary.month - 1).toLocaleDateString(
                    "en-US",
                    { month: "long", year: "numeric" },
                  )}
                </span>
                <strong>
                  {new Date(summary.year, summary.month - 1).toLocaleDateString(
                    "en-US",
                    { month: "long", year: "numeric" },
                  )}{" "}
                  summary
                </strong>
                <div>
                  Income {formatMMK(summary.total_income)} · Expenses{" "}
                  {formatMMK(summary.total_expense)}
                </div>
                <small>
                  Net savings {formatMMK(summary.net_savings)} · Saved{" "}
                  {new Date(summary.closed_at).toLocaleDateString()}
                </small>
              </button>
            ))}
            {!archivedPeriods.length && !monthlySummaries.length && (
              <div className="empty-state">No archived reports yet.</div>
            )}
          </>
        ))}
    </div>
    );
  };

  const renderPlans = () => (
    <div className="page-content">
      <div className="subheader-row">
        <p>Loans, borrowing and savings goals</p>
        <button
          className="plans-add-button"
          onClick={() => {
            if (planTab === "loans") {
              resetLoan();
              setLoanModal(true);
            } else {
              resetSaving();
              setSavingsModal(true);
            }
          }}
        >
          <PlusCircle size={15} />
          {planTab === "loans" ? "Add Loan" : "Add Saving"}
        </button>
      </div>

      <div className="plans-segmented glass-surface">
        <button
          className={planTab === "loans" ? "active" : ""}
          onClick={() => setPlanTab("loans")}
        >
          <CreditCard size={15} />
          Loans & Borrowing
        </button>
        <button
          className={planTab === "savings" ? "active" : ""}
          onClick={() => setPlanTab("savings")}
        >
          <PiggyBank size={15} />
          Savings
        </button>
      </div>

      {planTab === "loans" ? (
        <div className="stack-list">
          {loans.map((loan) => {
            const progress =
              loan.total > 0
                ? Math.min(
                    100,
                    Math.max(
                      0,
                      ((loan.total - loan.remaining) / loan.total) * 100,
                    ),
                  )
                : 0;

            return (
              <SwipeableItem
                key={loan.id}
                onDelete={() => deleteLoan(loan.id)}
                className="rounded-3xl shadow-sm"
              >
                <div className="plan-card glass-surface rounded-2xl">
                  <div className="plan-card-top">
                    <div>
                      <strong>{loan.name}</strong>
                      <span>
                        {loan.type === "borrowed"
                          ? "Debt to repay"
                          : "Receivable"}
                      </span>
                    </div>

                    <button
                      className="edit-icon"
                      onClick={() => editLoan(loan)}
                      aria-label="Edit loan"
                    >
                      <Pencil size={14} />
                    </button>
                  </div>

                  <div className="plan-money">
                    <span>Remaining</span>
                    <strong>
                      {formatMMK(loan.remaining)} / {formatMMK(loan.total)}
                    </strong>
                  </div>

                  <div className="progress-track">
                    <div
                      className={`progress-fill ${
                        loan.type === "borrowed" ? "red" : "green"
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </SwipeableItem>
            );
          })}

          {!loans.length && (
            <div className="empty-state">
              No loans or borrowing records yet.
            </div>
          )}
        </div>
      ) : (
        <div className="stack-list">
          {savings.map((saving) => {
            const progress =
              saving.target > 0
                ? Math.min(
                    100,
                    Math.max(0, (saving.saved / saving.target) * 100),
                  )
                : 0;

            return (
              <SwipeableItem
                key={saving.id}
                onDelete={() => deleteSaving(saving.id)}
                className="rounded-3xl shadow-sm"
              >
                <div className="plan-card glass-surface rounded-2xl">
                  <div className="plan-card-top">
                    <div className="saving-title">
                      <div className="saving-icon">
                        <PiggyBank size={19} />
                      </div>
                      <div>
                        <strong>{saving.name}</strong>
                        <span>
                          {saving.target_date
                            ? `Target: ${saving.target_date}`
                            : "Savings goal"}
                        </span>
                      </div>
                    </div>

                    <button
                      className="edit-icon"
                      onClick={() => editSaving(saving)}
                      aria-label="Edit savings"
                    >
                      <Pencil size={14} />
                    </button>
                  </div>

                  <div className="plan-money">
                    <strong>{formatMMK(saving.saved)} saved</strong>
                    <strong className="green-text">
                      {Math.round(progress)}%
                    </strong>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill green"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <span className="target-text">
                    Target {formatMMK(saving.target)} MMK
                  </span>
                </div>
              </SwipeableItem>
            );
          })}

          {!savings.length && (
            <div className="empty-state">
              No savings goals yet. Start your first goal.
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (initializing && !unlocked) {
    return (
      <div className={`app-outer${darkMode ? " dark" : ""}`}>
        <div className="app-shell loading-shell">
          <RefreshCw className="animate-spin text-blue-600" size={28} />
          <span>{syncStatus}</span>
        </div>
      </div>
    );
  }

  if (initializing) {
    return <DashboardSkeleton darkMode={darkMode} />;
  }

  if (!unlocked) {
    return (
      <PinScreen
        darkMode={darkMode}
        onUnlocked={async () => {
          setInitializing(true);
          setUnlocked(true);
          try {
            await loadFinanceData();
            showToast({ type: "success", message: "Unlocked" });
          } catch (error) {
            setUnlocked(false);
            setSyncStatus("API Error");
            setIsError(true);
            throw error;
          } finally {
            setInitializing(false);
          }
        }}
      />
    );
  }

  const anyModal =
    addOpen ||
    transferOpen ||
    accountModal ||
    loanModal ||
    savingsModal ||
    periodModal;

  const refreshDataManually = async () => {
    if (isRefreshing || syncStatus === "Syncing...") return;
    setIsRefreshing(true);
    try {
      await loadFinanceData();
    } catch {
      setSyncStatus("API Error");
      setIsError(true);
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className={`app-outer${darkMode ? " dark" : ""}`}>
      <div
        className={`app-shell finance-app-shell ios-surface${darkMode ? " dark" : ""}`}
      >
        <TopBar
          title={title}
          syncStatus={syncStatus}
          isError={isError}
          isSyncing={syncStatus === "Syncing..."}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((value) => !value)}
          onInstallHelp={() => setShowInstallHelp(true)}
          onSync={refreshDataManually}
        />

        <main
          className="app-scroll hide-scrollbar"
          aria-busy={syncStatus === "Syncing..."}
        >
          {!online && (
            <div className="offline-banner">
              Offline · financial changes require a connection
            </div>
          )}
          {installPrompt && (
            <LoadingButton
              className="install-banner"
              onClick={async () => {
                if (isInstalling) return;
                setIsInstalling(true);
                const prompt = installPrompt as Event & {
                  prompt?: () => Promise<void>;
                };
                try {
                  await prompt.prompt?.();
                  setInstallPrompt(null);
                } catch (error) {
                  showToast({
                    type: "error",
                    message: `Could not open installation prompt: ${errorMessage(error)}`,
                  });
                } finally {
                  setIsInstalling(false);
                }
              }}
              loading={isInstalling}
              loadingLabel="Opening install prompt..."
            >
              Install MyFinanceApp
            </LoadingButton>
          )}
          {initializing || isRefreshing || syncStatus === "Syncing..." ? (
            <ScreenSkeleton
              activeTab={activeTab}
              recordsTab={recordsTab}
              planTab={planTab}
              hasSelectedArchive={Boolean(
                selectedPeriod || selectedMonthlySummary,
              )}
              hasSelectedMonthlySummary={Boolean(selectedMonthlySummary)}
              hasActivePeriod={Boolean(activePeriod)}
            />
          ) : (
            <>
              {activeTab === "home" && renderHome()}
              {activeTab === "accounts" && renderAccounts()}
              {activeTab === "records" && (
                <div className="records-page">
                  <div className="plans-segmented records-segmented">
                    <button
                      className={recordsTab === "history" ? "active" : ""}
                      onClick={() => {
                        setRecordsTab("history");
                        setSelectedPeriod(null);
                        setSelectedMonthlySummary(null);
                      }}
                    >
                      History
                    </button>
                    <button
                      className={recordsTab === "archive" ? "active" : ""}
                      onClick={() => {
                        setRecordsTab("archive");
                        setSelectedPeriod(null);
                        setSelectedMonthlySummary(null);
                      }}
                    >
                      Archive
                    </button>
                  </div>
                  {recordsTab === "history" ? renderHistory() : renderArchive()}
                </div>
              )}
              {activeTab === "budgets" && renderPlans()}
            </>
          )}
        </main>

        {!anyModal && (
          <>
            <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
            <button
              className="finance-fab"
              onClick={() => setAddOpen(true)}
              aria-label="New transaction"
            >
              <Plus size={28} strokeWidth={2.5} />
            </button>
          </>
        )}

        {showInstallHelp && (
          <Sheet onClose={() => setShowInstallHelp(false)}>
            <div className="sheet-header">
              <div>
                <span className="sheet-eyebrow">INSTALL MYFINANCEAPP</span>
                <h2>Add to Home Screen</h2>
              </div>
              <button
                className="sheet-close"
                onClick={() => setShowInstallHelp(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="install-help">
              <p>
                <strong>iPhone or iPad</strong>
                <br />
                Open this page in Safari, tap Share, then choose{" "}
                <b>Add to Home Screen</b>.
              </p>
              <p>
                <strong>Android</strong>
                <br />
                Open in Chrome and tap Install, or use the browser menu →{" "}
                <b>Install app</b>.
              </p>
              <small>
                On iPhone, launch the saved icon for the standalone app view.
              </small>
            </div>
          </Sheet>
        )}

        {periodModal && (
          <Sheet
            onClose={() => {
              if (!periodBusy) setPeriodModal(false);
            }}
            isBusy={periodBusy}
          >
            <div className="sheet-header">
              <div>
                <span className="sheet-eyebrow">MONTH SUMMARY</span>
                <h2>Review &amp; Close Month</h2>
              </div>
              <button
                className="sheet-close"
                onClick={() => {
                  if (!periodBusy) setPeriodModal(false);
                }}
                disabled={periodBusy}
              >
                <X size={18} />
              </button>
            </div>
            <div className="period-review">
              <strong>{activePeriod?.name || "Current Month"}</strong>
              <span>
                Income {formatMMK(income)} · Expenses {formatMMK(expense)} · Net{" "}
                {formatMMK(income - expense)}
              </span>
              <span>{periodTransactions.length} transactions</span>
            </div>
            {periodError && <div className="form-error">{periodError}</div>}
            <LoadingButton
              className="primary-action period-close-action"
              onClick={closeMonth}
              loading={periodBusy}
              loadingLabel="Archiving..."
            >
              Confirm Close Month
            </LoadingButton>
          </Sheet>
        )}

        <AddTransactionModal
          key={addOpen ? "open" : "closed"}
          open={addOpen}
          accounts={accounts}
          onClose={() => setAddOpen(false)}
          onAdd={addTransaction}
        />

        <TransferModal
          key={transferOpen ? "open" : "closed"}
          open={transferOpen}
          accounts={accounts}
          onClose={() => setTransferOpen(false)}
          onTransfer={transfer}
        />

        {accountModal && (
          <Sheet
            onClose={() => {
              if (!isAccountSubmitting) setAccountModal(false);
            }}
            isBusy={isAccountSubmitting}
          >
            <div className="sheet-header">
              <div>
                <span className="sheet-eyebrow">ACCOUNT</span>
                <h2>Add Account</h2>
              </div>
              <button
                className="sheet-close"
                onClick={() => {
                  if (!isAccountSubmitting) setAccountModal(false);
                }}
                disabled={isAccountSubmitting}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={createAccount} className="space-y-4">
              <div>
                <label className="finance-label">Account Name</label>
                <input
                  className="finance-input"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="e.g. KBZPAY"
                  required
                  disabled={isAccountSubmitting}
                />
              </div>

              <div>
                <label className="finance-label">Initial Balance</label>
                <input
                  className="finance-input amount-input"
                  inputMode="numeric"
                  value={accountBalance}
                  onChange={(e) =>
                    setAccountBalance(formatInputValue(e.target.value))
                  }
                  placeholder="0"
                  required
                  disabled={isAccountSubmitting}
                />
              </div>

              <div>
                <label className="finance-label">Account Type</label>
                <select
                  className="finance-input"
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value)}
                  disabled={isAccountSubmitting}
                >
                  <option value="bank">Traditional Bank</option>
                  <option value="cash">Physical Cash</option>
                  <option value="ewallet">Electronic Wallet</option>
                </select>
              </div>

              <LoadingButton
                className="primary-action"
                type="submit"
                loading={isAccountSubmitting}
                loadingLabel="Creating account..."
              >
                Create Account
              </LoadingButton>
            </form>
          </Sheet>
        )}

        {loanModal && (
          <Sheet
            onClose={() => {
              if (isLoanSubmitting) return;
              setLoanModal(false);
              resetLoan();
            }}
            isBusy={isLoanSubmitting}
          >
            <div className="sheet-header">
              <div>
                <span className="sheet-eyebrow">LOANS & BORROWING</span>
                <h2>{loanEditingId ? "Edit Loan" : "New Loan / IOU"}</h2>
              </div>
              <button
                className="sheet-close"
                onClick={() => {
                  if (isLoanSubmitting) return;
                  setLoanModal(false);
                  resetLoan();
                }}
                disabled={isLoanSubmitting}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveLoan} className="space-y-4">
              <div>
                <label className="finance-label">Name</label>
                <input
                  className="finance-input"
                  value={loanName}
                  onChange={(e) => setLoanName(e.target.value)}
                  placeholder="e.g. Loan from John"
                  required
                  disabled={isLoanSubmitting}
                />
              </div>

              <div>
                <label className="finance-label">Type</label>
                <select
                  className="finance-input"
                  value={loanType}
                  onChange={(e) => setLoanType(e.target.value)}
                  disabled={isLoanSubmitting}
                >
                  <option value="borrowed">I borrowed money</option>
                  <option value="lent">I lent money</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="finance-label">Total</label>
                  <input
                    className="finance-input amount-input"
                    inputMode="numeric"
                    value={loanTotal}
                    onChange={(e) =>
                      setLoanTotal(formatInputValue(e.target.value))
                    }
                    placeholder="0"
                    required
                    disabled={isLoanSubmitting}
                  />
                </div>
                <div>
                  <label className="finance-label">Remaining</label>
                  <input
                    className="finance-input amount-input"
                    inputMode="numeric"
                    value={loanRemaining}
                    onChange={(e) =>
                      setLoanRemaining(formatInputValue(e.target.value))
                    }
                    placeholder="Same as total"
                    disabled={isLoanSubmitting}
                  />
                </div>
              </div>

              <LoadingButton
                className="primary-action"
                type="submit"
                loading={isLoanSubmitting}
                loadingLabel={loanEditingId ? "Saving changes..." : "Creating loan..."}
              >
                {loanEditingId ? "Save Changes" : "Create Loan"}
              </LoadingButton>
            </form>
          </Sheet>
        )}

        {savingsModal && (
          <Sheet
            onClose={() => {
              if (isSavingSubmitting) return;
              setSavingsModal(false);
              resetSaving();
            }}
            isBusy={isSavingSubmitting}
          >
            <div className="sheet-header">
              <div>
                <span className="sheet-eyebrow green-eyebrow">SAVINGS</span>
                <h2>
                  {savingEditingId ? "Edit Savings Goal" : "New Savings Goal"}
                </h2>
              </div>
              <button
                className="sheet-close"
                onClick={() => {
                  if (isSavingSubmitting) return;
                  setSavingsModal(false);
                  resetSaving();
                }}
                disabled={isSavingSubmitting}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveSaving} className="space-y-4">
              <div>
                <label className="finance-label">Goal Name</label>
                <input
                  className="finance-input"
                  value={savingName}
                  onChange={(e) => setSavingName(e.target.value)}
                  placeholder="e.g. New iPhone"
                  required
                  disabled={isSavingSubmitting}
                />
              </div>

              <div>
                <label className="finance-label">Target Amount</label>
                <input
                  className="finance-input amount-input"
                  inputMode="numeric"
                  value={savingTarget}
                  onChange={(e) =>
                    setSavingTarget(formatInputValue(e.target.value))
                  }
                  placeholder="1,000,000"
                  required
                  disabled={isSavingSubmitting}
                />
              </div>

              <div>
                <label className="finance-label">Already Saved</label>
                <input
                  className="finance-input amount-input"
                  inputMode="numeric"
                  value={savingSaved}
                  onChange={(e) =>
                    setSavingSaved(formatInputValue(e.target.value))
                  }
                  placeholder="0"
                  disabled={isSavingSubmitting}
                />
              </div>

              <div>
                <label className="finance-label">Target Date</label>
                <input
                  className="finance-input"
                  type="date"
                  value={savingDate}
                  onChange={(e) => setSavingDate(e.target.value)}
                  disabled={isSavingSubmitting}
                />
              </div>

              <LoadingButton
                className="primary-action savings-action"
                type="submit"
                loading={isSavingSubmitting}
                loadingLabel={savingEditingId ? "Saving changes..." : "Creating goal..."}
              >
                {savingEditingId ? "Save Changes" : "Create Savings Goal"}
              </LoadingButton>
            </form>
          </Sheet>
        )}
      </div>
    </div>
  );
}
