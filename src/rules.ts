import type { AppSettings, AuditEvent, ExtractedField, Invoice, InvoiceException } from './types.ts';

const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const fieldValue = (fields: ExtractedField[], key: string) => fields.find(field => field.key === key)?.value.trim() ?? '';
const normalize = (value: string) => value.trim().replace(/[^a-z0-9]/gi, '').toLowerCase();
const makeException = (
  invoice: Invoice,
  id: string,
  type: string,
  severity: InvoiceException['severity'],
  description: string,
  sourceA: string,
  sourceB: string,
  difference: string,
  suggestedAction: string,
): InvoiceException => ({
  id, invoiceId: invoice.id, type, severity, description, sourceA, sourceB, difference,
  status: 'Open', suggestedAction,
});

export function calculateInvoiceTotals(
  quantity: number,
  unitPrice: number,
  taxes: { cgst?: number; sgst?: number; igst?: number; gst?: number } = {},
) {
  const subtotal = roundMoney(quantity * unitPrice);
  const tax = roundMoney(taxes.cgst ?? 0) + roundMoney(taxes.sgst ?? 0) + roundMoney(taxes.igst ?? 0)
    + (taxes.cgst === undefined && taxes.sgst === undefined && taxes.igst === undefined ? roundMoney(taxes.gst ?? 0) : 0);
  return { subtotal, tax: roundMoney(tax), total: roundMoney(subtotal + tax) };
}

export function applyPurchaseOrderQuantity(invoice: Invoice, quantity: number): Invoice | undefined {
  if (!Number.isFinite(quantity) || quantity <= 0) return undefined;
  if (!invoice.fields.some(field => field.key === 'quantity')) return undefined;
  const unitPrice = Number(invoice.fields.find(field => field.key === 'unitPrice')?.value);
  if (!Number.isFinite(unitPrice) || unitPrice < 0) return undefined;
  const fields = invoice.fields.map(field => field.key === 'quantity'
    ? { ...field, value: String(quantity), verification: 'Verified' as const }
    : field);
  const value = (key: string) => Number(fields.find(field => field.key === key)?.value ?? 0);
  const subtotal = roundMoney(quantity * unitPrice);
  const components = ['cgst', 'sgst', 'igst'].map(key => fields.find(field => field.key === key)?.value.trim() ?? '');
  const taxValues = components.filter(Boolean).map(Number);
  const tax = taxValues.length
    ? roundMoney(taxValues.reduce((sum, component) => sum + component, 0))
    : value('gst');
  if (!Number.isFinite(tax) || tax < 0) return undefined;
  const total = roundMoney(subtotal + tax);
  return {
    ...invoice,
    fields: fields.map(field => field.key === 'subtotal' ? { ...field, value: String(subtotal) }
      : field.key === 'gst' ? { ...field, value: String(tax) }
        : field.key === 'total' ? { ...field, value: String(total) } : field),
    total,
    status: 'Needs Review',
  };
}

export function getDuplicateCandidates(invoice: Invoice, invoices: Invoice[]) {
  const invoiceNumber = normalize(fieldValue(invoice.fields, 'invoiceNumber') || invoice.invoiceNumber);
  const supplierGstin = normalize(fieldValue(invoice.fields, 'supplierGstin'));
  const vendor = fieldValue(invoice.fields, 'vendor') || invoice.vendorName;
  if (!invoiceNumber) return [];
  return invoices.filter(candidate => {
    const candidateInvoiceNumber = fieldValue(candidate.fields, 'invoiceNumber') || candidate.invoiceNumber;
    const candidateVendor = fieldValue(candidate.fields, 'vendor') || candidate.vendorName;
    if (candidate.id === invoice.id || normalize(candidateInvoiceNumber) !== invoiceNumber) return false;
    const candidateGstin = normalize(fieldValue(candidate.fields, 'supplierGstin'));
    return supplierGstin && candidateGstin
      ? supplierGstin === candidateGstin
      : normalize(candidateVendor) === normalize(vendor);
  });
}

