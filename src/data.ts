import type { AuditEvent, Invoice } from './types';

const now = '2026-12-31T08:30:00+05:30';

const baseFields = (
  vendor: string,
  number: string,
  date: string,
  due: string,
  subtotal: number,
  gst: number,
  total: number,
) => [
  { key: 'vendor', label: 'Vendor Name', value: vendor, originalValue: vendor, confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Invoice PDF, Page 1', editable: true },
  { key: 'invoiceNumber', label: 'Invoice Number', value: number, originalValue: number, confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Invoice PDF, Page 1', editable: true },
  { key: 'invoiceDate', label: 'Invoice Date', value: date, originalValue: date, confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Invoice PDF, Page 1', editable: true },
  { key: 'dueDate', label: 'Due Date', value: due, originalValue: due, confidence: 'High Confidence' as const, verification: 'Pending' as const, source: 'Invoice PDF, Page 1', editable: true },
  { key: 'supplierGstin', label: 'Supplier GSTIN', value: '29ABCDE1234F1Z5', originalValue: '29ABCDE1234F1Z5', confidence: 'High Confidence' as const, verification: 'Pending' as const, source: 'Invoice header, Page 1', editable: true },
  { key: 'recipientGstin', label: 'Recipient GSTIN', value: '29AAACT0001A1Z8', originalValue: '29AAACT0001A1Z8', confidence: 'High Confidence' as const, verification: 'Pending' as const, source: 'Invoice billing block, Page 1', editable: true },
  { key: 'description', label: 'Line-item Description', value: 'Office supplies and services', originalValue: 'Office supplies and services', confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Invoice table, Page 1', editable: true },
  { key: 'hsn', label: 'HSN/SAC', value: '9983', originalValue: '9983', confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Invoice table, Page 1', editable: true },
  { key: 'quantity', label: 'Quantity', value: '50', originalValue: '50', confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Invoice table, Page 1', editable: true },
  { key: 'unitPrice', label: 'Unit Price', value: String(subtotal / 50), originalValue: String(subtotal / 50), confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Invoice table, Page 1', editable: true },
  { key: 'subtotal', label: 'Subtotal', value: String(subtotal), originalValue: String(subtotal), confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Invoice table, Page 1', editable: true },
  { key: 'gst', label: 'GST', value: String(gst), originalValue: String(gst), confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Invoice tax summary, Page 1', editable: true },
  { key: 'total', label: 'Total Amount', value: String(total), originalValue: String(total), confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Invoice tax summary, Page 1', editable: true },
  { key: 'currency', label: 'Currency', value: 'INR', originalValue: 'INR', confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Invoice footer, Page 1', editable: true },
];

export const seedInvoices: Invoice[] = [
  {
    id: 'INV-1001', vendorName: 'Swiggy', invoiceNumber: 'SWG-7845', invoiceDate: '2026-12-24', dueDate: '2026-12-31',
    total: 14387, status: 'Awaiting Approval', extractionStatus: 'Extracted', scenario: 'High Confidence',
    sourceDocument: 'SWG-7845.pdf', fields: baseFields('Swiggy', 'SWG-7845', '24 Dec 2026', '31 Dec 2026', 12480, 1907, 14387),
    exceptions: [],
    recommendation: 'Values are internally consistent; a reviewer can proceed subject to approval policy.', recommendationHeld: false, approvalState: 'Pending Approval', activityAt: now,
  },
  {
    id: 'INV-1002', vendorName: 'Blinkit', invoiceNumber: 'BLK-1120', invoiceDate: '2026-12-23', dueDate: '2027-01-07',
    total: 8640, status: 'Needs Review', extractionStatus: 'Needs Review', scenario: 'Low Confidence',
    sourceDocument: 'BLK-1120.jpg', fields: baseFields('Blinkit', 'BLK-1120', '23 Dec 2026', '7 Jan 2027', 7322, 1318, 8640).map((f) =>
      f.key === 'total' ? { ...f, value: '', originalValue: '', confidence: 'Unreadable' as const, verification: 'Unreadable' as const, source: 'Invoice footer, Page 1 — unreadable region' } :
      f.key === 'invoiceNumber' ? { ...f, confidence: 'Needs Review' as const, verification: 'Pending' as const } : f),
    exceptions: [{ id: 'EX-2', invoiceId: 'INV-1002', type: 'Unreadable Field', severity: 'Critical', description: 'The total amount is partially unreadable. We have not guessed the missing digits. Please upload a clearer document or enter the amount manually.', sourceA: 'Invoice footer', sourceB: 'Unavailable', difference: 'Amount unresolved', status: 'Open', suggestedAction: 'Enter value manually' }],
    recommendation: 'Hold for review until the unreadable amount is confirmed.', recommendationHeld: true, approvalState: 'Not Required', activityAt: '2026-12-31T07:48:00+05:30',
  },
  {
    id: 'INV-1003', vendorName: 'MGM', invoiceNumber: 'MGM-3321', invoiceDate: '2026-12-22', dueDate: '2027-01-05',
    total: 29500, status: 'Conflict Detected', extractionStatus: 'Extracted', scenario: 'Conflict',
    sourceDocument: 'MGM-3321.pdf', fields: baseFields('MGM', 'MGM-3321', '22 Dec 2026', '5 Jan 2027', 25000, 4500, 29500).map((f) =>
      f.key === 'quantity' ? { ...f, value: '100', originalValue: '100', verification: 'Conflict' as const } : f),
    exceptions: [{ id: 'EX-3', invoiceId: 'INV-1003', type: 'Quantity Mismatch', severity: 'Critical', description: 'The invoice lists 100 units, while the purchase order lists 80 units. We cannot confirm which quantity is correct.', sourceA: 'Invoice quantity: 100 units', sourceB: 'Purchase order PO-550: 80 units', difference: '20 units; ₹5,000 at the stated unit price', status: 'Open', suggestedAction: 'Resolve with evidence' }],
    recommendation: 'Hold this invoice for review. Do not approve while the discrepancy is unresolved.', recommendationHeld: true, approvalState: 'Pending Approval', activityAt: '2026-12-31T07:12:00+05:30',
  },
  {
    id: 'INV-1004', vendorName: 'Urban Company', invoiceNumber: 'UC-9044', invoiceDate: '2026-12-21', dueDate: '2027-01-04',
    total: 22800, status: 'Awaiting Approval', extractionStatus: 'Extracted', scenario: 'Human Override',
    sourceDocument: 'UC-9044.pdf', fields: baseFields('Urban Company', 'UC-9044', '21 Dec 2026', '4 Jan 2027', 19322, 3478, 22800),
    exceptions: [{ id: 'EX-4', invoiceId: 'INV-1004', type: 'Vendor Mismatch', severity: 'Needs Review', description: 'The vendor alias differs from the approved vendor master, so final review is required.', sourceA: 'Invoice: Urban Company', sourceB: 'Vendor master: UrbanClap Services', difference: 'Vendor name alias', status: 'Open', suggestedAction: 'Verify vendor separately' }],
    recommendation: 'Hold for review because of an unusual vendor name.', recommendationHeld: true, approvalState: 'Pending Approval', activityAt: '2026-12-31T06:55:00+05:30',
  },
  {
    id: 'INV-1005', vendorName: 'Tata Consultancy Services', invoiceNumber: 'TCS-22890', invoiceDate: '2026-12-20', dueDate: '2027-01-19',
    total: 175000, status: 'Awaiting Approval', extractionStatus: 'Extracted', scenario: 'High Value',
    sourceDocument: 'TCS-22890.pdf', fields: baseFields('Tata Consultancy Services', 'TCS-22890', '20 Dec 2026', '19 Jan 2027', 148305, 26695, 175000),
    exceptions: [{ id: 'EX-5', invoiceId: 'INV-1005', type: 'Conflicting Approval Rule', severity: 'Critical', description: 'This invoice exceeds the configured demo approval threshold.', sourceA: 'Invoice total: ₹1,75,000', sourceB: 'Demo threshold: ₹1,00,000', difference: '₹75,000 above threshold', status: 'Open', suggestedAction: 'Approve for next stage with human confirmation' }],
    recommendation: 'Human approval required before this invoice can move to the next stage.', recommendationHeld: true, approvalState: 'Pending Approval', activityAt: '2026-12-31T06:20:00+05:30',
  },
];

export const seedAuditEvents: AuditEvent[] = seedInvoices.map((invoice, index) => ({
  id: `EVT-${100 + index}`,
  invoiceId: invoice.id,
  actor: 'TrustLayer AI',
  action: 'Invoice processed',
  previousValue: '',
  newValue: `${invoice.invoiceNumber} extracted`,
  reason: 'Deterministic demo extraction',
  timestamp: invoice.activityAt,
  evidence: invoice.sourceDocument,
}));
