export const APP_NAME = "ExpenseFlow";

export const APP_ROUTES = {
  root: "/",
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  dashboard: "/dashboard",
  expenses: "/expenses",
  profile: "/profile",
  notifications: "/notifications",
  adminUsers: "/admin/users",
  adminApprovalRules: "/admin/approval-rules",
  adminApprovalRulesNew: "/admin/approval-rules/new",
  adminExpenses: "/admin/expenses",
  employeeExpenses: "/employee/expenses",
  employeeNewExpense: "/employee/expenses/new",
  managerApprovals: "/manager/approvals",
  managerTeamExpenses: "/manager/team-expenses"
} as const;

export const USER_ROLES = ["ADMIN", "MANAGER", "EMPLOYEE"] as const;
export const USER_ASSIGNABLE_ROLES = ["MANAGER", "EMPLOYEE"] as const;
export const EXPENSE_CATEGORIES = [
  "FOOD",
  "TRAVEL",
  "ACCOMMODATION",
  "EQUIPMENT",
  "MEDICAL",
  "ENTERTAINMENT",
  "MISCELLANEOUS"
] as const;
export const EXPENSE_STATUSES = ["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"] as const;
export const APPROVAL_REQUEST_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export const APPROVAL_DECISIONS = ["APPROVED", "REJECTED"] as const;

export const COUNTRY_API_URL =
  "https://restcountries.com/v3.1/all?fields=name,currencies";
export const EXCHANGE_RATE_API_BASE = "https://api.exchangerate-api.com/v4/latest";

export const COUNTRY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const FX_CACHE_TTL_MS = 60 * 60 * 1000;
export const OCR_TIMEOUT_MS = 30_000;
export const OCR_LOW_CONFIDENCE_THRESHOLD = 45;
export const EXTERNAL_FETCH_TIMEOUT_MS = 8_000;
export const TOAST_DURATION_MS = 4_000;
export const SWR_REFRESH_MS = 30_000;
export const PASSWORD_LENGTH = 12;
export const PASSWORD_MIN_LENGTH = 8;
export const MAX_APPROVAL_PERCENTAGE = 100;
export const MIN_APPROVAL_PERCENTAGE = 0;
export const LOCAL_CACHE_DIR = ".cache/expenseflow";
export const COUNTRY_CACHE_FILE = "countries.json";
export const FX_CACHE_FILE_PREFIX = "fx-";
export const NOTIFICATIONS_PAGE_SIZE = 12;
export const FILE_UPLOAD_MAX_SIZE_BYTES = 10 * 1024 * 1024;
export const RECEIPT_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf"
] as const;
export const RECEIPT_ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".pdf"] as const;

export const AUDIT_ACTIONS = {
  submitted: "Submitted",
  approved: "Approved",
  rejected: "Rejected",
  adminOverride: "Admin Override",
  finalApproved: "Expense Approved",
  finalRejected: "Expense Rejected",
  draftUpdated: "Draft Updated"
} as const;

export const COMMON_PUBLIC_EMAIL_DOMAINS = [
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
  "proton.me",
  "aol.com"
] as const;

export const CATEGORY_KEYWORDS: Record<(typeof EXPENSE_CATEGORIES)[number], string[]> = {
  FOOD: ["restaurant", "food", "cafe", "coffee", "bar", "dinner", "lunch", "breakfast"],
  TRAVEL: ["taxi", "uber", "flight", "airport", "train", "bus", "metro", "travel"],
  ACCOMMODATION: ["hotel", "motel", "stay", "resort", "inn", "lodging"],
  EQUIPMENT: ["office", "supplies", "equipment", "hardware", "monitor", "keyboard"],
  MEDICAL: ["clinic", "pharmacy", "hospital", "medical", "medicine"],
  ENTERTAINMENT: ["movie", "cinema", "event", "concert", "show", "entertainment"],
  MISCELLANEOUS: []
};

export const OCR_AMOUNT_PRIORITY_LABELS = [
  "grand total",
  "amount due",
  "net total",
  "balance due",
  "total due",
  "total payable",
  "bill amount",
  "amount payable",
  "pay this amount",
  "total"
] as const;

export const OCR_AMOUNT_DEPRIORITY_LABELS = [
  "subtotal",
  "sub total",
  "tax",
  "vat",
  "cgst",
  "sgst",
  "discount",
  "change",
  "round off",
  "tip"
] as const;

export const OCR_DESCRIPTION_IGNORED_PHRASES = [
  "tax invoice",
  "invoice",
  "receipt",
  "bill",
  "gst invoice",
  "cash memo",
  "thank you",
  "customer copy",
  "merchant copy",
  "phone",
  "tel",
  "mobile",
  "www",
  "http",
  "date",
  "time"
] as const;

export const OCR_SUPPORTED_CURRENCY_CODES = [
  "INR",
  "USD",
  "EUR",
  "GBP",
  "AED",
  "JPY",
  "CAD",
  "AUD",
  "SGD",
  "CHF",
  "NOK",
  "SEK"
] as const;

export const DATE_PATTERNS = [
  "dd/MM/yyyy",
  "d/M/yyyy",
  "MM/dd/yyyy",
  "M/d/yyyy",
  "dd-MM-yyyy",
  "d-M-yyyy",
  "yyyy-MM-dd",
  "dd.MM.yyyy",
  "dd MMM yyyy",
  "d MMM yyyy",
  "dd MMM, yyyy",
  "d MMM, yyyy",
  "MMM dd yyyy",
  "MMM d yyyy"
] as const;

export const GOLDEN_RATIO = 1.618;