export function validateInvoiceRules(invoice: Invoice, invoices: Invoice[], settings: AppSettings): InvoiceException[] {
  const found: InvoiceException[] = [];
  const requiredFields: Array<[string, string]> = [
    ['vendor', 'Vendor name'], ['invoiceNumber', 'Invoice number'], ['invoiceDate', 'Invoice date'],
    ['dueDate', 'Due date'], ['supplierGstin', 'Supplier GSTIN'], ['total', 'Total amount'], ['currency', 'Currency'],
  ];
  for (const [key, label] of requiredFields) {
    const value = fieldValue(invoice.fields, key);
    if (!value || value.toLowerCase() === 'unreadable') {
      found.push(makeException(invoice, `RULE-MISSING-${key}`, 'Missing Required Field', 'Critical',
        `${label} is required but is missing or unreadable. The invoice must remain under review until a person verifies this value.`,
        `${label}: ${value || 'missing'}`, 'Required invoice information', 'Required value unavailable', 'Enter and verify the missing field'));
    }
  }

  for (const field of invoice.fields) {
    if (field.confidence !== 'Unreadable' && field.verification !== 'Unreadable') continue;
    const id = `RULE-UNREADABLE-${field.key}`;
    if (found.some(exception => exception.id === id)) continue;
    found.push(makeException(invoice, id, 'Unreadable Field', 'Critical',
      `${field.label} could not be read reliably. No value has been guessed.`,
      `${field.label}: ${field.value || 'unreadable'}`, field.source, 'Manual verification required', 'Review the source and enter the value'));
  }

  const quantity = Number(fieldValue(invoice.fields, 'quantity'));
  const unitPrice = Number(fieldValue(invoice.fields, 'unitPrice'));
  const subtotal = Number(fieldValue(invoice.fields, 'subtotal'));
  const gst = Number(fieldValue(invoice.fields, 'gst'));
  const total = Number(fieldValue(invoice.fields, 'total'));
  const currency = fieldValue(invoice.fields, 'currency');
  const numericFields = [
    ['quantity', 'Quantity'],
    ['unitPrice', 'Unit price'],
    ['subtotal', 'Subtotal'],
    ['cgst', 'CGST'],
    ['sgst', 'SGST'],
    ['igst', 'IGST'],
    ['gst', 'GST'],
    ['total', 'Total amount'],
  ] as const;
  for (const [key, label] of numericFields) {
    const value = fieldValue(invoice.fields, key);
    if (!value) continue;
    const parsed = Number(value);
    const mustBePositive = key === 'quantity' || key === 'total';
    if (!Number.isFinite(parsed) || parsed < 0 || (mustBePositive && parsed === 0)) {
      found.push(makeException(invoice, `RULE-NUMERIC-${key}`, 'Invalid Numeric Field', 'Critical',
        `${label} must be a valid ${mustBePositive ? 'positive' : 'non-negative'} number.` ,
        `${label}: ${value}`, 'Numeric invoice field', 'Invalid numeric value', 'Correct the field using source evidence'));
    }
  }
  if ([quantity, unitPrice, subtotal].every(Number.isFinite) && quantity > 0 && unitPrice >= 0 && subtotal >= 0) {
    const calculatedSubtotal = roundMoney(quantity * unitPrice);
    if (Math.abs(calculatedSubtotal - subtotal) > 0.01) {
      found.push(makeException(invoice, 'RULE-ARITHMETIC-SUBTOTAL', 'Subtotal Calculation Mismatch', 'Critical',
        'Quantity multiplied by unit price does not equal the extracted subtotal.',
        `Quantity × unit price: ${calculatedSubtotal}`, `Extracted subtotal: ${subtotal}`,
        `Difference: ${roundMoney(calculatedSubtotal - subtotal)}`, 'Review line-item arithmetic'));
    }
  }
  if (Number.isFinite(subtotal) && Number.isFinite(gst) && Number.isFinite(total) && subtotal >= 0 && gst >= 0 && total > 0) {
    const calculatedTotal = roundMoney(subtotal + gst);
    if (Math.abs(calculatedTotal - total) > 0.01) {
      found.push(makeException(invoice, 'RULE-ARITHMETIC-TOTAL', 'Invoice Total Mismatch', 'Critical',
        'Subtotal plus tax does not equal the extracted invoice total.',
        `Subtotal + tax: ${calculatedTotal}`, `Extracted total: ${total}`,
        `Difference: ${roundMoney(calculatedTotal - total)}`, 'Verify tax and total against the invoice'));
    }
  }

  const cgst = fieldValue(invoice.fields, 'cgst');
  const sgst = fieldValue(invoice.fields, 'sgst');
  const igst = fieldValue(invoice.fields, 'igst');
  if (fieldValue(invoice.fields, 'gst') && [cgst, sgst, igst].some(Boolean)) {
    const componentTotal = roundMoney(Number(cgst || 0) + Number(sgst || 0) + Number(igst || 0));
    if (Number.isFinite(componentTotal) && Number.isFinite(gst) && Math.abs(componentTotal - gst) > 0.01) {
      found.push(makeException(invoice, 'RULE-TAX-COMPONENTS', 'Tax Calculation Mismatch', 'Critical',
        'The CGST, SGST and IGST components do not equal the extracted GST total.',
        `Tax components: ${componentTotal}`, `Extracted GST total: ${gst}`,
        `Difference: ${roundMoney(componentTotal - gst)}`, 'Reconcile tax fields against the invoice tax summary'));
    }
  }

  if (invoice.purchaseOrder) {
    const purchaseOrder = invoice.purchaseOrder;
    const invoiceVendor = fieldValue(invoice.fields, 'vendor') || invoice.vendorName;
    if (normalize(invoiceVendor) !== normalize(purchaseOrder.vendorName)) {
      found.push(makeException(invoice, 'RULE-PO-VENDOR-MISMATCH', 'Vendor Identity Mismatch', 'Critical',
        'The invoice vendor name differs from the supporting purchase order vendor.',
        `Invoice vendor: ${invoiceVendor}`, `Purchase order ${purchaseOrder.id}: ${purchaseOrder.vendorName}`,
        'Vendor identity differs', 'Verify the supplier identity with an authorised reviewer'));
    }
    if (purchaseOrder.currency !== currency) {
      found.push(makeException(invoice, 'RULE-PO-CURRENCY-MISMATCH', 'PO Currency Mismatch', 'Critical',
        'Invoice and purchase order currency values do not match.',
        `Invoice currency: ${currency || 'missing'}`, `Purchase order currency: ${purchaseOrder.currency}`,
        'Currency mismatch', 'Review both source documents'));
    }
    const purchaseOrderQuantity = purchaseOrder.lines[0]?.quantity;
    if (purchaseOrderQuantity !== undefined && Number.isFinite(quantity) && quantity !== purchaseOrderQuantity) {
      found.push(makeException(invoice, 'RULE-PO-QUANTITY-MISMATCH', 'Quantity Mismatch', 'Critical',
        'Invoice and purchase order quantities differ. The system cannot determine which source is authoritative.',
        `Invoice quantity: ${quantity} units`, `Purchase order ${purchaseOrder.id}: ${purchaseOrderQuantity} units${purchaseOrder.documentKey ? ' · supporting document attached' : ''}`,
        `${Math.abs(quantity - purchaseOrderQuantity)} unit${Math.abs(quantity - purchaseOrderQuantity) === 1 ? '' : 's'} difference`,
        'Compare evidence and resolve with an explicit source'));
    }
    if (Number.isFinite(invoice.total) && Math.abs(invoice.total - purchaseOrder.total) > 0.01) {
      found.push(makeException(invoice, 'RULE-PO-AMOUNT-MISMATCH', 'PO Amount Mismatch', 'Critical',
        'The invoice total does not match the total recorded on the supporting purchase order.',
        `Invoice total: ${invoice.total} ${currency}`, `Purchase order ${purchaseOrder.id}: ${purchaseOrder.total} ${purchaseOrder.currency}`,
        `Difference: ${roundMoney(invoice.total - purchaseOrder.total)}`, 'Reconcile line items, tax and PO evidence'));
    }
  }

  const invoiceDate = new Date(invoice.invoiceDate);
  const dueDate = invoice.dueDate ? new Date(invoice.dueDate) : null;
  if (!Number.isFinite(invoiceDate.getTime()) || (dueDate && (!Number.isFinite(dueDate.getTime()) || dueDate < invoiceDate))) {
    found.push(makeException(invoice, 'RULE-INVOICE-DATE', 'Invalid Invoice Dates', 'Needs Review',
      'Invoice date or due date is invalid, or the due date occurs before the invoice date.',
      `Invoice date: ${invoice.invoiceDate}`, `Due date: ${invoice.dueDate || 'missing'}`,
      'Date ordering requires review', 'Verify both dates against the source document'));
  }

  if (currency && currency !== settings.defaultCurrency && invoice.total > 0) {
    found.push(makeException(invoice, 'RULE-CURRENCY-REVIEW', 'Currency Review Required', 'Needs Review',
      `This invoice is in ${currency}, while the organization approval threshold is configured in ${settings.defaultCurrency}. No exchange rate conversion is applied.`,
      `Invoice currency: ${currency}`, `Organization threshold currency: ${settings.defaultCurrency}`,
      'Currency conversion is not available in this local demo', 'Verify the invoice using a matching-currency approval policy'));
  }

  const duplicates = getDuplicateCandidates(invoice, invoices).filter(candidate => {
    const currentDate = Date.parse(invoice.invoiceDate);
    const candidateDate = Date.parse(candidate.invoiceDate);
    if (Number.isFinite(currentDate) && Number.isFinite(candidateDate) && currentDate !== candidateDate) {
      return currentDate > candidateDate;
    }
    return invoice.id.localeCompare(candidate.id, undefined, { numeric: true }) > 0;
  });
  if (duplicates.length) {
    const vendor = fieldValue(invoice.fields, 'vendor') || invoice.vendorName;
    const invoiceNumber = fieldValue(invoice.fields, 'invoiceNumber') || invoice.invoiceNumber;
    found.push(makeException(invoice, 'RULE-DUPLICATE-CANDIDATE', 'Duplicate Invoice Candidate', 'Critical',
      'Another invoice has the same vendor identity and invoice number. Review both records before proceeding.',
      `${vendor} · ${invoiceNumber}`, duplicates.map(candidate => `${candidate.id} · ${fieldValue(candidate.fields, 'vendor') || candidate.vendorName} · ${fieldValue(candidate.fields, 'invoiceNumber') || candidate.invoiceNumber}`).join('; '),
      `${duplicates.length} matching invoice candidate${duplicates.length === 1 ? '' : 's'}`, 'Compare both invoices and document the decision'));
  }

  if (currency === settings.defaultCurrency && invoice.total > settings.approvalThreshold) {
    found.push(makeException(invoice, 'RULE-APPROVAL-THRESHOLD', 'High-Value Approval Required', 'Critical',
      'This invoice exceeds the configured threshold and requires explicit human approval before advancing.',
      `Invoice total: ${invoice.total} ${currency}`, `Approval threshold: ${settings.approvalThreshold} ${settings.defaultCurrency}`,
      `Above threshold: ${roundMoney(invoice.total - settings.approvalThreshold)}`, 'Review and approve for the next stage'));
  }
  return found;
}

