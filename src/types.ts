export type InvoiceStatus =
  | 'Processing'
  | 'Needs Review'
  | 'Conflict Detected'
  | 'Awaiting Approval'
  | 'Approved for Next Stage'
  | 'Rejected'
  | 'Resolved';

export type Confidence = 'High Confidence' | 'Needs Review' | 'Unreadable';
export type VerificationStatus = 'Verified' | 'Pending' | 'Conflict' | 'Unreadable';
export type ExceptionSeverity = 'Critical' | 'Needs Review' | 'Informational';
export type ResolutionStatus = 'Open' | 'Resolved' | 'Clarification Requested';
export type DemoScenario = 'High Confidence' | 'Low Confidence' | 'Conflict' | 'Human Override' | 'High Value' | 'Duplicate Candidate' | 'Missing Data' | 'Slow Processing';

export interface AppSettings {
  organizationName: string;
  reviewerName: string;
  defaultCurrency: 'INR' | 'USD' | 'EUR' | 'GBP';
  approvalThreshold: number;
}

export interface ExtractedField {
  key: string;
  label: string;
  value: string;
  originalValue: string;
  confidence: Confidence;
  verification: VerificationStatus;
  source: string;
  editable?: boolean;
}

export interface InvoiceException {
  id: string;
  invoiceId: string;
  type: string;
  severity: ExceptionSeverity;
  description: string;
  sourceA: string;
  sourceB: string;
  difference: string;
  status: ResolutionStatus;
  suggestedAction: string;
  evidenceDocumentKey?: string;
}

export interface PurchaseOrderEvidence {
  id: string;
  vendorName: string;
  currency: string;
  total: number;
  lines: Array<{ description: string; quantity: number; unitPrice: number }>;
  documentKey?: string;
}

export interface Invoice {
  id: string;
  vendorName: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  total: number;
  status: InvoiceStatus;
  extractionStatus: 'Processing' | 'Extracted' | 'Needs Review';
  scenario: DemoScenario;
  sourceDocument: string;
  purchaseOrder?: PurchaseOrderEvidence;
  origin?: 'demo' | 'upload';
  uploadFingerprint?: string;
  documentKey?: string;
  fields: ExtractedField[];
  exceptions: InvoiceException[];
  recommendation: string;
  recommendationHeld: boolean;
  approvalState: 'Not Required' | 'Pending Approval' | 'Approved for Next Stage' | 'Rejected';
  activityAt: string;
}

export interface AuditEvent {
  id: string;
  invoiceId: string;
  actor: string;
  action: string;
  previousValue: string;
  newValue: string;
  reason: string;
  timestamp: string;
  evidence: string;
  relatedExceptionId?: string;
  relatedApprovalId?: string;
}
