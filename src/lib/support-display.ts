const STATUS_ALIASES: Record<string, string> = {
  pending: "open",
  assigned: "in_progress",
};

const PRIORITY_ALIASES: Record<string, string> = {
  medium: "normal",
  critical: "urgent",
};

export const SUPPORT_STATUS_LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "In progress",
  waiting: "Waiting on requester",
  resolved: "Resolved",
  closed: "Closed",
  pending: "Open",
  assigned: "In progress",
};

export const SUPPORT_PRIORITY_LABELS: Record<string, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
  urgent: "Urgent",
  medium: "Normal",
  critical: "Urgent",
};

export const SUPPORT_CATEGORY_LABELS: Record<string, string> = {
  general: "General",
  listing: "Listing",
  payment: "Payment",
  account: "Account",
  verification: "Verification",
  appeal: "Appeal",
  technical: "Technical",
};

export function normalizeSupportStatus(status: string): string {
  return STATUS_ALIASES[status] ?? status;
}

export function normalizeSupportPriority(priority: string): string {
  return PRIORITY_ALIASES[priority] ?? priority;
}

export function supportStatusLabel(status: string): string {
  const normalized = normalizeSupportStatus(status);
  return SUPPORT_STATUS_LABELS[normalized] ?? normalized.replaceAll("_", " ");
}

export function supportPriorityLabel(priority: string): string {
  const normalized = normalizeSupportPriority(priority);
  return (
    SUPPORT_PRIORITY_LABELS[normalized] ?? normalized.replaceAll("_", " ")
  );
}

export function supportCategoryLabel(category: string): string {
  return SUPPORT_CATEGORY_LABELS[category] ?? category.replaceAll("_", " ");
}
