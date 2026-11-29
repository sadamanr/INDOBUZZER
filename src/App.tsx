import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { toast } from 'sonner';
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Code2,
  CreditCard,
  Download,
  FileText,
  HelpCircle,
  History,
  Info,
  KeyRound,
  Layers,
  LayoutDashboard,
  List,
  Lock,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Monitor,
  Moon,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  PenSquare,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sun,
  UserCheck,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  addFavoriteToFirestore,
  auth,
  createDepositInFirestore,
  createTicketInFirestore,
  deleteOrderFromFirestore,
  registerWithUsernamePassword,
  removeFavoriteFromFirestore,
  saveOrderToFirestore,
  saveRefillToFirestore,
  signInWithGoogle,
  signInWithUsernamePassword,
  signOutUser,
  subscribeAllUsers,
  subscribeCurrentUserProfile,
  subscribeDeposits,
  subscribeFavorites,
  subscribeLoginLogs,
  subscribeOrders,
  subscribeRefills,
  subscribeTickets,
  syncUserProfile,
  updateDepositStatusInFirestore,
  updateOrderStatusInFirestore,
  updateRefillStatusInFirestore,
  updateTicketStatusInFirestore,
  updateUserByAdmin,
} from './lib/firebase';
import {
  clearAuthSession,
  ensureAuthSessionForUser,
  getAuthSession,
  isAuthSessionExpired,
  type AuthSessionRecord,
} from './lib/authSession';
import { fetchApiHealth, fetchBalance, fetchServices } from './lib/smmApi';
import {
  formatRupiah,
  type ApiHealthStatus,
  type AppTab,
  type DepositStatus,
  type OrderStatus,
  type SmmService,
  type StoredDeposit,
  type StoredFavorite,
  type StoredLoginLog,
  type StoredOrder,
  type StoredRefill,
  type StoredTicket,
  type StoredUserProfile,
  type TicketStatus,
  type UserAccountStatus,
  type UserRole,
} from './types/smm';
import { DashboardView } from './components/DashboardView';
import { NewOrderView } from './components/NewOrderView';
import { ServicesView } from './components/ServicesView';
import { OrdersView } from './components/OrdersView';
import { ApiDocsView } from './components/ApiDocsView';
import { MassOrderView } from './components/MassOrderView';
import { OrderAnalyticsView } from './components/OrderAnalyticsView';
import { DepositView } from './components/DepositView';
import { ServiceInsightsView } from './components/ServiceInsightsView';
import { RefillView } from './components/RefillView';
import { TicketsView } from './components/TicketsView';
import { ApiV1AndInstallView } from './components/ApiV1AndInstallView';
import { InfoViews } from './components/InfoViews';
import { AccountViews } from './components/AccountViews';
import { UserManagementView } from './components/UserManagementView';
import { LandingAuthPage } from './components/LandingAuthPage';
import { AdminPanelView } from './components/AdminPanelView';
import { useTheme } from './lib/theme';

const LOCAL_ORDERS_KEY = 'bp_smm_orders_v1';
const LOCAL_REFILLS_KEY = 'bp_smm_refills_v1';
const LOCAL_FAVS_KEY = 'bp_smm_favs_v1';
const LOCAL_DEPOSITS_KEY = 'bp_smm_deposits_v1';
const LOCAL_TICKETS_KEY = 'bp_smm_tickets_v1';
const SIDEBAR_COLLAPSED_KEY = 'bp_sidebar_collapsed';

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface SidebarLeaf {
  id: AppTab;
  label: string;
  icon: typeof LayoutDashboard;
}

interface SidebarGroup {
  key: string;
  label: string;
  icon: typeof LayoutDashboard;
  items: SidebarLeaf[];
}