export function reconcileInvoiceRules(invoices: Invoice[], settings: AppSettings): Invoice[] {
  return invoices.map(invoice => {
    const generated = validateInvoiceRules(invoice, invoices, settings);
    const existingById = new Map(invoice.exceptions.map(exception => [exception.id, exception]));
    const manualExceptions = invoice.exceptions.filter(exception => !exception.id.startsWith('RULE-'));
    const nextGenerated = generated.map(exception => {
      const existing = existingById.get(exception.id);
      return {
        ...exception,
        status: existing?.status ?? exception.status,
        ...(existing?.evidenceDocumentKey ? { evidenceDocumentKey: existing.evidenceDocumentKey } : {}),
      };
    });
    const exceptions = [...manualExceptions, ...nextGenerated];
    const hasOpenCritical = exceptions.some(exception => exception.severity === 'Critical' && exception.status !== 'Resolved');
    const status = invoice.extractionStatus === 'Processing'
      ? 'Processing'
      : invoice.approvalState === 'Approved for Next Stage' || invoice.approvalState === 'Rejected'
      ? invoice.approvalState
      : hasOpenCritical ? 'Needs Review'
        : invoice.approvalState === 'Pending Approval' ? 'Awaiting Approval'
          : invoice.status;
    return { ...invoice, exceptions, status };
  });
}

