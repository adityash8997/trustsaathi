import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AuditEvent, Invoice } from './types';
import { seedAuditEvents, seedInvoices } from './data';

interface StoreData {
  invoices: Invoice[];
  auditEvents: AuditEvent[];
}

interface StoreContextValue extends StoreData {
  updateInvoice: (invoiceId: string, updater: (invoice: Invoice) => Invoice) => void;
  addInvoice: (invoice: Invoice) => void;
  resetData: () => void;
  importData: (data: StoreData) => void;
  exportData: () => StoreData;
  addAuditEvent: (event: Omit<AuditEvent, 'id' | 'timestamp'> & { timestamp?: string }) => void;
  toast: (message: string, tone?: 'success' | 'error') => void;
  toastState: { message: string; tone: 'success' | 'error'; id: number } | null;
}

const STORAGE_KEY = 'trust-saathi-demo-v1';
const StoreContext = createContext<StoreContextValue | null>(null);

const cloneSeed = (): StoreData => ({
  invoices: JSON.parse(JSON.stringify(seedInvoices)) as Invoice[],
  auditEvents: JSON.parse(JSON.stringify(seedAuditEvents)) as AuditEvent[],
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<StoreData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) as StoreData : cloneSeed();
    } catch {
      return cloneSeed();
    }
  });
  const [toastState, setToastState] = useState<StoreContextValue['toastState']>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const toast = (message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToastState({ message, tone, id });
    window.setTimeout(() => setToastState((current) => current?.id === id ? null : current), 3200);
  };

  const updateInvoice = (invoiceId: string, updater: (invoice: Invoice) => Invoice) => {
    setData((current) => ({
      ...current,
      invoices: current.invoices.map((invoice) => invoice.id === invoiceId ? updater(invoice) : invoice),
    }));
  };

  const addInvoice = (invoice: Invoice) => {
    setData((current) => ({ ...current, invoices: [invoice, ...current.invoices] }));
  };

  const addAuditEvent = (event: Omit<AuditEvent, 'id' | 'timestamp'> & { timestamp?: string }) => {
    setData((current) => ({
      ...current,
      auditEvents: [{
        ...event,
        id: `EVT-${Date.now()}`,
        timestamp: event.timestamp ?? new Date().toISOString(),
      }, ...current.auditEvents],
    }));
  };

  const value = useMemo<StoreContextValue>(() => ({
    ...data,
    updateInvoice,
    addInvoice,
    resetData: () => setData(cloneSeed()),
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
