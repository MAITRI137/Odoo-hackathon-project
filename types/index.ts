export type UserRole = "ADMIN" | "MANAGER" | "EMPLOYEE";
export type ExpenseCategory =
  | "FOOD"
  | "TRAVEL"
  | "ACCOMMODATION"
  | "EQUIPMENT"
  | "MEDICAL"
  | "ENTERTAINMENT"
  | "MISCELLANEOUS";
export type ExpenseStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";
export type ApprovalRequestStatus = "PENDING" | "APPROVED" | "REJECTED";
export type ApprovalDecision = "APPROVED" | "REJECTED";
export type NotificationType =
  | "APPROVAL_ASSIGNED"
  | "APPROVAL_ACTIVITY"
  | "EXPENSE_APPROVED"
  | "EXPENSE_REJECTED"
  | "SYSTEM";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  companyId: string;
  companyName: string;
  companyCurrency: string;
  companyCountry: string;
  companyCurrencySymbol: string;
};

export type CountryCurrencyOption = {
  country: string;
  currencyCode: string;
  currencyName: string;
  currencySymbol: string;
};

export type ExpenseListItem = {
  id: string;
  title: string;
  description: string;
  category: ExpenseCategory;
  date: string;
  amount: number;
  currency: string;
  amountInCompanyCurrency: number;
  exchangeRate: number;
  receiptUrl: string | null;
  status: ExpenseStatus;
  remarks: string | null;
  createdAt: string;
  updatedAt: string;
  employee: {
    id: string;
    name: string;
    email: string;
  };
};

export type AuditLogItem = {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  comments: string | null;
  createdAt: string;
};

export type ApprovalRequestItem = {
  id: string;
  status: ApprovalRequestStatus;
  comments: string | null;
  actionedAt: string | null;
  sequence: number;
  createdAt: string;
  approver: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  expense: ExpenseListItem;
};

export type ApprovalRuleItem = {
  id: string;
  name: string;
  description: string | null;
  isManagerApprover: boolean;
  isSequential: boolean;
  minimumApprovalPercentage: number | null;
  createdAt: string;
  approvers: Array<{
    id: string;
    approverId: string;
    sequence: number;
    isRequired: boolean;
    approver: {
      id: string;
      name: string;
      email: string;
      role: UserRole;
    };
  }>;
};

export type CompanyUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  managerId: string | null;
  managerName: string | null;
  createdAt: string;
};

export type DashboardSummary = {
  draft: { count: number; total: number };
  submitted: { count: number; total: number };
  approved: { count: number; total: number };
  rejected: { count: number; total: number };
  waitingApproval?: { count: number; total: number };
  toSubmit?: { count: number; total: number };
  approvedThisMonth?: { count: number; total: number };
};

export type CurrencyPreview = {
  convertedAmount: number;
  exchangeRate: number;
  source: "identity" | "live" | "cache" | "stale-cache" | "fallback";
  warning: string | null;
};

export type OcrExtractionResult = {
  success: boolean;
  confidence: number;
  message: string;
  extractedFieldCount: number;
  fields: {
    amount?: number;
    currency?: string;
    date?: string;
    category?: ExpenseCategory;
  };
  receiptUrl: string | null;
};

export type ApiErrorResponse = {
  message: string;
  fieldErrors?: Record<string, string[]>;
};

export type NotificationItem = {
  id: string;
  title: string;
  message: string;
  link: string | null;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
};
