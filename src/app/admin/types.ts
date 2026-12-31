export type AdminKpis = {
  users: number;
  landlords: number;
  activeListings: number;
  pendingListings: number;
  openReports: number;
  pendingVerification: number;
  openTickets: number;
  pendingRefunds: number;
  failedPayments: number;
  openIncidents: number;
  openInvestigations: number;
  revenueToday: number;
};

export type UserRow = {
  id: string;
  phoneNumber: string;
  fullName: string | null;
  email: string | null;
  status: string;
  roles: string[];
  adminNotes: string | null;
  listingCount: number;
  createdAt: string;
};

export type LandlordRow = {
  organizationId: string;
  name: string;
  ownerName: string | null;
  ownerPhone: string;
  ownerUserId: string;
  status: string;
  listingCount: number;
  verifiedCount: number;
  createdAt: string;
};

export type ListingRow = {
  id: string;
  title: string;
  neighborhood: string;
  status: string;
  propertyType: string;
  rentRwf: number;
  accommodationMode?: string;
  nightlyRateRwf?: number | null;
  landlordName: string;
  landlordPhone: string;
  landlordUserId: string | null;
  organizationId: string | null;
  isFeatured: boolean;
  flagged: boolean;
  flagReason: string | null;
  viewCount: number;
  moderationNote: string | null;
  propertyVerifiedAt: string | null;
  identityVerifiedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
};

export type ReportRow = {
  id: string;
  listingId: string;
  listingTitle: string;
  listingStatus: string;
  seekerPhone: string;
  reason: string;
  adminStatus: string;
  createdAt: string;
};

export type ModerationRow = {
  id: string;
  listingId: string;
  listingTitle: string;
  status: string;
  reason: string | null;
  notes: string | null;
  assignedName: string | null;
  createdAt: string;
};

export type VerificationRow = {
  id: string;
  listingId: string | null;
  listingTitle: string | null;
  subjectType: string;
  status: string;
  assignedName: string | null;
  evidenceSummary: string | null;
  decisionReason: string | null;
  createdAt: string;
};

export type SupportRow = {
  id: string;
  ticketNumber: string;
  requesterPhone: string;
  category: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  assignedName: string | null;
  listingTitle: string | null;
  slaDueAt: string | null;
  createdAt: string;
};

export type PaymentRow = {
  id: string;
  seekerPhone: string;
  listingTitle: string;
  amountRwf: number;
  paymentMethod: string;
  gatewayReference: string | null;
  status: string;
  providerStatus: string | null;
  createdAt: string;
};

