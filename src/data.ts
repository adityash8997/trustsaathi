import type { AppSettings, AuditEvent, Invoice } from './types';

const now = '2026-12-31T08:30:00+05:30';

export const defaultSettings: AppSettings = {
  organizationName: 'TrustLayer Demo',
  reviewerName: 'Finance Manager',
  defaultCurrency: 'INR',
  approvalThreshold: 100000,
};

const baseFields = (
  vendor: string,
  number: string,
  date: string,
  due: string,
  subtotal: number,
  gst: number,
  total: number,
) => [
  { key: 'vendor', label: 'Vendor Name', value: vendor, originalValue: vendor, confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Synthetic invoice preview, Page 1', editable: true },
  { key: 'invoiceNumber', label: 'Invoice Number', value: number, originalValue: number, confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Synthetic invoice preview, Page 1', editable: true },
  { key: 'invoiceDate', label: 'Invoice Date', value: date, originalValue: date, confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Synthetic invoice preview, Page 1', editable: true },
  { key: 'dueDate', label: 'Due Date', value: due, originalValue: due, confidence: 'High Confidence' as const, verification: 'Pending' as const, source: 'Synthetic invoice preview, Page 1', editable: true },
  { key: 'supplierGstin', label: 'Supplier GSTIN', value: '29ABCDE1234F1Z5', originalValue: '29ABCDE1234F1Z5', confidence: 'High Confidence' as const, verification: 'Pending' as const, source: 'Synthetic invoice header, Page 1', editable: true },
  { key: 'recipientGstin', label: 'Recipient GSTIN', value: '29AAACT0001A1Z8', originalValue: '29AAACT0001A1Z8', confidence: 'High Confidence' as const, verification: 'Pending' as const, source: 'Synthetic invoice billing block, Page 1', editable: true },
  { key: 'description', label: 'Line-item Description', value: 'Office supplies and services', originalValue: 'Office supplies and services', confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Synthetic invoice line items, Page 1', editable: true },
  { key: 'hsn', label: 'HSN/SAC', value: '9983', originalValue: '9983', confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Synthetic invoice line items, Page 1', editable: true },
  { key: 'quantity', label: 'Quantity', value: '50', originalValue: '50', confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Synthetic invoice line items, Page 1', editable: true },
  { key: 'unitPrice', label: 'Unit Price', value: String(subtotal / 50), originalValue: String(subtotal / 50), confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Synthetic invoice line items, Page 1', editable: true },
  { key: 'subtotal', label: 'Subtotal', value: String(subtotal), originalValue: String(subtotal), confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Synthetic invoice totals, Page 1', editable: true },
  { key: 'cgst', label: 'CGST', value: String(gst / 2), originalValue: String(gst / 2), confidence: 'High Confidence' as const, verification: 'Pending' as const, source: 'Synthetic invoice tax summary, Page 1', editable: true },
  { key: 'sgst', label: 'SGST', value: String(gst / 2), originalValue: String(gst / 2), confidence: 'High Confidence' as const, verification: 'Pending' as const, source: 'Synthetic invoice tax summary, Page 1', editable: true },
  { key: 'igst', label: 'IGST', value: '', originalValue: '', confidence: 'Needs Review' as const, verification: 'Pending' as const, source: 'Not applicable for the synthetic intra-state sample', editable: true },
  { key: 'gst', label: 'GST', value: String(gst), originalValue: String(gst), confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Synthetic invoice tax summary, Page 1', editable: true },
  { key: 'total', label: 'Total Amount', value: String(total), originalValue: String(total), confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Synthetic invoice tax summary, Page 1', editable: true },
  { key: 'currency', label: 'Currency', value: 'INR', originalValue: 'INR', confidence: 'High Confidence' as const, verification: 'Verified' as const, source: 'Synthetic invoice footer, Page 1', editable: true },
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
      f.key === 'total' ? { ...f, value: '', originalValue: '', confidence: 'Unreadable' as const, verification: 'Unreadable' as const, source: 'Synthetic invoice preview, Page 1 — simulated unreadable region' } :
      f.key === 'invoiceNumber' ? { ...f, confidence: 'Needs Review' as const, verification: 'Pending' as const } : f),
    exceptions: [],
    recommendation: 'Hold for review until the unreadable amount is confirmed.', recommendationHeld: true, approvalState: 'Not Required', activityAt: '2026-12-31T07:48:00+05:30',
  },
  {
    id: 'INV-1003', vendorName: 'MGM', invoiceNumber: 'MGM-3321', invoiceDate: '2026-12-22', dueDate: '2027-01-05',
    total: 29500, status: 'Conflict Detected', extractionStatus: 'Extracted', scenario: 'Conflict',
    sourceDocument: 'MGM-3321.pdf', fields: baseFields('MGM', 'MGM-3321', '22 Dec 2026', '5 Jan 2027', 25000, 4500, 29500).map((f) =>
      f.key === 'quantity' ? { ...f, value: '100', originalValue: '100', verification: 'Conflict' as const }
        : f.key === 'unitPrice' ? { ...f, value: '250', originalValue: '250' } : f),
    purchaseOrder: { id: 'PO-550', vendorName: 'MGM', currency: 'INR', total: 24500, lines: [{ description: 'Office supplies and services', quantity: 80, unitPrice: 250 }] },
    exceptions: [],
    recommendation: 'Hold this invoice for review. Do not approve while the discrepancy is unresolved.', recommendationHeld: true, approvalState: 'Pending Approval', activityAt: '2026-12-31T07:12:00+05:30',
  },
  {
    id: 'INV-1004', vendorName: 'Urban Company', invoiceNumber: 'UC-9044', invoiceDate: '2026-12-21', dueDate: '2027-01-04',
    total: 22800, status: 'Awaiting Approval', extractionStatus: 'Extracted', scenario: 'Human Override',
    sourceDocument: 'UC-9044.pdf', fields: baseFields('Urban Company', 'UC-9044', '21 Dec 2026', '4 Jan 2027', 19322, 3478, 22800),
    purchaseOrder: { id: 'PO-9044', vendorName: 'UrbanClap Services', currency: 'INR', total: 22800, lines: [{ description: 'Field services', quantity: 50, unitPrice: 386.44 }] },
    exceptions: [],
    recommendation: 'Hold for review because of an unusual vendor name.', recommendationHeld: true, approvalState: 'Pending Approval', activityAt: '2026-12-31T06:55:00+05:30',
  },
  {
    id: 'INV-1005', vendorName: 'Tata Consultancy Services', invoiceNumber: 'TCS-22890', invoiceDate: '2026-12-20', dueDate: '2027-01-19',
    total: 175000, status: 'Awaiting Approval', extractionStatus: 'Extracted', scenario: 'High Value',
    sourceDocument: 'TCS-22890.pdf', fields: baseFields('Tata Consultancy Services', 'TCS-22890', '20 Dec 2026', '19 Jan 2027', 148305, 26695, 175000),
    exceptions: [],
    recommendation: 'Verify this amount against the configured human-approval threshold before advancing. No payment is initiated.', recommendationHeld: true, approvalState: 'Pending Approval', activityAt: '2026-12-31T06:20:00+05:30',
  },
  {
    id: 'INV-1006', vendorName: 'Swiggy', invoiceNumber: 'SWG-7845', invoiceDate: '2026-12-25', dueDate: '2027-01-08',
    total: 14387, status: 'Needs Review', extractionStatus: 'Extracted', scenario: 'Duplicate Candidate',
    sourceDocument: 'SWG-7845-copy.pdf', fields: baseFields('Swiggy', 'SWG-7845', '25 Dec 2026', '8 Jan 2027', 12480, 1907, 14387),
    exceptions: [],
    recommendation: 'Potential duplicate: compare this invoice with INV-1001 before approval.', recommendationHeld: true, approvalState: 'Pending Approval', activityAt: '2026-12-31T05:40:00+05:30',
  },
  {
    id: 'INV-1007', vendorName: 'MGM Services', invoiceNumber: 'MGM-9910', invoiceDate: '2026-12-19', dueDate: '',
    total: 5900, status: 'Needs Review', extractionStatus: 'Needs Review', scenario: 'Missing Data',
    sourceDocument: 'MGM-9910-scan.jpg', fields: baseFields('MGM Services', 'MGM-9910', '19 Dec 2026', '', 5000, 900, 5900).map(field =>
      field.key === 'dueDate' || field.key === 'supplierGstin'
        ? { ...field, value: '', originalValue: '', confidence: 'Needs Review' as const, verification: 'Pending' as const }
        : field),
    exceptions: [],
    recommendation: 'Hold for review because required supplier and due-date details are missing.', recommendationHeld: true, approvalState: 'Not Required', activityAt: '2026-12-31T05:10:00+05:30',
  },
  {
    id: 'INV-1008', vendorName: 'Urban Company', invoiceNumber: 'UC-SLOW-008', invoiceDate: '2026-12-18', dueDate: '2027-01-18',
    total: 11800, status: 'Needs Review', extractionStatus: 'Needs Review', scenario: 'Slow Processing',
    sourceDocument: 'UC-SLOW-008.pdf', fields: baseFields('Urban Company', 'UC-SLOW-008', '18 Dec 2026', '18 Jan 2027', 10000, 1800, 11800),
    exceptions: [],
    recommendation: 'This scenario is available for the simulated long-processing retry workflow.', recommendationHeld: true, approvalState: 'Not Required', activityAt: '2026-12-31T04:30:00+05:30',
  },
];

export const seedAuditEvents: AuditEvent[] = [];
