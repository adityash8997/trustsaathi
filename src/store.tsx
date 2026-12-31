import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AppSettings, AuditEvent, Invoice } from './types';
import { defaultSettings, seedAuditEvents, seedInvoices } from './data';
import { reconcileInvoiceRules } from './rules';
import { validateStoreData } from './validation';

interface StoreData {
  invoices: Invoice[];
  auditEvents: AuditEvent[];
  settings: AppSettings;
}

interface StoreContextValue extends StoreData {
  updateInvoice: (invoiceId: string, updater: (invoice: Invoice) => Invoice) => void;
  addInvoice: (invoice: Invoice) => void;
  updateSettings: (updater: (settings: AppSettings) => AppSettings) => void;
  resetData: () => void;
  resetSettings: () => void;
  importData: (data: StoreData) => void;
  exportData: () => StoreData;
  addAuditEvent: (event: Omit<AuditEvent, 'id' | 'timestamp'> & { timestamp?: string }) => void;
  toast: (message: string, tone?: 'success' | 'error') => void;
  toastState: { message: string; tone: 'success' | 'error'; id: number } | null;
}

const STORAGE_KEY = 'trust-saathi-demo-v1';
const StoreContext = createContext<StoreContextValue | null>(null);
const legacySeedExceptions = new Set([
  'INV-1002:EX-2:Unreadable Field',
  'INV-1003:EX-3:Quantity Mismatch',
  'INV-1004:EX-4:Vendor Mismatch',
  'INV-1005:EX-5:Conflicting Approval Rule',
]);

const cloneSeed = (): StoreData => {
  const invoices = JSON.parse(JSON.stringify(seedInvoices)) as Invoice[];
  return {
    invoices: reconcileInvoiceRules(invoices, { ...defaultSettings }),
    auditEvents: JSON.parse(JSON.stringify(seedAuditEvents)) as AuditEvent[],
    settings: { ...defaultSettings },
  };
};

function loadStore(): StoreData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return cloneSeed();
    const parsed: unknown = JSON.parse(saved);
    const result = validateStoreData(parsed);
    if (!result.valid) return cloneSeed();
    const invoices = result.data.invoices.map(invoice => {
      const seedInvoice = seedInvoices.find(seed => seed.id === invoice.id);
      const fields = invoice.id === 'INV-1003'
        ? invoice.fields.map(field => field.key === 'unitPrice' && field.value === '500' && field.originalValue === '500'
          ? { ...field, value: '250', originalValue: '250' } : field)
        : invoice.fields;
      return {
        ...invoice,
        fields,
        ...(invoice.purchaseOrder ? {} : seedInvoice?.purchaseOrder ? { purchaseOrder: seedInvoice.purchaseOrder } : {}),
        exceptions: invoice.exceptions.filter(exception =>
          !legacySeedExceptions.has(`${invoice.id}:${exception.id}:${exception.type}`)),
      };
    });
    const auditEvents = result.data.auditEvents.filter(event =>
      !(event.actor === 'TrustLayer AI' && event.action === 'Invoice processed' &&
        event.reason === 'Deterministic demo extraction' && /^INV-100[1-5]$/.test(event.invoiceId)));
    return {
      ...result.data,
      invoices: reconcileInvoiceRules(invoices, result.data.settings),
      auditEvents,
    };
  } catch {
    return cloneSeed();
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<StoreData>(loadStore);
  const [toastState, setToastState] = useState<StoreContextValue['toastState']>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      const id = Date.now();
      window.setTimeout(() => setToastState({
        id,
        tone: 'error',
        message: 'Browser storage is unavailable or full. Changes may not persist after refresh.',
      }), 0);
    }
  }, [data]);

  const toast = (message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToastState({ message, tone, id });
    window.setTimeout(() => setToastState((current) => current?.id === id ? null : current), 3200);
  };

  const updateInvoice = (invoiceId: string, updater: (invoice: Invoice) => Invoice) => {
    setData(current => {
      if (!current.invoices.some(invoice => invoice.id === invoiceId)) return current;
      const invoices = current.invoices.map(invoice => invoice.id === invoiceId ? updater(invoice) : invoice);
      return { ...current, invoices: reconcileInvoiceRules(invoices, current.settings) };
    });
  };

  const addInvoice = (invoice: Invoice) => {
    setData(current => {
      if (current.invoices.some(existing => existing.id === invoice.id)) {
        toast(`Invoice ID ${invoice.id} already exists.`, 'error');
        return current;
      }
      return { ...current, invoices: reconcileInvoiceRules([invoice, ...current.invoices], current.settings) };
    });
  };

  const updateSettings = (updater: (settings: AppSettings) => AppSettings) => {
    setData(current => {
      const settings = updater(current.settings);
      return { ...current, settings, invoices: reconcileInvoiceRules(current.invoices, settings) };
    });
  };

  const addAuditEvent = (event: Omit<AuditEvent, 'id' | 'timestamp'> & { timestamp?: string }) => {
    setData((current) => ({
      ...current,
      auditEvents: [{
        ...event,
        id: `EVT-${globalThis.crypto.randomUUID()}`,
        timestamp: event.timestamp ?? new Date().toISOString(),
      }, ...current.auditEvents],
    }));
  };

  const value = useMemo<StoreContextValue>(() => ({
    ...data,
    updateInvoice,
    addInvoice,
    updateSettings,
    resetData: () => setData(current => {
      const seed = cloneSeed();
      const uploaded = current.invoices.filter(invoice => invoice.origin === 'upload');
      const uploadedIds = new Set(uploaded.map(invoice => invoice.id));
      return {
        ...seed,
        invoices: reconcileInvoiceRules([...uploaded, ...seed.invoices], seed.settings),
        auditEvents: [...current.auditEvents.filter(event => uploadedIds.has(event.invoiceId)), ...seed.auditEvents],
      };
    }),
    resetSettings: () => updateSettings(() => ({ ...defaultSettings })),
    importData: (nextData) => setData(nextData),
    exportData: () => data,
    addAuditEvent,
    toast,
    toastState,
  }), [data, toastState]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider');
  return context;
}
