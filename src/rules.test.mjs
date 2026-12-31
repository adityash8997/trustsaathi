import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyPurchaseOrderQuantity,
  calculateAverageApprovalMinutes,
  calculateInvoiceTotals,
  getDuplicateCandidates,
  isInvoiceApprovalBlocked,
  validateInvoiceRules,
} from './rules.ts';

const settings = {
  organizationName: 'Test',
  reviewerName: 'Reviewer',
  defaultCurrency: 'INR',
  approvalThreshold: 100000,
};

function invoice(overrides = {}) {
  const fields = [
    ['vendor', 'Swiggy'],
    ['invoiceNumber', 'SWG-1'],
    ['invoiceDate', '2026-12-24'],
    ['dueDate', '2027-01-05'],
    ['supplierGstin', '29ABCDE1234F1Z5'],
    ['total', '14387'],
    ['currency', 'INR'],
    ['quantity', '50'],
    ['unitPrice', '249.6'],
    ['subtotal', '12480'],
    ['gst', '1907'],
  ].map(([key, value]) => ({ key, label: key, value, confidence: 'High Confidence', verification: 'Verified', source: 'Page 1', originalValue: value }));
  return {
    id: 'INV-1',
    vendorName: 'Swiggy',
    invoiceNumber: 'SWG-1',
    invoiceDate: '2026-12-24',
    dueDate: '2027-01-05',
    total: 14387,
    status: 'Awaiting Approval',
    extractionStatus: 'Extracted',
    scenario: 'High Confidence',
    sourceDocument: 'invoice.pdf',
    fields,
    exceptions: [],
    recommendation: 'Proceed',
    recommendationHeld: false,
    approvalState: 'Pending Approval',
    activityAt: '2026-12-31T10:00:00.000Z',
    ...overrides,
  };
}

test('calculates subtotal, combined GST and total deterministically', () => {
  assert.deepEqual(calculateInvoiceTotals(3, 100, { cgst: 9, sgst: 9 }), { subtotal: 300, tax: 18, total: 318 });
  assert.deepEqual(calculateInvoiceTotals(2, 100, { gst: 36 }), { subtotal: 200, tax: 36, total: 236 });
});

test('finds same vendor invoice number despite formatting differences', () => {
  const original = invoice();
  const candidate = invoice({ id: 'INV-2', invoiceNumber: 'swg 1', vendorName: 'Different Name' });
  assert.deepEqual(getDuplicateCandidates(original, [original, candidate]).map(item => item.id), ['INV-2']);
});

test('flags the later duplicate record without polluting the original clean invoice', () => {
  const original = invoice({ id: 'INV-1', invoiceDate: '2026-12-24' });
  const later = invoice({ id: 'INV-2', invoiceDate: '2026-12-25' });
  const records = [original, later];
  assert.ok(!validateInvoiceRules(original, records, settings).some(exception => exception.type === 'Duplicate Invoice Candidate'));
  assert.ok(validateInvoiceRules(later, records, settings).some(exception => exception.type === 'Duplicate Invoice Candidate'));
});

test('uses corrected invoice fields for duplicate and purchase-order checks', () => {
  const original = invoice();
  const candidate = invoice({ id: 'INV-2', fields: invoice().fields.map(field =>
    field.key === 'invoiceNumber' ? { ...field, value: 'SWG-2' } : field) });
  assert.deepEqual(getDuplicateCandidates(original, [original, candidate]), []);

  const poConflict = invoice({
    fields: invoice().fields.map(field => field.key === 'vendor' ? { ...field, value: 'Corrected Vendor' } : field),
    purchaseOrder: { id: 'PO-1', vendorName: 'Swiggy', currency: 'INR', total: 14387, lines: [] },
  });
  assert.ok(validateInvoiceRules(poConflict, [poConflict], settings).some(exception => exception.type === 'Vendor Identity Mismatch'));
});

