import type { AuditEvent, Invoice } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasStrings = (value: Record<string, unknown>, keys: string[]) =>
  keys.every(key => typeof value[key] === 'string');

function isInvoice(value: unknown): value is Invoice {
  if (!isRecord(value) || !hasStrings(value, ['id', 'vendorName', 'invoiceNumber', 'invoiceDate', 'dueDate', 'sourceDocument', 'recommendation', 'status', 'extractionStatus', 'scenario', 'approvalState', 'activityAt'])) return false;
  if (typeof value.total !== 'number' || !Array.isArray(value.fields) || !Array.isArray(value.exceptions)) return false;
  if (!['Processing','Needs Review','Conflict Detected','Awaiting Approval','Approved for Next Stage','Rejected','Resolved'].includes(String(value.status))) return false;
  if (!['Processing','Extracted','Needs Review'].includes(String(value.extractionStatus))) return false;
  if (!['High Confidence','Low Confidence','Conflict','Human Override','High Value'].includes(String(value.scenario))) return false;
  if (!['Not Required','Pending Approval','Approved for Next Stage','Rejected'].includes(String(value.approvalState))) return false;
  const fieldsValid = value.fields.every(field => isRecord(field) &&
    hasStrings(field, ['key', 'label', 'value', 'originalValue', 'confidence', 'verification', 'source']) &&
    ['High Confidence','Needs Review','Unreadable'].includes(String(field.confidence)) &&
    ['Verified','Pending','Conflict','Unreadable'].includes(String(field.verification)));
  const exceptionsValid = value.exceptions.every(exception => isRecord(exception) &&
    hasStrings(exception, ['id', 'invoiceId', 'type', 'severity', 'description', 'sourceA', 'sourceB', 'difference', 'status', 'suggestedAction']) &&
    ['Critical','Needs Review','Informational'].includes(String(exception.severity)) &&
    ['Open','Resolved','Clarification Requested'].includes(String(exception.status)));
  return fieldsValid && exceptionsValid && typeof value.recommendationHeld === 'boolean';
}

function isAuditEvent(value: unknown): value is AuditEvent {
  return isRecord(value) && hasStrings(value, ['id', 'invoiceId', 'actor', 'action', 'previousValue', 'newValue', 'reason', 'timestamp', 'evidence']);
}

export function validateStoreData(value: unknown): { valid: true; data: { invoices: Invoice[]; auditEvents: AuditEvent[] } } | { valid: false; message: string } {
  if (!isRecord(value)) return { valid: false, message: 'The JSON file must contain an object.' };
  if (!Array.isArray(value.invoices) || !Array.isArray(value.auditEvents)) {
    return { valid: false, message: 'The dataset must include invoices and auditEvents arrays.' };
  }
  if (!value.invoices.every(isInvoice)) return { valid: false, message: 'One or more invoices do not match the TrustLayer data schema.' };
  if (!value.auditEvents.every(isAuditEvent)) return { valid: false, message: 'One or more audit events do not match the TrustLayer data schema.' };
  const ids = value.invoices.map(invoice => invoice.id);
  if (new Set(ids).size !== ids.length) return { valid: false, message: 'Invoice IDs must be unique.' };
  return { valid: true, data: { invoices: value.invoices, auditEvents: value.auditEvents } };
}
