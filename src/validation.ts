import type { AppSettings, AuditEvent, Invoice } from './types';
import { defaultSettings } from './data';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasStrings = (value: Record<string, unknown>, keys: string[]) =>
  keys.every(key => typeof value[key] === 'string');

function isPurchaseOrder(value: unknown): boolean {
  return isRecord(value) &&
    hasStrings(value, ['id', 'vendorName', 'currency']) &&
    typeof value.total === 'number' &&
    Number.isFinite(value.total) &&
    value.total >= 0 &&
    Array.isArray(value.lines) &&
    value.lines.every(line => isRecord(line) &&
      typeof line.description === 'string' &&
      typeof line.quantity === 'number' && Number.isFinite(line.quantity) && line.quantity >= 0 &&
      typeof line.unitPrice === 'number' && Number.isFinite(line.unitPrice) && line.unitPrice >= 0) &&
    (value.documentKey === undefined || typeof value.documentKey === 'string');
}

function isAppSettings(value: unknown): value is AppSettings {
  return isRecord(value) &&
    typeof value.organizationName === 'string' &&
    typeof value.reviewerName === 'string' &&
    ['INR','USD','EUR','GBP'].includes(String(value.defaultCurrency)) &&
    typeof value.approvalThreshold === 'number' &&
    Number.isFinite(value.approvalThreshold) &&
    value.approvalThreshold > 0;
}

function isInvoice(value: unknown): value is Invoice {
  if (!isRecord(value) || !hasStrings(value, ['id', 'vendorName', 'invoiceNumber', 'invoiceDate', 'dueDate', 'sourceDocument', 'recommendation', 'status', 'extractionStatus', 'scenario', 'approvalState', 'activityAt'])) return false;
  if (typeof value.total !== 'number' || !Number.isFinite(value.total) || value.total < 0 || !Array.isArray(value.fields) || !Array.isArray(value.exceptions)) return false;
  if (value.purchaseOrder !== undefined && !isPurchaseOrder(value.purchaseOrder)) return false;
  if (value.origin !== undefined && value.origin !== 'demo' && value.origin !== 'upload') return false;
  if (value.uploadFingerprint !== undefined && typeof value.uploadFingerprint !== 'string') return false;
  if (value.documentKey !== undefined && typeof value.documentKey !== 'string') return false;
  if (!['Processing','Needs Review','Conflict Detected','Awaiting Approval','Approved for Next Stage','Rejected','Resolved'].includes(String(value.status))) return false;
  if (!['Processing','Extracted','Needs Review'].includes(String(value.extractionStatus))) return false;
  if (!['High Confidence','Low Confidence','Conflict','Human Override','High Value','Duplicate Candidate','Missing Data','Slow Processing'].includes(String(value.scenario))) return false;
  if (!['Not Required','Pending Approval','Approved for Next Stage','Rejected'].includes(String(value.approvalState))) return false;
  const fieldsValid = value.fields.every(field => isRecord(field) &&
    hasStrings(field, ['key', 'label', 'value', 'originalValue', 'confidence', 'verification', 'source']) &&
    ['High Confidence','Needs Review','Unreadable'].includes(String(field.confidence)) &&
    ['Verified','Pending','Conflict','Unreadable'].includes(String(field.verification)) &&
    (field.editable === undefined || typeof field.editable === 'boolean'));
  const exceptionsValid = value.exceptions.every(exception => isRecord(exception) &&
    hasStrings(exception, ['id', 'invoiceId', 'type', 'severity', 'description', 'sourceA', 'sourceB', 'difference', 'status', 'suggestedAction']) &&
    ['Critical','Needs Review','Informational'].includes(String(exception.severity)) &&
    ['Open','Resolved','Clarification Requested'].includes(String(exception.status)) &&
    exception.invoiceId === value.id &&
    (exception.evidenceDocumentKey === undefined || typeof exception.evidenceDocumentKey === 'string'));
  return fieldsValid && exceptionsValid && typeof value.recommendationHeld === 'boolean';
}

function isAuditEvent(value: unknown): value is AuditEvent {
  return isRecord(value) && hasStrings(value, ['id', 'invoiceId', 'actor', 'action', 'previousValue', 'newValue', 'reason', 'timestamp', 'evidence']) &&
    (value.relatedExceptionId === undefined || typeof value.relatedExceptionId === 'string') &&
    (value.relatedApprovalId === undefined || typeof value.relatedApprovalId === 'string');
}

export function validateStoreData(value: unknown): { valid: true; data: { invoices: Invoice[]; auditEvents: AuditEvent[]; settings: AppSettings } } | { valid: false; message: string } {
  if (!isRecord(value)) return { valid: false, message: 'The JSON file must contain an object.' };
  if (!Array.isArray(value.invoices) || !Array.isArray(value.auditEvents)) {
    return { valid: false, message: 'The dataset must include invoices and auditEvents arrays.' };
  }
  if (!value.invoices.every(isInvoice)) return { valid: false, message: 'One or more invoices do not match the TrustLayer data schema.' };
  if (!value.auditEvents.every(isAuditEvent)) return { valid: false, message: 'One or more audit events do not match the TrustLayer data schema.' };
  const ids = value.invoices.map(invoice => invoice.id);
  if (new Set(ids).size !== ids.length) return { valid: false, message: 'Invoice IDs must be unique.' };
  const settings = value.settings === undefined ? defaultSettings : value.settings;
  if (!isAppSettings(settings)) {
    return { valid: false, message: 'Settings must include an organization, reviewer, supported currency and positive approval threshold.' };
  }
  return { valid: true, data: { invoices: value.invoices, auditEvents: value.auditEvents, settings } };
}