const TOP_NAV_ITEMS: SidebarLeaf[] = [
  { id: 'new-order', label: 'Pesan Baru', icon: ShoppingCart },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

const NAV_GROUPS: SidebarGroup[] = [
  {
    key: 'pesanan',
    label: 'Pesanan',
    icon: ClipboardList,
    items: [
      { id: 'orders', label: 'Riwayat Pesanan', icon: History },
      { id: 'mass-order-v1', label: 'Mass Order V1', icon: Layers },
      { id: 'mass-order-v2', label: 'Mass Order V2', icon: Layers },
      { id: 'order-chart', label: 'Grafik Pesanan', icon: BarChart3 },
    ],
  },
  {
    key: 'deposit',
    label: 'Deposit',
    icon: Wallet,
    items: [
      { id: 'deposit-add', label: 'Tambah saldo', icon: PlusCircle },
      { id: 'deposit-history', label: 'Riwayat Deposit', icon: CreditCard },
    ],
  },
  {
    key: 'layanan',
    label: 'Layanan',
    icon: List,
    items: [
      { id: 'services', label: 'Daftar Layanan', icon: List },
      { id: 'service-speed', label: 'Monitoring Kecepatan', icon: Zap },
      { id: 'service-updates', label: 'Update Layanan', icon: RefreshCw },
    ],
  },
  {
    key: 'refill',
    label: 'Refill',
    icon: RotateCcw,
    items: [
      { id: 'refill-request', label: 'Permintaan Refill', icon: RotateCcw },
      { id: 'refill-history', label: 'Riwayat Refill', icon: History },
    ],
  },
  {
    key: 'tiket',
    label: 'Tiket',
    icon: MessageSquare,
    items: [
      { id: 'tickets-list', label: 'Daftar Tiket', icon: MessageSquare },
      { id: 'tickets-new', label: 'Buat Tiket', icon: PenSquare },
    ],
  },
  {
    key: 'api',
    label: 'API',
    icon: Code2,
    items: [
      { id: 'api-docs', label: 'Dokumentasi API v2 (standar)', icon: BookOpen },
      { id: 'api-docs-v1', label: 'Dokumentasi API v1 (lama)', icon: Code2 },
      { id: 'install-app', label: 'Install Aplikasi', icon: Download },
    ],
  },
  {
    key: 'info',
    label: 'Info',
    icon: Info,
    items: [
      { id: 'info-news', label: 'Berita & Informasi', icon: Newspaper },
      { id: 'info-how-to-order', label: 'Cara Pesan', icon: HelpCircle },
      { id: 'info-faq', label: 'FAQ', icon: HelpCircle },
      { id: 'info-contact', label: 'Kontak', icon: MessageSquare },
      { id: 'info-terms', label: 'Syarat & Ketentuan', icon: FileText },
      { id: 'info-privacy', label: 'Kebijakan Privasi', icon: Lock },
      { id: 'info-blog', label: 'Blog', icon: BookOpen },
    ],
  },
  {
    key: 'akun',
    label: 'Akun',
    icon: UserCheck,
    items: [
      { id: 'account-balance-history', label: 'Riwayat Saldo', icon: Wallet },
      { id: 'account-settings', label: 'Pengaturan', icon: Settings },
      { id: 'account-security', label: 'Keamanan & 2FA', icon: ShieldCheck },
      { id: 'account-sessions', label: 'Sesi Login', icon: Monitor },
      { id: 'account-login-history', label: 'Riwayat Login', icon: KeyRound },
    ],
  },
];

const TAB_LABEL_MAP: Record<AppTab, string> = {
  'new-order': 'Pesan Baru',
  dashboard: 'Dashboard',
  orders: 'Pesanan / Riwayat Pesanan',
  'mass-order-v1': 'Pesanan / Mass Order V1',
  'mass-order-v2': 'Pesanan / Mass Order V2',
  'order-chart': 'Pesanan / Grafik Pesanan',
  'deposit-add': 'Deposit / Tambah saldo',
  'deposit-history': 'Deposit / Riwayat Deposit',
  services: 'Layanan / Daftar Layanan',
  'service-speed': 'Layanan / Monitoring Kecepatan',
  'service-updates': 'Layanan / Update Layanan',
  'refill-request': 'Refill / Permintaan Refill',
  'refill-history': 'Refill / Riwayat Refill',
  'tickets-list': 'Tiket / Daftar Tiket',
  'tickets-new': 'Tiket / Buat Tiket',
  'api-docs': 'API / Dokumentasi API v2 (standar)',
  'api-docs-v1': 'API / Dokumentasi API v1 (lama)',
  'install-app': 'API / Install Aplikasi',
  'info-news': 'Info / Berita & Informasi',
  'info-how-to-order': 'Info / Cara Pesan',
  'info-faq': 'Info / FAQ',
  'info-contact': 'Info / Kontak',
  'info-terms': 'Info / Syarat & Ketentuan',
  'info-privacy': 'Info / Kebijakan Privasi',
  'info-blog': 'Info / Blog',
  'account-balance-history': 'Akun / Riwayat Saldo',
  'account-settings': 'Akun / Pengaturan',
  'account-security': 'Akun / Keamanan & 2FA',
  'account-sessions': 'Akun / Sesi Login',
  'account-login-history': 'Akun / Riwayat Login',
  'account-users': 'Akun / Manajemen User',
  'admin-panel': 'Admin / Menu Admin',
};

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    pesanan: false,
    deposit: false,
    layanan: false,
    refill: false,
    tiket: false,
    api: false,
    info: false,
    akun: false,
  });

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Firebase Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authSession, setAuthSession] = useState<AuthSessionRecord | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // BuzzerPanel API state
  const [apiHealth, setApiHealth] = useState<ApiHealthStatus | null>(null);
  const [balance, setBalance] = useState<string | null>(null);
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);

  const [services, setServices] = useState<SmmService[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [servicesFetchedAt, setServicesFetchedAt] = useState<string | null>(null);

  const [preselectedServiceId, setPreselectedServiceId] = useState<number | null>(null);

  // Persisted user data
  const [orders, setOrders] = useState<StoredOrder[]>(() =>
    readLocalJson<StoredOrder[]>(LOCAL_ORDERS_KEY, [])
  );
  const [refills, setRefills] = useState<StoredRefill[]>(() =>
    readLocalJson<StoredRefill[]>(LOCAL_REFILLS_KEY, [])
  );
  const [favorites, setFavorites] = useState<StoredFavorite[]>(() =>
    readLocalJson<StoredFavorite[]>(LOCAL_FAVS_KEY, [])
  );
  const [deposits, setDeposits] = useState<StoredDeposit[]>(() =>
    readLocalJson<StoredDeposit[]>(LOCAL_DEPOSITS_KEY, [])
  );
  const [tickets, setTickets] = useState<StoredTicket[]>(() =>
    readLocalJson<StoredTicket[]>(LOCAL_TICKETS_KEY, [])
  );
  const [loginLogs, setLoginLogs] = useState<StoredLoginLog[]>([]);
  const [currentUserProfile, setCurrentUserProfile] = useState<StoredUserProfile | null>(null);
  const [allUsers, setAllUsers] = useState<StoredUserProfile[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setAuthReady(false);
      if (currentUser) {
        const session = ensureAuthSessionForUser(currentUser);
        if (isAuthSessionExpired(session)) {
          clearAuthSession();
          setUser(null);
          setAuthSession(null);
          setLoginLogs([]);
          setCurrentUserProfile(null);
          setAllUsers([]);
          setAuthError(
            'Sesi login 30 hari Anda telah berakhir secara otomatis. Silakan masuk kembali.'
          );
          toast.info('Sesi login berakhir otomatis setelah 30 hari.');
          try {
            await signOutUser();
          } catch (err) {
            console.error('Failed to sign out expired session:', err);
          }
          setAuthReady(true);
          return;
        }

        setUser(currentUser);
        setAuthSession(session);
        try {
          await syncUserProfile(currentUser);
        } catch (err) {
          console.error('Failed to sync user profile:', err);
        }
      } else {
        setUser(null);
        setAuthSession(null);
        setOrders(readLocalJson<StoredOrder[]>(LOCAL_ORDERS_KEY, []));
        setRefills(readLocalJson<StoredRefill[]>(LOCAL_REFILLS_KEY, []));
        setFavorites(readLocalJson<StoredFavorite[]>(LOCAL_FAVS_KEY, []));
        setDeposits(readLocalJson<StoredDeposit[]>(LOCAL_DEPOSITS_KEY, []));
        setTickets(readLocalJson<StoredTicket[]>(LOCAL_TICKETS_KEY, []));
        setLoginLogs([]);
        setCurrentUserProfile(null);
        setAllUsers([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user || !authSession) return;

    let handledExpiry = false;
    const checkAndExpireSession = async () => {
      if (handledExpiry) return;
      const latest = getAuthSession() || authSession;
      if (isAuthSessionExpired(latest)) {
        handledExpiry = true;
        clearAuthSession();
        setAuthError(
          'Sesi login 30 hari Anda telah berakhir secara otomatis. Silakan masuk kembali.'
        );
        toast.info('Sesi login berakhir otomatis setelah 30 hari.');
        try {
          await signOutUser();
        } catch (err) {
          console.error('Auto sign-out failed:', err);
        }
      }
    };

    const remainingMs = Math.max(0, authSession.expiresAtMs - Date.now());
    const clampedTimerMs = Math.min(remainingMs, 60 * 60 * 1000);
    const timeoutId = window.setTimeout(() => {
      void checkAndExpireSession();
    }, clampedTimerMs);
    const intervalId = window.setInterval(() => {
      void checkAndExpireSession();
    }, 60_000);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void checkAndExpireSession();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [authReady, user, authSession]);

  useEffect(() => {
    if (!authReady || !user) return;
    const unsubOrders = subscribeOrders(user.uid, setOrders, (e) => console.error(e));
    const unsubRefills = subscribeRefills(user.uid, setRefills, (e) => console.error(e));
    const unsubFavs = subscribeFavorites(user.uid, setFavorites, (e) => console.error(e));
    const unsubDeposits = subscribeDeposits(user.uid, setDeposits, (e) => console.error(e));
    const unsubTickets = subscribeTickets(user.uid, setTickets, (e) => console.error(e));
    const unsubLogs = subscribeLoginLogs(user.uid, setLoginLogs, (e) => console.error(e));
    const unsubProfile = subscribeCurrentUserProfile(user.uid, setCurrentUserProfile, (e) =>
      console.error(e)
    );

    return () => {
      unsubOrders();
      unsubRefills();
      unsubFavs();
      unsubDeposits();
      unsubTickets();
      unsubLogs();
      unsubProfile();
    };
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady || !user || currentUserProfile?.role !== 'admin') {
      setAllUsers([]);
      return;
    }
    const unsubUsers = subscribeAllUsers(setAllUsers, (e) => console.error(e));
    return () => unsubUsers();
  }, [authReady, user, currentUserProfile?.role]);

  useEffect(() => {
    if (authReady && !user) localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders));
  }, [authReady, user, orders]);
  useEffect(() => {
    if (authReady && !user) localStorage.setItem(LOCAL_REFILLS_KEY, JSON.stringify(refills));
  }, [authReady, user, refills]);
  useEffect(() => {
    if (authReady && !user) localStorage.setItem(LOCAL_FAVS_KEY, JSON.stringify(favorites));
  }, [authReady, user, favorites]);
  useEffect(() => {
    if (authReady && !user) localStorage.setItem(LOCAL_DEPOSITS_KEY, JSON.stringify(deposits));
  }, [authReady, user, deposits]);
  useEffect(() => {
    if (authReady && !user) localStorage.setItem(LOCAL_TICKETS_KEY, JSON.stringify(tickets));
  }, [authReady, user, tickets]);

  const loadBalance = useCallback(async () => {
    setLoadingBalance(true);
    setBalanceError(null);
    try {
      const data = await fetchBalance();
      setBalance(data.balance);
    } catch (err) {
      setBalance(null);
      setBalanceError(err instanceof Error ? err.message : 'Gagal memuat saldo');
    } finally {
      setLoadingBalance(false);
    }
  }, []);

  const loadServices = useCallback(async (forceRefresh = false) => {
    setLoadingServices(true);
    setServicesError(null);
    try {
      const data = await fetchServices(forceRefresh);
      setServices(data.services || []);
      setServicesFetchedAt(data.fetchedAt);
    } catch (err) {
      setServicesError(err instanceof Error ? err.message : 'Gagal memuat katalog layanan');
    } finally {
      setLoadingServices(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchApiHealth()
      .then((health) => {
        if (!mounted) return;
        setApiHealth(health);
        if (health.configured) {
          void loadServices(false);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [loadServices]);

  const isAdmin = currentUserProfile?.role === 'admin';
  const internalBalance = currentUserProfile?.balance ?? 0;

  useEffect(() => {
    if (!authReady || !user || !isAdmin || !apiHealth?.configured) {
      setBalance(null);
      setBalanceError(null);
      return;
    }
    void loadBalance();
  }, [authReady, user, isAdmin, apiHealth?.configured, loadBalance]);

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.serviceId)), [favorites]);

  const handleToggleFavorite = async (srv: SmmService) => {
    const isFav = favoriteIds.has(srv.service);
    if (user) {
      if (isFav) {
        await removeFavoriteFromFirestore(user.uid, srv.service);
      } else {
        await addFavoriteToFirestore(user.uid, {
          serviceId: srv.service,
          serviceName: srv.name,
          category: srv.category,
          rate: Number(srv.rate) || 0,
        });
      }
    } else if (isFav) {
      setFavorites((prev) => prev.filter((f) => f.serviceId !== srv.service));
    } else {
      setFavorites((prev) => [
        {
          docId: `srv_${srv.service}`,
          userId: 'local',
          serviceId: srv.service,
          serviceName: srv.name,
          category: srv.category,
          rate: Number(srv.rate) || 0,
          createdAtMs: Date.now(),
        },
        ...prev,
      ]);
    }
  };

  const handleOrderCreated = async (record: {
    orderId: number;
    serviceId: number;
    serviceName: string;
    category: string;
    serviceType: string;
    link: string;
    quantity: number;
    rate: number;
    charge: number;
    canRefill: boolean;
    refillDays: number;
    canCancel: boolean;
    idempotencyKey: string;
  }) => {
    if (user) {
      await saveOrderToFirestore(user.uid, {
        ...record,
        startCount: 0,
        remains: record.quantity,
        status: 'Pending',
      });
    } else {
      const localOrder: StoredOrder = {
        docId: `ord_${record.orderId}`,
        userId: 'local',
        ...record,
        startCount: 0,
        remains: record.quantity,
        status: 'Pending',
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setOrders((prev) => [localOrder, ...prev.filter((o) => o.orderId !== record.orderId)]);
    }
    toast.success(`Order #${record.orderId} berhasil dibuat`, {
      description: record.serviceName,
    });
    if (isAdmin) {
      void loadBalance();
    }
  };

  const handleSyncOrder = async (
    orderId: number,
    updates: { status: OrderStatus; charge: number; startCount: number; remains: number }
  ) => {
    if (user) {
      await updateOrderStatusInFirestore(user.uid, orderId, updates);
    } else {
      setOrders((prev) =>
        prev.map((o) =>
          o.orderId === orderId
            ? { ...o, ...updates, updatedAtMs: Date.now() }
            : o
        )
      );
    }
  };

  const handleImportOrder = async (
    orderId: number,
    charge: number,
    startCount: number,
    remains: number,
    status: OrderStatus
  ) => {
    const existing = orders.find((o) => o.orderId === orderId);
    if (existing) {
      await handleSyncOrder(orderId, { status, charge, startCount, remains });
      return;
    }
    if (user) {
      await saveOrderToFirestore(user.uid, {
        orderId,
        serviceId: 0,
        serviceName: `Order Terimpor #${orderId}`,
        category: 'Manual Lookup',
        serviceType: 'Default',
        link: '-',
        quantity: Math.max(1, remains),
        rate: 0,
        charge,
        startCount,
        remains,
        status,
        canRefill: true,
        refillDays: 0,
        canCancel: true,
        idempotencyKey: '',
      });
    } else {
      setOrders((prev) => [
        {
          docId: `ord_${orderId}`,
          userId: 'local',
          orderId,
          serviceId: 0,
          serviceName: `Order Terimpor #${orderId}`,
          category: 'Manual Lookup',
          serviceType: 'Default',
          link: '-',
          quantity: Math.max(1, remains),
          rate: 0,
          charge,
          startCount,
          remains,
          status,
          canRefill: true,
          refillDays: 0,
          canCancel: true,
          idempotencyKey: '',
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        },
        ...prev,
      ]);
    }
  };

  const handleDeleteOrder = async (docId: string) => {
    if (user) {
      await deleteOrderFromFirestore(user.uid, docId);
    } else {
      setOrders((prev) => prev.filter((o) => o.docId !== docId));
    }
  };

  const handleSaveRefill = async (refill: {
    refillId: number;
    orderId: number;
    serviceName: string;
    status: string;
  }) => {
    if (user) {
      await saveRefillToFirestore(user.uid, refill);
    } else {
      setRefills((prev) => [
        {
          docId: `ref_${refill.refillId}`,
          userId: 'local',
          ...refill,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        },
        ...prev.filter((r) => r.refillId !== refill.refillId),
      ]);
    }
    toast.success(`Permintaan refill #${refill.refillId} berhasil dikirim`, {
      description: `Order #${refill.orderId}`,
    });
  };

  const handleUpdateRefillStatus = async (refillId: number, status: string) => {
    if (user) {
      await updateRefillStatusInFirestore(user.uid, refillId, status);
    } else {
      setRefills((prev) =>
        prev.map((r) => (r.refillId === refillId ? { ...r, status, updatedAtMs: Date.now() } : r))
      );
    }
  };

  const handleCreateDeposit = async (dep: {
    depositId: string;
    method: string;
    amount: number;
    bonus: number;
    note: string;
  }) => {
    if (user) {
      await createDepositInFirestore(user.uid, dep);
    } else {
      setDeposits((prev) => [
        {
          docId: `dep_${dep.depositId}`,
          userId: 'local',
          ...dep,
          status: 'Pending',
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        },
        ...prev,
      ]);
    }
    toast.success(`Pengajuan deposit ${dep.depositId} tercatat`);
  };

  const handleUpdateDepositStatus = async (docId: string, status: DepositStatus) => {
    if (user) {
      await updateDepositStatusInFirestore(user.uid, docId, status);
    } else {
      setDeposits((prev) =>
        prev.map((d) => (d.docId === docId ? { ...d, status, updatedAtMs: Date.now() } : d))
      );
    }
  };

  const handleCreateTicket = async (ticket: {
    ticketId: string;
    subject: string;
    category: string;
    orderIdRef: string;
    message: string;
  }) => {
    if (user) {
      await createTicketInFirestore(user.uid, ticket);
    } else {
      setTickets((prev) => [
        {
          docId: `tkt_${ticket.ticketId}`,
          userId: 'local',
          ...ticket,
          status: 'Open',
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        },
        ...prev,
      ]);
    }
    toast.success(`Tiket ${ticket.ticketId} berhasil dibuat`, {
      description: ticket.subject,
    });
  };

  const handleUpdateTicketStatus = async (docId: string, status: TicketStatus) => {
    if (user) {
      await updateTicketStatusInFirestore(user.uid, docId, status);
    } else {
      setTickets((prev) =>
        prev.map((t) => (t.docId === docId ? { ...t, status, updatedAtMs: Date.now() } : t))
      );
    }
  };

  const handleAdminUpdateUser = async (
    targetUser: StoredUserProfile,
    updates: { role: UserRole; status: UserAccountStatus; balance: number }
  ) => {
    if (!user) return;
    await updateUserByAdmin(targetUser, updates, user.uid);
    toast.success(`Profil ${targetUser.email} diperbarui`);
  };

  const handleSelectServiceForOrder = (serviceId: number) => {
    setPreselectedServiceId(serviceId);
    setActiveTab('new-order');
    setMobileMenuOpen(false);
  };

  const handleSignIn = async (preferredDisplayName?: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle(preferredDisplayName);
      setAuthSession(getAuthSession());
      toast.success('Berhasil masuk dengan Google (sesi aktif 30 hari)');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUsernameSignIn = async (username: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithUsernamePassword(username, password);
      setAuthSession(getAuthSession());
      toast.success(`Selamat datang, @${username}`, {
        description: 'Sesi login tersimpan otomatis selama 30 hari.',
      });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk dengan username.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUsernameRegister = async (params: {
    username: string;
    password: string;
    displayName?: string;
  }) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await registerWithUsernamePassword(params);
      setAuthSession(getAuthSession());
      toast.success(`Akun @${params.username} berhasil dibuat`, {
        description: 'Sesi login tersimpan otomatis selama 30 hari.',
      });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal membuat akun baru.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      clearAuthSession();
      setAuthSession(null);
      await signOutUser();
    } finally {
      setAuthBusy(false);
    }
  };

  const navigateTo = (tab: AppTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    const parentGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.id === tab));
    if (parentGroup) {
      setOpenGroups((prev) => ({ ...prev, [parentGroup.key]: true }));
    } else if (tab === 'account-users') {
      setOpenGroups((prev) => ({ ...prev, akun: true }));
    }
  };

  const renderSidebarNav = (compact = false) => (
    <nav className={`flex-1 overflow-y-auto ${compact ? 'p-2 space-y-1.5' : 'p-3 space-y-1'}`}>
      {TOP_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => navigateTo(item.id)}
            title={compact ? item.label : undefined}
            aria-label={item.label}
            className={`w-full flex items-center ${
              compact ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2'
            } text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              isActive
                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {!compact && <span className="truncate">{item.label}</span>}
          </button>
        );
      })}

      {isAdmin && (
        <button
          type="button"
          onClick={() => navigateTo('admin-panel')}
          title={compact ? 'Admin' : undefined}
          aria-label="Admin"
          className={`w-full flex items-center ${
            compact ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2'
          } text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'admin-panel'
              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          {!compact && <span className="truncate">Admin</span>}
        </button>
      )}

      <div className="pt-2 space-y-1">
        {NAV_GROUPS.map((group) => {
          const GroupIcon = group.icon;
          const isOpen = openGroups[group.key];
          const hasActiveChild =
            group.items.some((i) => i.id === activeTab) ||
            (group.key === 'akun' && activeTab === 'account-users');
          return (
            <div key={group.key} className="space-y-0.5">
              <button
                type="button"
                title={compact ? group.label : undefined}
                aria-label={group.label}
                onClick={() => {
                  if (compact) {
                    setSidebarCollapsed(false);
                    try {
                      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, 'false');
                    } catch {
                      // ignore storage errors
                    }
                    setOpenGroups((prev) => ({ ...prev, [group.key]: true }));
                  } else {
                    setOpenGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }));
                  }
                }}
                className={`w-full flex items-center ${
                  compact ? 'justify-center px-2 py-2.5' : 'justify-between gap-2 px-3 py-2'
                } text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  hasActiveChild
                    ? 'text-slate-900 dark:text-slate-100 bg-slate-100/80 dark:bg-slate-800'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {compact ? (
                  <GroupIcon className="w-4 h-4 shrink-0" />
                ) : (
                  <>
                    <span className="flex items-center gap-2.5 min-w-0">
                      <GroupIcon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{group.label}</span>
                    </span>
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                    )}
                  </>
                )}
              </button>

              {!compact && isOpen && (
                <div className="pl-4 space-y-0.5">
                  {group.items.map((sub) => {
                    const SubIcon = sub.icon;
                    const isActive = activeTab === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => navigateTo(sub.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          isActive
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        <SubIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{sub.label}</span>
                      </button>
                    );
                  })}

                  {group.key === 'akun' && currentUserProfile?.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => navigateTo('account-users')}
                      className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        activeTab === 'account-users'
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Manajemen User</span>
                    </button>
                  )}

                  {group.key === 'akun' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        if (user) {
                          void handleSignOut();
                        } else {
                          void handleSignIn();
                        }
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-1.5 text-xs font-medium rounded-lg text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 shrink-0" />
                      <span>{user ? 'Keluar' : 'Masuk / Keluar'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Memuat sesi BuzzerPanel...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LandingAuthPage
        services={services}
        authBusy={authBusy}
        authError={authError}
        onClearAuthError={() => setAuthError(null)}
        onGoogleAuth={handleSignIn}
        onUsernameLogin={handleUsernameSignIn}
        onUsernameRegister={handleUsernameRegister}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors duration-150">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        } bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shrink-0 transition-[width,background-color,border-color] duration-200`}
      >
        <div
          className={`h-16 flex items-center border-b border-slate-200 dark:border-slate-800 shrink-0 ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!sidebarCollapsed && (
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
              BuzzerPanel Console
            </span>
          )}
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label={sidebarCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
            title={sidebarCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderSidebarNav(sidebarCollapsed)}

        {sidebarCollapsed ? (
          <div className="p-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0">
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label="Perluas sidebar"
              title="Perluas sidebar"
              className="w-full flex items-center justify-center p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-0.5 shrink-0">
            <p className="font-medium text-slate-700 dark:text-slate-300">
              {user ? 'Sinkronisasi Cloud Aktif' : 'Penyimpanan Lokal'}
            </p>
            <p className="leading-snug">
              {user
                ? 'Order, deposit & tiket tersimpan di Firestore.'
                : 'Masuk Google untuk sinkronisasi lintas perangkat.'}
            </p>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/75"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
                BuzzerPanel Console
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarNav(false)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between gap-6 shrink-0 transition-colors duration-150">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">BuzzerPanel v2</span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {TAB_LABEL_MAP[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isAdmin ? (
              balance !== null && (
                <span className="hidden sm:inline text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                  Saldo API: {formatRupiah(balance)}
                </span>
              )
            ) : (
              <span className="hidden sm:inline text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                Saldo Internal: {formatRupiah(internalBalance)}
              </span>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
              className="inline-flex items-center justify-center p-2 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-3">
                <span className="hidden md:inline text-xs text-slate-600 dark:text-slate-400 truncate max-w-[220px]">
                  {currentUserProfile?.username
                    ? `@${currentUserProfile.username}`
                    : user.displayName || user.email}{' '}
                  ·{' '}
                  <span
                    className={
                      currentUserProfile?.role === 'admin'
                        ? 'font-semibold text-blue-700 dark:text-blue-400'
                        : 'font-medium text-slate-700 dark:text-slate-300'
                    }
                  >
                    {currentUserProfile?.role === 'admin' ? 'Admin' : 'User'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <LogIn className="w-3.5 h-3.5" />
                {authBusy ? 'Memproses...' : 'Masuk Google'}
              </button>
            )}
          </div>
        </header>

        {currentUserProfile?.status === 'suspended' && (
          <div className="mx-4 sm:mx-8 mt-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg px-4 py-3 text-xs text-rose-800 dark:text-rose-300">
            Status akun Anda sedang <span className="font-semibold">Suspended</span>. Hubungi
            Admin panel untuk mengaktifkan kembali akses akun Anda.
          </div>
        )}

        {authError && (
          <div className="mx-4 sm:mx-8 mt-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg px-4 py-3 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between gap-4">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="text-rose-700 dark:text-rose-300 font-semibold hover:underline cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              isAdmin={isAdmin}
              internalBalance={internalBalance}
              apiHealth={apiHealth}
              balance={balance}
              balanceError={balanceError}
              loadingBalance={loadingBalance}
              onRefreshBalance={() => void loadBalance()}
              services={services}
              orders={orders}
              favorites={favorites}
              onNavigate={navigateTo}
              onSelectServiceForOrder={handleSelectServiceForOrder}
            />
          )}

          {activeTab === 'new-order' && (
            <NewOrderView
              services={services}
              favorites={favorites}
              preselectedServiceId={preselectedServiceId}
              onClearPreselected={() => setPreselectedServiceId(null)}
              onOrderCreated={handleOrderCreated}
              onGoToOrders={() => navigateTo('orders')}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersView
              orders={orders}
              refills={refills}
              onSyncOrder={handleSyncOrder}
              onImportOrder={handleImportOrder}
              onDeleteOrder={handleDeleteOrder}
              onSaveRefill={handleSaveRefill}
              onUpdateRefillStatus={handleUpdateRefillStatus}
              onGoToNewOrder={() => navigateTo('new-order')}
            />
          )}

          {(activeTab === 'mass-order-v1' || activeTab === 'mass-order-v2') && (
            <MassOrderView
              mode={activeTab === 'mass-order-v1' ? 'v1' : 'v2'}
              services={services}
              onOrderCreated={handleOrderCreated}
              onGoToOrders={() => navigateTo('orders')}
            />
          )}

          {activeTab === 'order-chart' && (
            <OrderAnalyticsView
              orders={orders}
              onCreateOrder={() => navigateTo('new-order')}
            />
          )}

          {(activeTab === 'deposit-add' || activeTab === 'deposit-history') && (
            <DepositView
              isAdmin={isAdmin}
              internalBalance={internalBalance}
              tab={activeTab === 'deposit-add' ? 'add' : 'history'}
              balance={balance}
              deposits={deposits}
              onCreateDeposit={handleCreateDeposit}
              onUpdateDepositStatus={handleUpdateDepositStatus}
              onSwitchTab={(t) =>
                navigateTo(t === 'add' ? 'deposit-add' : 'deposit-history')
              }
            />
          )}

          {activeTab === 'services' && (
            <ServicesView
              services={services}
              loading={loadingServices}
              error={servicesError}
              fetchedAt={servicesFetchedAt}
              favoriteIds={favoriteIds}
              onRefresh={() => void loadServices(true)}
              onToggleFavorite={(srv) => void handleToggleFavorite(srv)}
              onSelectOrder={handleSelectServiceForOrder}
            />
          )}

          {(activeTab === 'service-speed' || activeTab === 'service-updates') && (
            <ServiceInsightsView
              mode={activeTab === 'service-speed' ? 'speed' : 'updates'}
              services={services}
              loading={loadingServices}
              onRefresh={() => void loadServices(true)}
              onSelectOrder={handleSelectServiceForOrder}
            />
          )}

          {(activeTab === 'refill-request' || activeTab === 'refill-history') && (
            <RefillView
              tab={activeTab === 'refill-request' ? 'request' : 'history'}
              orders={orders}
              refills={refills}
              onSaveRefill={handleSaveRefill}
              onUpdateRefillStatus={handleUpdateRefillStatus}
              onSwitchTab={(t) =>
                navigateTo(t === 'request' ? 'refill-request' : 'refill-history')
              }
            />
          )}

          {(activeTab === 'tickets-list' || activeTab === 'tickets-new') && (
            <TicketsView
              tab={activeTab === 'tickets-list' ? 'list' : 'new'}
              tickets={tickets}
              onCreateTicket={handleCreateTicket}
              onUpdateTicketStatus={handleUpdateTicketStatus}
              onSwitchTab={(t) =>
                navigateTo(t === 'list' ? 'tickets-list' : 'tickets-new')
              }
            />
          )}

          {activeTab === 'api-docs' && <ApiDocsView isAdmin={isAdmin} />}

          {(activeTab === 'api-docs-v1' || activeTab === 'install-app') && (
            <ApiV1AndInstallView
              mode={activeTab === 'api-docs-v1' ? 'api-v1' : 'install'}
              onGoToApiV2={() => navigateTo('api-docs')}
            />
          )}

          {activeTab.startsWith('info-') && (
            <InfoViews
              tab={
                activeTab === 'info-news'
                  ? 'news'
                  : activeTab === 'info-how-to-order'
                  ? 'how-to-order'
                  : activeTab === 'info-faq'
                  ? 'faq'
                  : activeTab === 'info-contact'
                  ? 'contact'
                  : activeTab === 'info-terms'
                  ? 'terms'
                  : activeTab === 'info-privacy'
                  ? 'privacy'
                  : 'blog'
              }
              onSelectServiceForOrder={handleSelectServiceForOrder}
              onCreateTicket={() => navigateTo('tickets-new')}
            />
          )}

          {activeTab === 'admin-panel' && (
            <AdminPanelView
              currentUserId={user?.uid || null}
              currentUserProfile={currentUserProfile}
              users={allUsers}
              apiHealth={apiHealth}
              balance={balance}
              balanceError={balanceError}
              loadingBalance={loadingBalance}
              loadingServices={loadingServices}
              servicesCount={services.length}
              servicesFetchedAt={servicesFetchedAt}
              onRefreshBalance={() => void loadBalance()}
              onRefreshServices={() => void loadServices(true)}
              onUpdateUser={handleAdminUpdateUser}
              onNavigate={navigateTo}
            />
          )}

          {activeTab === 'account-users' && (
            <UserManagementView
              currentUserId={user?.uid || null}
              currentUserProfile={currentUserProfile}
              users={allUsers}
              onUpdateUser={handleAdminUpdateUser}
            />
          )}

          {activeTab.startsWith('account-') && activeTab !== 'account-users' && (
            <AccountViews
              tab={
                activeTab === 'account-balance-history'
                  ? 'balance-history'
                  : activeTab === 'account-settings'
                  ? 'settings'
                  : activeTab === 'account-security'
                  ? 'security'
                  : activeTab === 'account-sessions'
                  ? 'sessions'
                  : 'login-history'
              }
              user={user}
              userProfile={currentUserProfile}
              authSession={authSession}
              balance={balance}
              orders={orders}
              deposits={deposits}
              loginLogs={loginLogs}
              onSignIn={() => void handleSignIn()}
              onSignOut={() => void handleSignOut()}
            />
          )}
        </main>
      </div>
    </div>
  );
}