test('resolves a PO quantity only by recalculating totals from source-backed price and tax fields', () => {
  const conflicted = invoice({
    total: 29500,
    fields: invoice().fields.map(field =>
      field.key === 'quantity' ? { ...field, value: '100' }
        : field.key === 'unitPrice' ? { ...field, value: '250' }
          : field.key === 'subtotal' ? { ...field, value: '25000' }
            : field.key === 'gst' ? { ...field, value: '4500' }
              : field.key === 'total' ? { ...field, value: '29500' } : field),
    purchaseOrder: { id: 'PO-1', vendorName: 'Swiggy', currency: 'INR', total: 24500, lines: [{ description: 'Office supplies', quantity: 80, unitPrice: 250 }] },
  });
  const adjusted = applyPurchaseOrderQuantity(conflicted, 80);
  assert.equal(adjusted?.fields.find(field => field.key === 'quantity')?.value, '80');
  assert.equal(adjusted?.fields.find(field => field.key === 'subtotal')?.value, '20000');
  assert.equal(adjusted?.total, 24500);
  assert.ok(!validateInvoiceRules(adjusted, [adjusted], settings).some(exception => ['Quantity Mismatch', 'PO Amount Mismatch'].includes(exception.type)));
  assert.equal(applyPurchaseOrderQuantity(conflicted, Number.NaN), undefined);
});

test('flags missing information, arithmetic conflicts, invalid dates, duplicates and high-value approval', () => {
  const first = invoice({
    id: 'INV-3',
    total: 175000,
    invoiceDate: 'invalid-date',
    fields: invoice().fields
      .filter(field => field.key !== 'dueDate')
      .map(field => field.key === 'subtotal' ? { ...field, value: '12000' } : field),
  });
  const duplicate = invoice({ id: 'INV-2' });
  const exceptions = validateInvoiceRules(first, [first, duplicate], settings);
  const types = exceptions.map(exception => exception.type);
  assert.ok(types.includes('Missing Required Field'));
  assert.ok(types.includes('Subtotal Calculation Mismatch'));
  assert.ok(types.includes('Invalid Invoice Dates'));
  assert.ok(types.includes('Duplicate Invoice Candidate'));
  assert.ok(types.includes('High-Value Approval Required'));
});

test('flags invalid numeric values and uses configured currency and threshold', () => {
  const invalid = invoice({
    total: 175000,
    fields: invoice().fields.map(field => field.key === 'quantity' ? { ...field, value: 'many' } : field),
  });
  const detected = validateInvoiceRules(invalid, [invalid], settings);
  assert.ok(detected.some(exception => exception.type === 'Invalid Numeric Field'));
  assert.ok(detected.some(exception => exception.type === 'High-Value Approval Required'));

  const changedPolicy = { ...settings, defaultCurrency: 'USD', approvalThreshold: 200000 };
  const currencyReview = validateInvoiceRules(invoice(), [invoice()], changedPolicy);
  assert.ok(currencyReview.some(exception => exception.type === 'Currency Review Required'));
  assert.ok(!currencyReview.some(exception => exception.type === 'High-Value Approval Required'));
});

test('critical discrepancies and unresolved holds block while the threshold exception requires human approval', () => {
  const conflicted = invoice({ exceptions: [{ id: 'EX', type: 'Quantity Mismatch', severity: 'Critical', status: 'Open' }] });
  const highValue = invoice({ total: 175000, recommendationHeld: true, exceptions: [{ id: 'RULE', type: 'High-Value Approval Required', severity: 'Critical', status: 'Open' }] });
  const heldWithoutApprovalGate = invoice({ total: 175000, recommendationHeld: true });
  assert.equal(isInvoiceApprovalBlocked(conflicted), true);
  assert.equal(isInvoiceApprovalBlocked(highValue), false);
  assert.equal(isInvoiceApprovalBlocked(heldWithoutApprovalGate), true);
});

test('calculates average approval time only for matching request and decision events', () => {
  const events = [
    { invoiceId: 'INV-1', action: 'Approval requested', timestamp: '2026-12-31T10:00:00.000Z' },
    { invoiceId: 'INV-1', action: 'Invoice approved', timestamp: '2026-12-31T10:12:00.000Z' },
    { invoiceId: 'INV-2', action: 'Invoice rejected', timestamp: '2026-12-31T10:20:00.000Z' },
  ];
  assert.equal(calculateAverageApprovalMinutes(events), 12);
  assert.equal(calculateAverageApprovalMinutes([]), null);
});