export function isInvoiceApprovalBlocked(invoice: Invoice) {
  const requiresExplicitHighValueApproval = invoice.exceptions.some(exception =>
    exception.type === 'High-Value Approval Required' && exception.status !== 'Resolved');
  if (invoice.recommendationHeld && !requiresExplicitHighValueApproval) return true;
  return invoice.exceptions.some(exception =>
    exception.status !== 'Resolved' &&
    ((exception.severity === 'Critical' &&
      exception.type !== 'High-Value Approval Required' &&
      exception.type !== 'Conflicting Approval Rule') ||
      exception.type === 'Currency Review Required'));
}

export function calculateAverageApprovalMinutes(events: AuditEvent[]) {
  const pending = new Map<string, number>();
  const durations: number[] = [];
  for (const event of [...events].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))) {
    if (event.action === 'Approval requested') pending.set(event.invoiceId, Date.parse(event.timestamp));
    if (['Invoice approved', 'Invoice rejected'].includes(event.action)) {
      const start = pending.get(event.invoiceId);
      const end = Date.parse(event.timestamp);
      if (start !== undefined && Number.isFinite(end) && end >= start) durations.push((end - start) / 60_000);
      pending.delete(event.invoiceId);
    }
  }
  return durations.length ? Math.round(durations.reduce((sum, duration) => sum + duration, 0) / durations.length) : null;
}