export type BillingTxRow = {
  id: string;
  reference: string;
  seekerPhone: string | null;
  organizationId: string | null;
  productKey: string | null;
  purpose: string;
  status: string;
  amountRwf: number;
  paymentMethod: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type RefundRow = {
  id: string;
  requesterPhone: string;
  listingTitle: string | null;
  amountRwf: number;
  reason: string;
  status: string;
  assignedName: string | null;
  decisionReason: string | null;
  createdAt: string;
};

export type StaffScopeRow = {
  level: string;
  provinceCode: number | null;
  provinceName: string | null;
  districtCode: number | null;
  districtName: string | null;
};

export type StaffRow = {
  id: string;
  name: string;
  identifier: string;
  role: string;
  adminLevel: string;
  department: string | null;
  isActive: boolean;
  invitationStatus: string;
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  customRoleId: string | null;
  customRoleName: string | null;
  scopes: StaffScopeRow[];
  createdAt: string;
};

export type RoleRow = {
  id: string;
  name: string;
  description: string | null;
  baseRole: string;
  permissions: string;
  isActive: boolean;
};

export type AuditRow = {
  id: string;
  actor: string;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  result: string;
  reason: string | null;
  metadata: string | null;
  scopeProvince: number | null;
  scopeDistrict: number | null;
  createdAt: string;
};

export type LocationRow = {
  provinces: { code: number; name: string }[];
  districts: { code: number; name: string; provinceCode: number }[];
  sectorCount: number;
  cellCount: number;
  villageCount: number;
};

export type LocationCorrectionRow = {
  id: string;
  locationLevel: string;
  locationCode: string;
  currentName: string | null;
  proposedName: string;
  note: string;
  status: string;
  createdAt: string;
};

export type SettingRow = {
  key: string;
  value: string;
  description: string | null;
  category: string;
};

export type PricingRow = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  category: string;
  kind: string;
  billingInterval: string | null;
  currency: string;
  unitAmountMinor: number;
  isQuoteBased: boolean;
  startingAt: boolean;
  active: boolean;
  displayOrder: number;
  deliverables: string[];
  exclusions: string[];
  entitlements: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type FlagRow = {
  key: string;
  name: string;
  description: string | null;
  enabled: boolean;
  rolloutPct: number;
};

export type AnnouncementRow = {
  id: string;
  title: string;
  body: string;
  audience: string;
  channel: string;
  status: string;
  scheduledAt: string | null;
  sentAt: string | null;
  createdAt: string;
};

export type TemplateRow = {
  key: string;
  name: string;
  channel: string;
  subject: string | null;
  body: string;
  isActive: boolean;
};

export type IncidentRow = {
  id: string;
  title: string;
  description: string;
  severity: string;
  status: string;
  affectedArea: string | null;
  assignedName: string | null;
  createdAt: string;
};

export type SystemErrorRow = {
  id: string;
  fingerprint: string;
  actorType: "admin" | "user" | "guest" | "system";
  title: string;
  category: string;
  severity: "critical" | "high" | "medium" | "low";
  whatHappened: string;
  whyItHappened: string;
  whereItHappened: string;
  howToResolve: string;
  actorContext: Record<string, unknown>;
  technicalDetails: Record<string, unknown>;
  occurrenceCount: number;
  affectedUsersCount: number;
  status: "open" | "investigating" | "resolved" | "ignored";
  wasRegression: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
};

export type InvestigationRow = {
  id: string;
  caseNumber: string;
  subjectType: string;
  subjectId: string | null;
  listingTitle: string | null;
  category: string;
  priority: string;
  status: string;
  summary: string;
  assignedName: string | null;
  resolution: string | null;
  createdAt: string;
};

export type NotificationRow = {
  id: string;
  type: string;
  title: string;
  body: string;
  phoneNumber: string | null;
  readAt: string | null;
  createdAt: string;
};

export type DemandRow = {
  name: string;
  searches: number;
  zeroResults: number;
  avgResults: number;
};

export type StaffOption = {
  id: string;
  name: string;
  role: string;
};

export type AdminData = {
  generatedAt: string;
  member: {
    name: string;
    role: string;
    label: string;
    adminLevel: string;
    isBootstrap: boolean;
    mfaEnabled: boolean;
  };
  permissions: string[];
  kpis: AdminKpis;
  users: UserRow[];
  landlords: LandlordRow[];
  listings: ListingRow[];
  reports: ReportRow[];
  moderation: ModerationRow[];
  verification: VerificationRow[];
  support: SupportRow[];
  payments: PaymentRow[];
  billingTransactions: BillingTxRow[];
  refunds: RefundRow[];
  staff: StaffRow[];
  roles: RoleRow[];
  audit: AuditRow[];
  locationCorrections: LocationCorrectionRow[];
  locations: LocationRow;
  settings: SettingRow[];
  pricingProducts: PricingRow[];
  flags: FlagRow[];
  announcements: AnnouncementRow[];
  templates: TemplateRow[];
  incidents: IncidentRow[];
  investigations: InvestigationRow[];
  systemErrors: SystemErrorRow[];
  systemErrorSummary: {
    status: "healthy" | "degraded" | "critical";
    activeIssues: number;
    adminControlErrors: number;
    userFriction: number;
    affectedUsers24h: number;
  };
  notifications: NotificationRow[];
  demand: { districts: DemandRow[]; sectors: DemandRow[] };
  staffOptions: StaffOption[];
  roleCatalog: { value: string; label: string; group: string }[];
  permissionCatalog: { value: string; label: string; group: string }[];
  staffRoles: { value: string; label: string; department: string }[];
  adminLevels: { value: string; label: string }[];
};


