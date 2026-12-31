import { useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle, ArrowLeft, ArrowRight, History, BadgeCheck, Bell, Building2, Check,
  CheckCircle2, ChevronLeft, ChevronRight, CircleHelp, ClipboardCheck, Clock3,
  Download, Edit3, FileText, Menu,
  ReceiptText, RefreshCw, RotateCcw, Search, ShieldCheck, Sparkles, Upload, WalletCards,
  X, ZoomIn, ZoomOut,
} from 'lucide-react';
import './App.css';
import { useStore } from './store';
import { seedAuditEvents, seedInvoices } from './data';
import { validateStoreData } from './validation';
import type { Invoice, InvoiceStatus } from './types';

const formatINR = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
const displayInvoiceTotal = (invoice: Pick<Invoice, 'total'>) => invoice.total > 0 ? formatINR(invoice.total) : '—';
const sessionClock = new Date();
const sessionMonth = sessionClock.toISOString().slice(0, 7);
const sessionTimestamp = sessionClock.getTime();

function Logo({ compact = false }: { compact?: boolean }) {
  return <div className="brand"><div className="brand-mark"><ShieldCheck size={compact ? 17 : 20} /></div>{!compact && <span>TrustLayer</span>}</div>;
}

function StatusBadge({ status }: { status: InvoiceStatus | string }) {
  const key = status.toLowerCase();
  const tone = key.includes('approved') || key.includes('resolved') ? 'green'
    : key.includes('reject') ? 'red'
    : key.includes('conflict') || key.includes('priority') || key.includes('critical') ? 'red'
    : key.includes('review') || key.includes('await') || key.includes('processing') ? 'amber' : 'grey';
  return <span className={`status-badge ${tone}`}>{status}</span>;
}

function Modal({ title, children, onClose, wide = false }: { title: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);
  return <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
    <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} onMouseDown={(event) => event.stopPropagation()}>
      <div className="modal-header"><h3>{title}</h3><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
      {children}
    </div>
  </div>;
}

function LandingPage() {
  const navigate = useNavigate();
  const startTour = () => navigate('/tour');
  return <main className="landing">
    <nav className="landing-nav">
      <Logo />
      <div className="landing-links"><a href="#product">Product</a><a href="#use-cases">Use Cases</a><a href="#how">How It Works</a><a href="#overview">Overview</a></div>
      <button className="primary-button" onClick={startTour}>Get Started</button>
    </nav>
    <section className="landing-hero" id="product">
      <div className="hero-copy">
        <h1>AI That Shows Its Work<br />Before Asking for<br />Your Trust.</h1>
        <p>Extract, verify and approve vendor invoices with evidence, clear explanations and human control.</p>
        <div className="hero-actions">
          <button className="primary-button" onClick={startTour}>Try Demo <ArrowRight size={16} /></button>
          <button className="secondary-button" onClick={() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })}><CircleHelp size={16} /> How It Works</button>
        </div>
        <div className="hero-trust"><span><ShieldCheck size={15} /> Evidence-Backed</span><span><ReceiptText size={15} /> Exception Detection</span><span><History size={15} /> Human Audit</span></div>
      </div>
      <div className="hero-visual">
        <div className="hero-card-stack"></div>
        <div className="hero-invoice-card">
          <div className="invoice-card-title"><strong>Invoice #SWG-7845</strong><span className="mini-verified"><Check size={12} /> Verified</span></div>
          <div className="hero-amount-row"><span>Amount</span><strong>₹14,387</strong></div>
          <div className="hero-amount-row"><span>GST</span><strong>₹1,907</strong></div>
          <div className="hero-amount-row"><span>Total</span><strong>₹14,387</strong></div>
        </div>
        <div className="float-card float-data"><CheckCircle2 size={16} /> Data Extracted <small>High confidence</small></div>
        <div className="float-card float-match"><AlertTriangle size={16} /> Quantity Mismatch <small>PO-401 differs</small></div>
        <div className="float-card float-human"><ShieldCheck size={16} /> Human Review <small>Required</small></div>
      </div>
    </section>
    <section className="value-section" id="use-cases">
      {[['Evidence-Backed Extraction', 'Trace every important value to the original document.'], ['Smart Exception Detection', 'Review only the information that genuinely needs attention.'], ['Human Approval & Audit Trail', 'Keep every correction and decision explainable.']].map(([title, text], i) =>
        <article key={title}><span>0{i + 1}</span><h3>{title}</h3><p>{text}</p></article>)}
    </section>
    <section className="industry-strip" id="overview"><strong>Designed for modern finance & operations teams</strong><span>F&B & QSR</span><span>Retail & E-commerce</span><span>Operations Teams</span><span>Growing SMBs</span></section>
    <section className="how-section" id="how">
      <span className="eyebrow">HOW IT WORKS</span>
      <h2>From invoice to decision in 3 simple steps.</h2>
      <div className="workflow">{['Upload','Verify','Decide'].map((step, i) =>
        <div className="workflow-step" key={step}><span>{i + 1}</span><strong>{step}</strong>{i < 6 && <ArrowRight size={14} />}</div>)}</div>
      <button className="primary-button" onClick={startTour}>See Demo <ArrowRight size={16} /></button>
    </section>
  </main>;
}

const tourSlides = [
  { title: 'Welcome to TrustLayer', eyebrow: 'YOUR EVIDENCE-FIRST COPILOT', body: 'TrustLayer extracts invoice information, checks it against available evidence and keeps important decisions under human control.' },
  { title: 'Start with an invoice', eyebrow: 'STEP 01 · UPLOAD', body: 'Choose a sample invoice to see a useful result immediately, or upload a PDF or image. This tour uses sample records and never changes your saved data.' },
  { title: 'Extraction with evidence', eyebrow: 'STEP 02 · EXTRACT', body: 'Each field has a source reference and a readable confidence category. Extraction confidence does not mean the transaction is verified or approved.' },
  { title: 'Exceptions show their work', eyebrow: 'STEP 03 · VERIFY', body: 'The invoice lists 100 units; PO-550 lists 80. TrustLayer shows both sources and the 20-unit difference instead of guessing which source is correct.' },
  { title: 'People make the call', eyebrow: 'STEP 04 · CORRECT', body: 'Correct an extracted value or override a recommendation with a reason. The original extraction and AI recommendation remain in the audit history.' },
  { title: 'High-value approval stays human', eyebrow: 'STEP 05 · APPROVE', body: 'A ₹1,75,000 invoice exceeds the demo threshold of ₹1,00,000. A reviewer must explicitly confirm the next workflow stage. No payment is initiated.' },
  { title: 'Decisions are traceable', eyebrow: 'STEP 06 · AUDIT', body: 'Corrections, exceptions, overrides and approvals record the actor, previous and new values, timestamp, reason and evidence reference.' },
  { title: 'Trust starts with transparency', eyebrow: 'TOUR COMPLETE', body: 'Every extraction has evidence. Every exception has an explanation. Every important decision stays under human control.' },
];

function DemoTourPage() {
  const navigate = useNavigate();
  const { invoices, auditEvents } = useStore();
  const [step, setStep] = useState(0);
  const [sampleChosen, setSampleChosen] = useState(false);
  const highValue = invoices.find(i => i.scenario === 'High Value');
  const advance = () => setStep(current => Math.min(tourSlides.length - 1, current + 1));
  const back = () => setStep(current => Math.max(0, current - 1));

  return <main className="tour-page">
    <header className="tour-header"><Logo /><div className="tour-progress"><span>PRODUCT TOUR</span><div>{tourSlides.map((_, i) => <i key={i} className={i <= step ? 'current' : ''} />)}</div><small>{step + 1} of {tourSlides.length}</small></div><button className="icon-button" onClick={() => navigate('/')} aria-label="Close tour"><X size={18} /></button></header>
    <div className="tour-content" key={step}>
      <section className="tour-copy">
        <span className="tour-eyebrow">{tourSlides[step].eyebrow}</span>
        <h1>{tourSlides[step].title}</h1>
        <p>{tourSlides[step].body}</p>
        {step === 1 && <div className="tour-sample-options">
          <button className={`tour-sample ${sampleChosen ? 'selected' : ''}`} onClick={() => setSampleChosen(true)}><FileText size={18} /><span><strong>Try with Sample Invoice</strong><small>SWG-7845 · clean, readable invoice</small></span>{sampleChosen && <CheckCircle2 size={17} />}</button>
          <button className="tour-sample" onClick={() => { setSampleChosen(false); navigate('/dashboard'); window.setTimeout(() => window.dispatchEvent(new Event('trustlayer:upload-invoice')), 120); }}><Upload size={18} /><span><strong>Upload My Invoice</strong><small>Open the local upload experience</small></span></button>
        </div>}
        <div className="tour-controls">
          {step > 0 && <button className="secondary-button" onClick={back}><ChevronLeft size={15} /> Previous</button>}
          {step < tourSlides.length - 1
            ? <button className="primary-button" onClick={advance}>{step === 1 && !sampleChosen ? 'Continue' : 'Next'} <ChevronRight size={15} /></button>
            : <button className="primary-button" onClick={() => navigate('/dashboard')}>Explore TrustLayer <ArrowRight size={15} /></button>}
          {step < tourSlides.length - 1 && <button className="tour-skip" onClick={() => navigate('/dashboard')}>Skip tour</button>}
          <button className="tour-replay" onClick={() => { setStep(0); setSampleChosen(false); }}><RotateCcw size={13} /> Replay</button>
        </div>
      </section>
      <section className={`tour-visual tour-visual-${step}`}>
        <div className="tour-product-window">
          <div className="tour-window-top"><Logo compact /><span>Invoice Review Copilot</span><span className="window-dot"></span></div>
          {step <= 2 && <div className="tour-invoice-preview">
            <div className="tour-preview-heading"><FileText size={18} /><div><strong>{invoices.find(i => i.scenario === 'High Confidence')?.invoiceNumber ?? 'SWG-7845'}</strong><small>Swiggy · Invoice PDF, Page 1</small></div><span className="status-badge green">High Confidence</span></div>
            <div className="tour-fields">{[['Vendor','Swiggy'],['Invoice Number','SWG-7845'],['Subtotal','₹12,480'],['GST','₹1,907'],['Total','₹14,387']].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong><small>Evidence · Page 1</small></div>)}</div>
            <div className="tour-distinction"><ShieldCheck size={17} /><span><strong>Extraction: High Confidence</strong><small>Verification and approval are separate decisions.</small></span></div>
          </div>}
          {step === 3 && <div className="tour-conflict">
            <div className="tour-conflict-banner"><AlertTriangle size={18} /><strong>Conflict detected — The records do not agree.</strong></div>
            <div className="tour-compare"><div><small>Invoice · MGM-3321</small><strong>100 units</strong><span>Source: Invoice PDF, Page 1</span></div><div><small>Purchase order · PO-550</small><strong>80 units</strong><span>Source: Purchase Order</span></div></div>
            <div className="tour-difference">Difference <strong>20 units · ₹5,000</strong></div>
            <p>We cannot confirm which quantity is correct. Your review is required.</p>
          </div>}
          {step === 4 && <div className="tour-correction">
            <div><span>Original extracted value</span><strong>45 units</strong><small>Preserved for audit</small></div><ArrowRight size={20} /><div><span>Corrected value</span><strong>50 units</strong><small>Reason: Verified against source</small></div>
            <div className="tour-override-note"><Sparkles size={15} /><span>Override reason required before proceeding</span></div>
          </div>}
          {step === 5 && <div className="tour-approval">
            <div className="approval-confirm"><WalletCards size={22} /><div><strong>{highValue ? formatINR(highValue.total) : '₹1,75,000'}</strong><span>{highValue?.vendorName ?? 'Tata Consultancy Services'}</span></div></div>
            <span className="priority-chip critical">Human approval required</span>
            <p>Exceeds configured demo approval threshold: ₹1,00,000</p>
            <div className="tour-payment-warning">AI verification is not payment authorisation. No payment will be initiated.</div>
            <div className="primary-button tour-demo-approval"><Check size={15} /> Approve for Next Stage</div>
          </div>}
          {step === 6 && <div className="tour-audit">
            {auditEvents.slice(0, 4).map((event, index) => <div key={event.id}><span className={`tour-audit-icon item-${index}`}><Check size={12} /></span><span><strong>{event.action}</strong><small>{event.invoiceId} · {event.actor}</small></span><time>{new Date(event.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</time></div>)}
            <div className="tour-audit-note">Preview only — the tour does not create permanent audit events.</div>
          </div>}
          {step === 7 && <div className="tour-finish"><div><Check size={26} /></div><h3>Trust starts with transparency.</h3><p>Your review workspace is ready to explore.</p></div>}
        </div>
        <div className="tour-floating tour-floating-one"><CheckCircle2 size={15} /> Evidence linked</div>
        <div className="tour-floating tour-floating-two"><ShieldCheck size={15} /> Human in control</div>
      </section>
    </div>
    <footer className="tour-footer"><span>TrustLayer · Synthetic data only · No payment capability</span><button onClick={() => navigate('/dashboard')}>Explore without tour <ArrowRight size={13} /></button></footer>
  </main>;
}

function AppShell({ children, title, description }: { children: React.ReactNode; title: string; description: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadKind, setUploadKind] = useState<'invoice' | 'purchase-order'>('invoice');
  const { toast, invoices, addAuditEvent, addInvoice, updateInvoice } = useStore();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const invoiceUpload = () => { setUploadKind('invoice'); setUploadOpen(true); };
    const purchaseOrderUpload = () => { setUploadKind('purchase-order'); setUploadOpen(true); };
    window.addEventListener('trustlayer:upload-invoice', invoiceUpload);
    window.addEventListener('trustlayer:upload-po', purchaseOrderUpload);
    return () => {
      window.removeEventListener('trustlayer:upload-invoice', invoiceUpload);
      window.removeEventListener('trustlayer:upload-po', purchaseOrderUpload);
    };
  }, []);

  const downloadSample = () => {
    const blob = new Blob([JSON.stringify({ invoices: seedInvoices, auditEvents: seedAuditEvents }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url;     link.download = 'trust-layer-sample-data.json'; link.click(); URL.revokeObjectURL(url);
    toast('Sample data downloaded');
  };

  const nav = [
    ['Dashboard', '/dashboard', <ReceiptText key="dashboard" size={17} />],
    ['Invoices', '/invoices', <FileText key="invoices" size={17} />],
    ['Exceptions', '/exceptions', <AlertTriangle key="exceptions" size={17} />],
    ['Approvals', '/approvals', <ClipboardCheck key="approvals" size={17} />],
    ['Audit History', '/audit', <History key="audit" size={17} />],
    ['Test Data', '/test-data', <RefreshCw key="test" size={17} />],
  ] as const;

  const handleFile = (file?: File) => {
    if (!file) return;
    const allowed = ['application/pdf', 'image/png', 'image/jpeg'];
    const extensionAllowed = /\.(pdf|png|jpe?g)$/i.test(file.name);
    if (!allowed.includes(file.type) && !extensionAllowed) { toast('Unsupported format. Upload a PDF, PNG or JPG.', 'error'); return; }
    if (file.size > 10 * 1024 * 1024) { toast('File is larger than 10 MB. Choose a smaller invoice.', 'error'); return; }
    if (uploadKind === 'purchase-order') {
      const target = invoices.find(item => item.scenario === 'Conflict') ?? invoices[0];
      if (target) {
        updateInvoice(target.id, current => ({
          ...current,
          exceptions: current.exceptions.map(exception => exception.type === 'Quantity Mismatch'
            ? { ...exception, sourceB: `${exception.sourceB} · Attached: ${file.name}` } : exception),
        }));
        addAuditEvent({ invoiceId: target.id, actor: 'Demo User', action: 'Supporting purchase order uploaded', previousValue: '', newValue: file.name, reason: 'Local supporting document attachment', evidence: file.name });
      }
      setUploadOpen(false);
      toast(target ? `Supporting document attached to ${target.invoiceNumber}` : 'No invoice is available for PO matching.', target ? 'success' : 'error');
      return;
    }
    const maxId = Math.max(1000, ...invoices.map(item => Number(item.id.match(/^INV-(\d+)$/)?.[1] ?? 1000)));
    const id = `INV-${maxId + 1}`;
    const uploaded: Invoice = {
      id, vendorName: 'Uploaded Vendor', invoiceNumber: file.name.replace(/\.[^.]+$/, ''),
      invoiceDate: new Date().toISOString().slice(0, 10), dueDate: 'Pending', total: 0, status: 'Processing',
      extractionStatus: 'Processing', scenario: 'Low Confidence', sourceDocument: file.name,
      fields: [
        { key: 'vendor', label: 'Vendor Name', value: 'Unreadable', originalValue: 'Unreadable', confidence: 'Unreadable', verification: 'Unreadable', source: 'Uploaded document', editable: true },
        { key: 'total', label: 'Total Amount', value: '', originalValue: '', confidence: 'Unreadable', verification: 'Unreadable', source: 'Uploaded document', editable: true },
      ],
      exceptions: [{ id: `EX-${Date.now()}`, invoiceId: id, type: 'Unreadable Field', severity: 'Critical', description: 'Needs review — We could not confidently extract this uploaded document.', sourceA: 'Uploaded document', sourceB: 'Unavailable', difference: 'Values unresolved', status: 'Open', suggestedAction: 'Enter values manually' }],
      recommendation: 'Hold for manual verification.', recommendationHeld: true, approvalState: 'Not Required', activityAt: new Date().toISOString(),
    };
    addInvoice(uploaded);
    addAuditEvent({ invoiceId: id, actor: 'Demo User', action: 'Invoice uploaded', previousValue: '', newValue: file.name, reason: 'Local file upload', evidence: file.name });
    setUploadBusy(true);
    window.setTimeout(() => {
      updateInvoice(id, current => ({ ...current, status: 'Needs Review', extractionStatus: 'Needs Review', activityAt: new Date().toISOString() }));
      addAuditEvent({ invoiceId: id, actor: 'TrustLayer Demo Engine', action: 'Extraction completed', previousValue: 'Processing', newValue: 'Needs Review', reason: 'Local deterministic fallback; no OCR service is connected', evidence: file.name });
      setUploadBusy(false); setUploadOpen(false); toast('Upload processed locally. Verify unreadable fields manually.'); navigate(`/review/${id}`);
    }, 900);
  };

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
      <div className="sidebar-logo"><Logo /><button className="mobile-close" onClick={() => setMenuOpen(false)}><X size={18} /></button></div>
      <nav className="side-nav">
        {nav.map(([label, path, icon]) => <NavLink key={path} to={path} onClick={() => setMenuOpen(false)}>{icon}<span>{label}</span>{label === 'Exceptions' && <b>{invoices.filter(i => i.exceptions.some(e => e.status === 'Open')).length}</b>}</NavLink>)}
      </nav>
      <div className="demo-panel"><div><ShieldCheck size={15} /><span>Demo Mode</span></div><small>Using synthetic data</small><button onClick={() => navigate('/test-data')}><RefreshCw size={14} /> Reset Data</button></div>
    </aside>
    {menuOpen && <button className="sidebar-overlay" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <section className="app-main">
      <header className="topbar">
        <button className="mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
        <div className="page-heading"><h1>{title}</h1><p>{description}</p></div>
        <div className="top-actions">
          <button className="primary-button compact" onClick={() => { setUploadKind('invoice'); setUploadOpen(true); }}><Upload size={15} /> <span>Upload Invoice</span></button>
          <button className="secondary-button compact" onClick={downloadSample}><Download size={15} /> <span>Download Sample Data</span></button>
          <button className="header-notifications" onClick={() => navigate('/exceptions')} aria-label="View exceptions"><Bell size={17} /></button>
          <button className="avatar" aria-label="Demo profile">A</button>
        </div>
      </header>
      <div className="workspace">{children}</div>
    </section>
    {uploadOpen && <Modal title={uploadKind === 'invoice' ? 'Upload invoice' : 'Upload purchase order'} onClose={() => !uploadBusy && setUploadOpen(false)}>
      <div className={`upload-drop ${uploadBusy ? 'upload-processing' : ''}`} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleFile(e.dataTransfer.files[0]); }} onClick={() => !uploadBusy && fileRef.current?.click()}>{uploadBusy ? <RefreshCw className="spin" size={24} /> : <Upload size={24} />}<strong>{uploadBusy ? 'Processing your document…' : 'Choose or drop a PDF, PNG or JPG'}</strong><p>{uploadBusy ? 'Applying deterministic local review fallback.' : uploadKind === 'invoice' ? 'Maximum 10 MB. Local fallback only; unreadable values are never guessed.' : 'Maximum 10 MB. A local evidence reference will be attached to the PO mismatch.'}</p></div>
      <input ref={fileRef} className="hidden" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={(e) => handleFile(e.target.files?.[0])} />
      <div className="modal-footer"><button className="secondary-button" disabled={uploadBusy} onClick={() => setUploadOpen(false)}>Cancel</button></div>
    </Modal>}
  </div>;
}

function MetricCard({ label, value, change, tone }: { label: string; value: number | string; change: string; tone: string }) {
  return <article className="metric-card"><div className={`metric-icon ${tone}`}><ReceiptText size={16} /></div><strong>{value}</strong><span>{label}</span><small>{change}</small></article>;
}

function DashboardPage() {
  const { invoices, auditEvents } = useStore();
  const navigate = useNavigate();
  const highPriority = invoices.filter(i => i.exceptions.some(e => e.severity === 'Critical' && e.status === 'Open')).length;
  const needsReview = invoices.filter(i => i.status === 'Needs Review' || i.status === 'Conflict Detected').length;
  const withoutCritical = invoices.filter(i => !i.exceptions.some(e => e.severity === 'Critical' && e.status !== 'Resolved')).length;
  const total = invoices.length || 1;
  return <AppShell title="Dashboard" description="Your invoice review cockpit">
    <div className="metrics-grid">
      <MetricCard label="Total Invoices" value={invoices.length} change="Current local records" tone="violet" />
      <MetricCard label="No Critical Exceptions" value={withoutCritical} change="Not an approval state" tone="green" />
      <MetricCard label="Needs Review" value={needsReview} change={`${Math.round(needsReview / total * 100)}% of total`} tone="amber" />
      <MetricCard label="High Priority" value={highPriority} change={`${Math.round(highPriority / total * 100)}% of total`} tone="red" />
    </div>
    <div className="dashboard-grid">
      <section className="panel review-queue">
        <div className="panel-header"><div><h2>Review Queue</h2><p>Invoices requiring your attention</p></div><button onClick={() => navigate('/invoices')}>View All <ChevronRight size={14} /></button></div>
        <div className="queue-list">{[...invoices].slice(0, 5).map((invoice) =>
          <button className="queue-row" key={invoice.id} onClick={() => navigate(`/review/${invoice.id}`)}>
            <div className="vendor-icon"><Building2 size={17} /></div>
            <div className="queue-vendor"><strong>{invoice.invoiceNumber} · {invoice.vendorName}</strong><StatusBadge status={invoice.status} /></div>
            <div className="queue-amount"><strong>{displayInvoiceTotal(invoice)}</strong><small>Recent activity</small></div>
          </button>)}</div>
      </section>
      <section className="panel quick-actions">
        <div className="panel-header"><h2>Quick Actions</h2></div>
        <div className="quick-grid">
          <button onClick={() => window.dispatchEvent(new Event('trustlayer:upload-invoice'))}><Upload size={20} /><span>Upload Invoice</span></button>
          <button onClick={() => window.dispatchEvent(new Event('trustlayer:upload-po'))}><FileText size={20} /><span>Upload PO</span></button>
          <button onClick={() => navigate('/exceptions')}><AlertTriangle size={20} /><span>View Exceptions</span></button>
          <button onClick={() => navigate('/audit')}><Clock3 size={20} /><span>Audit History</span></button>
        </div>
      </section>
    </div>
    <div className="dashboard-bottom">
      <section className="panel"><div className="panel-header"><h2>Recent Activity</h2><button onClick={() => navigate('/audit')}>See all</button></div>
        <div className="activity-mini">{auditEvents.slice(0, 3).map((event) => <div key={event.id}><span className="activity-dot"><Check size={12} /></span><p><strong>{event.action}</strong>{` · ${event.invoiceId}`}<small>{event.actor} · {new Date(event.timestamp).toLocaleString('en-IN')}</small></p></div>)}</div>
      </section>
      <section className="panel"><div className="panel-header"><h2>Pending Approvals</h2><button onClick={() => navigate('/approvals')}>View</button></div>
        <div className="approval-mini">{invoices.filter(i => i.approvalState === 'Pending Approval').slice(0, 3).map(i => <button key={i.id} onClick={() => navigate(`/review/${i.id}`)}><span>{i.vendorName} · Review</span><strong>{formatINR(i.total)}</strong></button>)}</div>
      </section>
    </div>
  </AppShell>;
}

function InvoicesPage() {
  const { invoices } = useStore();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [vendor, setVendor] = useState('All');
  const [sort, setSort] = useState('date');
  const [dateRange, setDateRange] = useState('All dates');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const vendors = [...new Set(invoices.map(i => i.vendorName))];
  const filtered = useMemo(() => invoices.filter(i =>
    (status === 'All' || i.status === status) &&
    (vendor === 'All' || i.vendorName === vendor) &&
    (dateRange === 'All dates' || (dateRange === 'This month' && i.invoiceDate.slice(0, 7) === sessionMonth) || (dateRange === 'Last 7 days' && sessionTimestamp - new Date(i.invoiceDate).getTime() <= 7 * 24 * 60 * 60 * 1000)) &&
    (`${i.invoiceNumber} ${i.vendorName} ${i.id}`.toLowerCase().includes(search.toLowerCase()))
  ).sort((a,b) => sort === 'amount' ? b.total - a.total : b.invoiceDate.localeCompare(a.invoiceDate)), [invoices, search, status, vendor, sort, dateRange]);
  const verifiedCount = invoices.filter(i => !i.exceptions.some(e => e.severity === 'Critical' && e.status !== 'Resolved')).length;
  const reviewCount = invoices.filter(i => i.status === 'Needs Review' || i.status === 'Conflict Detected').length;
  const criticalCount = invoices.filter(i => i.exceptions.some(e => e.severity === 'Critical' && e.status === 'Open')).length;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);
  return <AppShell title="Invoices" description="Search and manage the invoice review queue">
    <div className="metrics-grid invoice-metrics">
      <MetricCard label="Total Invoices" value={invoices.length} change="Current local dataset" tone="violet" />
      <MetricCard label="No Critical Exceptions" value={verifiedCount} change="Not an approval state" tone="green" />
      <MetricCard label="Needs Review" value={reviewCount} change="Require human review" tone="amber" />
      <MetricCard label="High Priority" value={criticalCount} change="Open critical exceptions" tone="red" />
    </div>
    <section className="panel table-panel">
      <div className="table-toolbar">
        <label className="search-box"><Search size={16} /><input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search vendor, invoice or ID" /></label>
        <select value={dateRange} onChange={e => { setDateRange(e.target.value); setPage(1); }} aria-label="Date filter"><option>All dates</option><option>This month</option><option>Last 7 days</option></select>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} aria-label="Status filter"><option>All</option>{['Processing','Needs Review','Conflict Detected','Awaiting Approval','Approved for Next Stage','Rejected','Resolved'].map(s => <option key={s}>{s}</option>)}</select>
        <select value={vendor} onChange={e => { setVendor(e.target.value); setPage(1); }} aria-label="Vendor filter"><option>All</option>{vendors.map(v => <option key={v}>{v}</option>)}</select>
        <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort"><option value="date">Newest date</option><option value="amount">Highest amount</option></select>
      </div>
      <div className="invoice-table-wrap"><table className="invoice-table">
        <thead><tr><th>Invoice ID</th><th>Vendor</th><th>Invoice Number</th><th>Invoice Date</th><th>Total</th><th>Extraction</th><th>Verification</th><th>Approval</th><th>Actions</th></tr></thead>
        <tbody>{pageItems.map(i => <tr key={i.id}><td>{i.id}</td><td><strong>{i.vendorName}</strong></td><td>{i.invoiceNumber}</td><td>{i.invoiceDate}</td><td><strong>{displayInvoiceTotal(i)}</strong></td><td><StatusBadge status={i.extractionStatus} /></td><td><StatusBadge status={i.status === 'Conflict Detected' ? 'Conflict' : i.fields.some(f => f.verification === 'Unreadable') ? 'Needs Review' : i.fields.every(f => f.verification === 'Verified') ? 'Verified' : 'Pending'} /></td><td><StatusBadge status={i.approvalState} /></td><td><button className="table-action" onClick={() => navigate(`/review/${i.id}`)}>View</button></td></tr>)}</tbody>
      </table></div>
      {!filtered.length && <div className="empty-state"><Search size={26} /><h3>No invoices found</h3><p>Clear filters or upload a new invoice.</p></div>}
      <div className="table-pagination"><span>Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length} invoices</span><label>Rows per page <select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}><option value={5}>5</option><option value={10}>10</option><option value={25}>25</option></select></label><button disabled={page <= 1} onClick={() => setPage(p => p - 1)} aria-label="Previous page"><ChevronLeft size={15} /></button><span>{page} / {pageCount}</span><button disabled={page >= pageCount} onClick={() => setPage(p => p + 1)} aria-label="Next page"><ChevronRight size={15} /></button></div>
    </section>
  </AppShell>;
}

function InvoiceReviewPage() {
  const { id } = useParams();
  const { invoices, updateInvoice, addAuditEvent, toast } = useStore();
  const navigate = useNavigate();
  const invoice = invoices.find(i => i.id === id);
  const [activeModal, setActiveModal] = useState<'override' | 'approval' | 'reject' | 'clarify' | 'resolve' | 'field' | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideNote, setOverrideNote] = useState('');
  const [fieldKey, setFieldKey] = useState('');
  const [fieldValue, setFieldValue] = useState('');
  const [clarifyReason, setClarifyReason] = useState('');
  const [resolutionReason, setResolutionReason] = useState('');
  const [resolutionSource, setResolutionSource] = useState('');
  const [resolveExceptionId, setResolveExceptionId] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [zoom, setZoom] = useState(100);
  const replaceRef = useRef<HTMLInputElement>(null);

  if (!invoice) return <AppShell title="Invoice not found" description="The requested invoice is not in this demo dataset"><div className="empty-state"><FileText size={28} /><h3>Invoice unavailable</h3><button className="primary-button" onClick={() => navigate('/invoices')}>Back to invoices</button></div></AppShell>;

  const openField = (key: string, value: string) => { setFieldKey(key); setFieldValue(value); setActiveModal('field'); };

  const saveField = () => {
    if (!fieldKey || fieldValue.trim() === '') { toast('Enter a valid value before saving.', 'error'); return; }
    const field = invoice.fields.find(f => f.key === fieldKey);
    if (!field) return;
    const numericKeys = ['quantity', 'unitPrice', 'subtotal', 'gst', 'total'];
    if (numericKeys.includes(fieldKey) && (!/^\d+(\.\d{1,2})?$/.test(fieldValue) || !Number.isFinite(Number(fieldValue)) || Number(fieldValue) < 0 || (['quantity','unitPrice','total'].includes(fieldKey) && Number(fieldValue) === 0))) {
      toast('Enter a valid non-negative amount or quantity with up to two decimal places.', 'error'); return;
    }
    const oldTotal = invoice.total;
    updateInvoice(invoice.id, current => {
      let nextFields = current.fields.map(f => f.key === fieldKey ? { ...f, value: fieldValue, confidence: 'High Confidence' as const, verification: 'Verified' as const } : f);
      const nextInvoice: Invoice = { ...current, fields: nextFields, status: current.status === 'Conflict Detected' ? current.status : 'Needs Review' };
      const getNumber = (key: string) => Number(nextFields.find(f => f.key === key)?.value ?? 0);
      if (['quantity', 'unitPrice', 'subtotal', 'gst'].includes(fieldKey)) {
        const subtotal = ['quantity', 'unitPrice'].includes(fieldKey) ? Math.round(getNumber('quantity') * getNumber('unitPrice') * 100) / 100 : getNumber('subtotal');
        const tax = getNumber('gst');
        const total = Math.round((subtotal + tax) * 100) / 100;
        nextFields = nextFields.map(f => f.key === 'subtotal' ? { ...f, value: String(subtotal) } : f.key === 'total' ? { ...f, value: String(total) } : f);
        nextInvoice.fields = nextFields;
        nextInvoice.total = total;
      } else if (fieldKey === 'total') nextInvoice.total = Number(fieldValue);
      if (fieldKey === 'total' && field.confidence === 'Unreadable') {
        nextInvoice.exceptions = current.exceptions.map(e => e.type === 'Unreadable Field' && e.status === 'Open' ? { ...e, status: 'Resolved' } : e);
        nextInvoice.extractionStatus = 'Extracted';
        if (nextInvoice.exceptions.every(e => e.status !== 'Open')) nextInvoice.status = 'Awaiting Approval';
      }
      return nextInvoice;
    });
    addAuditEvent({ invoiceId: invoice.id, actor: 'Finance Manager', action: 'Field corrected', previousValue: field.value || '(unreadable)', newValue: fieldValue, reason: 'Manual source verification', evidence: field.source });
    if (['quantity', 'unitPrice', 'subtotal', 'gst'].includes(fieldKey)) {
      const quantity = fieldKey === 'quantity' ? Number(fieldValue) : Number(invoice.fields.find(f => f.key === 'quantity')?.value ?? 0);
      const unitPrice = fieldKey === 'unitPrice' ? Number(fieldValue) : Number(invoice.fields.find(f => f.key === 'unitPrice')?.value ?? 0);
      const newSubtotal = fieldKey === 'quantity' || fieldKey === 'unitPrice'
        ? Math.round(quantity * unitPrice * 100) / 100
        : fieldKey === 'subtotal' ? Number(fieldValue) : Number(invoice.fields.find(f => f.key === 'subtotal')?.value ?? 0);
      const tax = fieldKey === 'gst' ? Number(fieldValue) : Number(invoice.fields.find(f => f.key === 'gst')?.value ?? 0);
      const newTotal = Math.round((newSubtotal + tax) * 100) / 100;
      if (newTotal !== oldTotal) addAuditEvent({ invoiceId: invoice.id, actor: 'TrustLayer Demo Engine', action: 'Totals recalculated', previousValue: String(oldTotal), newValue: String(newTotal), reason: 'Deterministic subtotal and tax arithmetic', evidence: field.source });
    }
    if (fieldKey === 'total' && field.confidence === 'Unreadable') addAuditEvent({ invoiceId: invoice.id, actor: 'Finance Manager', action: 'Exception resolved', previousValue: 'Unreadable Field: Open', newValue: 'Manually entered and verified', reason: 'Value checked against clearer source evidence', evidence: field.source });
    setActiveModal(null); toast('Field corrected and audit event recorded');
  };

  const replaceDocument = (file?: File) => {
    if (!file) return;
    if (!['application/pdf', 'image/png', 'image/jpeg'].includes(file.type) && !/\.(pdf|png|jpe?g)$/i.test(file.name)) { toast('Unsupported format. Upload a PDF, PNG or JPG.', 'error'); return; }
    if (file.size > 10 * 1024 * 1024) { toast('File is larger than 10 MB.', 'error'); return; }
    const previous = invoice.sourceDocument;
    updateInvoice(invoice.id, current => ({ ...current, sourceDocument: file.name }));
    addAuditEvent({ invoiceId: invoice.id, actor: 'Finance Manager', action: 'Invoice document replaced', previousValue: previous, newValue: file.name, reason: 'Clearer source provided; fields remain subject to human verification', evidence: file.name });
    toast('Document replaced. Please verify fields; no OCR is connected.');
  };

  const confirmOverride = () => {
    if (!overrideReason) { toast('Select an override reason.', 'error'); return; }
    updateInvoice(invoice.id, current => ({
      ...current, recommendationHeld: false, status: 'Awaiting Approval', approvalState: 'Pending Approval',
    }));
    addAuditEvent({ invoiceId: invoice.id, actor: 'Finance Manager', action: 'Recommendation overridden', previousValue: invoice.recommendation, newValue: 'Proceed through authorised review', reason: `${overrideReason}. ${overrideNote}`.trim(), evidence: 'Human review decision' });
    addAuditEvent({ invoiceId: invoice.id, actor: 'Finance Manager', action: 'Override reason submitted', previousValue: '', newValue: overrideReason, reason: overrideNote, evidence: 'Human review decision' });
    setActiveModal(null); toast('Override recorded');
  };

  const approve = () => {
    const unresolved = invoice.exceptions.filter(e => e.status !== 'Resolved' && e.severity === 'Critical' && e.type !== 'Conflicting Approval Rule');
    if (unresolved.length) { toast('Resolve critical conflicts before approval.', 'error'); return; }
    updateInvoice(invoice.id, current => ({
      ...current, status: 'Approved for Next Stage', approvalState: 'Approved for Next Stage',
      exceptions: current.scenario === 'High Value' ? current.exceptions.map(e => e.type === 'Conflicting Approval Rule' ? { ...e, status: 'Resolved' as const } : e) : current.exceptions,
    }));
    if (invoice.scenario === 'High Value') addAuditEvent({ invoiceId: invoice.id, actor: 'Finance Manager', action: 'Exception resolved', previousValue: 'Approval threshold exceeded', newValue: 'Human approval recorded', reason: 'Explicit approval for next workflow stage', evidence: 'Configured demo approval threshold' });
    addAuditEvent({ invoiceId: invoice.id, actor: 'Finance Manager', action: 'Invoice approved', previousValue: 'Awaiting approval', newValue: 'Approved for Next Stage', reason: 'Explicit human confirmation', evidence: 'Review evidence and exception state' });
    setActiveModal(null); toast('Invoice approved for the next stage');
  };

  const reject = () => {
    if (!rejectReason.trim()) { toast('A rejection reason is required.', 'error'); return; }
    updateInvoice(invoice.id, current => ({ ...current, status: 'Rejected', approvalState: 'Rejected' }));
    addAuditEvent({ invoiceId: invoice.id, actor: 'Finance Manager', action: 'Invoice rejected', previousValue: invoice.approvalState, newValue: 'Rejected', reason: rejectReason, evidence: invoice.sourceDocument });
    setActiveModal(null); toast('Invoice rejected');
  };

  const clarification = () => {
    updateInvoice(invoice.id, current => ({ ...current, exceptions: current.exceptions.map(e => e.status === 'Open' ? { ...e, status: 'Clarification Requested' as const } : e) }));
    addAuditEvent({ invoiceId: invoice.id, actor: 'Finance Manager', action: 'Clarification requested', previousValue: 'Open', newValue: 'Clarification Requested', reason: clarifyReason || 'Supporting evidence requested', evidence: invoice.sourceDocument });
    setActiveModal(null); toast('Clarification requested');
  };

  const resolveConflict = () => {
    const selectedException = invoice.exceptions.find(e => e.id === resolveExceptionId);
    if (!resolutionReason.trim() || !resolutionSource || !selectedException) { toast('Choose a supporting source and add a reason before resolving.', 'error'); return; }
    updateInvoice(invoice.id, current => {
      const nextExceptions = current.exceptions.map(e => e.id === resolveExceptionId ? { ...e, status: 'Resolved' as const } : e);
      let nextFields = current.fields;
      if (selectedException.type === 'Quantity Mismatch') {
        nextFields = current.fields.map(field => field.key === 'quantity' ? { ...field, verification: 'Verified' as const } : field);
      }
      const hasOpen = nextExceptions.some(e => e.status === 'Open');
      return { ...current, fields: nextFields, exceptions: nextExceptions, status: hasOpen ? current.status : 'Resolved' };
    });
    addAuditEvent({ invoiceId: invoice.id, actor: 'Finance Manager', action: 'Exception resolved', previousValue: selectedException.description, newValue: `Resolved using ${resolutionSource}`, reason: resolutionReason, evidence: `${selectedException.sourceA} | ${selectedException.sourceB}` });
    setActiveModal(null); toast('Exception resolved explicitly');
    setResolutionReason(''); setResolutionSource(''); setResolveExceptionId('');
  };

  return <AppShell title={`Invoice Review — ${invoice.invoiceNumber}`} description="Review extracted details, evidence and exceptions before approval">
    <div className="review-toolbar"><button className="back-link" onClick={() => navigate('/invoices')}><ArrowLeft size={16} /> Invoices</button><div><StatusBadge status={invoice.status} />{invoice.exceptions.some(e => e.severity === 'Critical' && e.status === 'Open') && <StatusBadge status="High Priority" />}</div></div>
    <div className="three-panel">
      <section className="review-panel document-panel">
        <div className="review-panel-header"><div><span className="eyebrow">ORIGINAL DOCUMENT</span><h3>{invoice.sourceDocument}</h3></div><button className="icon-button" title="Replace document" onClick={() => replaceRef.current?.click()}><Upload size={16} /></button><input ref={replaceRef} className="hidden" type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e => replaceDocument(e.target.files?.[0])} /></div>
        <div className="document-viewer" style={{ '--zoom': `${zoom}%` } as React.CSSProperties}>
          <div className="paper-invoice">
            <div className="paper-header"><div className="paper-logo"><Building2 size={18} /> {invoice.vendorName}</div><span>TAX INVOICE</span></div>
            <div className="paper-meta"><div><small>Invoice No.</small><strong>{invoice.invoiceNumber}</strong></div><div><small>Invoice Date</small><strong>{invoice.invoiceDate}</strong></div></div>
            <div className="paper-line"></div>
            <table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody><tr><td>Office supplies and services</td><td>{invoice.fields.find(f => f.key === 'quantity')?.value || '—'}</td><td>Variable</td><td>{displayInvoiceTotal(invoice)}</td></tr></tbody></table>
            <div className="paper-total"><span>Subtotal</span><strong>{invoice.fields.find(f => f.key === 'subtotal')?.value ? formatINR(Number(invoice.fields.find(f => f.key === 'subtotal')?.value)) : '—'}</strong><span>GST</span><strong>{invoice.fields.find(f => f.key === 'gst')?.value ? formatINR(Number(invoice.fields.find(f => f.key === 'gst')?.value)) : '—'}</strong><span>Total</span><strong>{displayInvoiceTotal(invoice)}</strong></div>
          </div>
        </div>
        <div className="document-controls"><button onClick={() => setZoom(z => Math.max(70, z - 10))}><ZoomOut size={15} /></button><span>{zoom}%</span><button onClick={() => setZoom(z => Math.min(130, z + 10))}><ZoomIn size={15} /></button><button onClick={() => setZoom(100)}><RefreshCw size={15} /></button></div>
      </section>

      <section className="review-panel details-panel">
        <div className="review-panel-header"><span className="eyebrow">EXTRACTED DETAILS</span><span className="text-chip"><BadgeCheck size={14} /> Evidence linked</span></div>
        {invoice.scenario === 'Low Confidence' && invoice.exceptions.some(e => e.type === 'Unreadable Field' && e.status === 'Open') && <div className="unreadable-notice"><strong>Needs review — We couldn't read this value reliably.</strong><p>The total amount is partially unreadable. We have not guessed the missing digits. Please upload a clearer document or enter the amount manually.</p><button onClick={() => replaceRef.current?.click()}>Upload clearer invoice</button><button onClick={() => openField('total', '')}>Enter value manually</button></div>}
        <div className="field-list">{invoice.fields.map(field =>
          <div className="field-row" key={field.key}>
            <div className="field-copy"><span>{field.label}</span><strong>{field.value || 'Not readable'}</strong><small><ShieldCheck size={11} /> {field.source}</small></div>
            <div className="field-meta"><span className={`confidence ${field.confidence.toLowerCase().replaceAll(' ', '-')}`}>{field.confidence}</span><span className="verification-label">{field.verification}</span>{field.originalValue !== field.value && <small>Original: {field.originalValue || '(unreadable)'}</small>}<button onClick={() => openField(field.key, field.value)}><Edit3 size={13} /> Edit</button></div>
          </div>)}</div>
      </section>

      <section className="review-panel exceptions-panel">
        <div className="review-panel-header"><span className="eyebrow">VERIFICATION & EXCEPTIONS</span></div>
        {invoice.scenario === 'Human Override' && invoice.recommendationHeld && <div className="recommendation-card"><div className="recommendation-icon"><AlertTriangle size={16} /></div><div><strong>AI Recommendation</strong><p>{invoice.recommendation}</p><button onClick={() => setActiveModal('override')}>Override recommendation <ChevronRight size={14} /></button></div></div>}
        {invoice.exceptions.map(exception => <article className="exception-card" key={exception.id}>
          <div className="exception-head"><span className={`priority-dot ${exception.severity.toLowerCase().replace(' ', '-')}`}></span><strong>{exception.type}</strong><small>{exception.severity}</small></div>
          <p>{exception.description}</p>
          {exception.type.includes('Mismatch') || exception.type.includes('Quantity') ? <div className="conflict-comparison"><div><small>Invoice source</small><strong>{exception.sourceA}</strong></div><div><small>Supporting source</small><strong>{exception.sourceB}</strong></div></div> : <div className="source-line"><span>Source A</span><strong>{exception.sourceA}</strong><span>Source B</span><strong>{exception.sourceB}</strong></div>}
          <div className="exception-footer"><span><strong>Difference:</strong> {exception.difference}</span><StatusBadge status={exception.status} /></div>
          {exception.status === 'Open' && <button className="exception-action" onClick={() => { if (invoice.scenario === 'High Value') setActiveModal('approval'); else { setResolveExceptionId(exception.id); setActiveModal('resolve'); } }}>{exception.suggestedAction} <ChevronRight size={14} /></button>}
        </article>)}
      </section>
    </div>
    <footer className="review-footer"><button className="danger-button" onClick={() => setActiveModal('reject')}>Reject</button><button className="secondary-button" onClick={() => setActiveModal('clarify')}><CircleHelp size={15} /> Request Clarification</button><button className="primary-button" onClick={() => setActiveModal('approval')}>Approve <Check size={16} /></button></footer>

    {activeModal === 'field' && <Modal title={`Edit ${invoice.fields.find(f => f.key === fieldKey)?.label}`} onClose={() => setActiveModal(null)}><div className="modal-body"><label>Corrected value<input value={fieldValue} onChange={e => setFieldValue(e.target.value)} /></label><p className="helper">The original extracted value will be preserved in the audit history.</p></div><div className="modal-footer"><button className="secondary-button" onClick={() => setActiveModal(null)}>Cancel</button><button className="primary-button" onClick={saveField}>Save correction</button></div></Modal>}
    {activeModal === 'override' && <Modal title="You're overriding the AI recommendation." onClose={() => setActiveModal(null)}><div className="modal-body"><div className="warning-callout"><AlertTriangle size={17} /><p>The system recommended holding this invoice for review. You have chosen a different action.</p></div><label>Reason<select value={overrideReason} onChange={e => setOverrideReason(e.target.value)}><option value="">Select a reason</option>{['Supporting information verified separately','AI recommendation is incorrect','Existing business exception','Incorrect source information','Other'].map(r => <option key={r}>{r}</option>)}</select></label><label>Optional note<textarea value={overrideNote} onChange={e => setOverrideNote(e.target.value)} /></label></div><div className="modal-footer"><button className="secondary-button" onClick={() => setActiveModal(null)}>Keep original recommendation</button><button className="primary-button" onClick={confirmOverride}>Confirm Override</button></div></Modal>}
    {activeModal === 'approval' && <Modal title={invoice.scenario === 'High Value' ? 'Human approval required — High-value transaction.' : 'Approve for next workflow stage?'} onClose={() => setActiveModal(null)}><div className="modal-body"><div className="approval-confirm"><WalletCards size={22} /><div><strong>{formatINR(invoice.total)}</strong><span>{invoice.vendorName}</span></div></div>{invoice.scenario === 'High Value' && <p>This invoice exceeds your configured approval threshold of ₹1,00,000.</p>}<p>AI verification is not payment authorisation. Review the invoice and supporting records before approving the next step.</p><p className="helper"><strong>You're approving this invoice for the next workflow stage. No payment will be initiated by this prototype.</strong></p></div><div className="modal-footer"><button className="secondary-button" onClick={() => setActiveModal(null)}>Cancel</button><button className="primary-button" onClick={approve}>Approve for Next Stage</button></div></Modal>}
    {activeModal === 'reject' && <Modal title="Reject this invoice?" onClose={() => setActiveModal(null)}><div className="modal-body"><p>This records a human rejection. No payment action is taken.</p><label>Reason for rejection<textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} /></label></div><div className="modal-footer"><button className="secondary-button" onClick={() => setActiveModal(null)}>Cancel</button><button className="danger-button" onClick={reject}>Reject Invoice</button></div></Modal>}
    {activeModal === 'clarify' && <Modal title="Request clarification" onClose={() => setActiveModal(null)}><div className="modal-body"><label>What needs clarification?<textarea value={clarifyReason} onChange={e => setClarifyReason(e.target.value)} placeholder="Describe the missing or conflicting evidence" /></label></div><div className="modal-footer"><button className="secondary-button" onClick={() => setActiveModal(null)}>Cancel</button><button className="primary-button" onClick={clarification}>Request Clarification</button></div></Modal>}
    {activeModal === 'resolve' && <Modal title="Resolve exception explicitly" onClose={() => setActiveModal(null)}><div className="modal-body"><div className="warning-callout"><AlertTriangle size={17} /><p>Both original records remain preserved. Select the source that supports your decision and add a reason.</p></div><label>Supporting source<select value={resolutionSource} onChange={e => setResolutionSource(e.target.value)}><option value="">Select source</option><option>Invoice</option><option>Purchase Order</option><option>Other supporting evidence</option></select></label><label>Resolution reason<textarea value={resolutionReason} onChange={e => setResolutionReason(e.target.value)} /></label></div><div className="modal-footer"><button className="secondary-button" onClick={() => setActiveModal(null)}>Cancel</button><button className="primary-button" onClick={resolveConflict}>Confirm Resolution</button></div></Modal>}
  </AppShell>;
}

function ExceptionsPage() {
  const { invoices, updateInvoice, addAuditEvent, toast } = useStore();
  const navigate = useNavigate();
  const [priority, setPriority] = useState('All');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');
  const [search, setSearch] = useState('');
  const [resolutionReason, setResolutionReason] = useState('');
  const [resolutionSource, setResolutionSource] = useState('');
  const [resolving, setResolving] = useState<{ invoiceId: string; exceptionId: string } | null>(null);
  const [evidence, setEvidence] = useState<{ invoiceId: string; exceptionId: string } | null>(null);
  const exceptions = invoices.flatMap(i => i.exceptions.map(e => ({ ...e, invoice: i })));
  const types = [...new Set(exceptions.map(e => e.type))];
  const filtered = exceptions.filter(e =>
    (priority === 'All' || e.severity === priority) &&
    (status === 'All' || e.status === status) &&
    (type === 'All' || e.type === type) &&
    `${e.invoice.id} ${e.invoice.vendorName} ${e.invoice.invoiceNumber} ${e.type} ${e.description}`.toLowerCase().includes(search.toLowerCase())
  );
  const openCount = exceptions.filter(e => e.status === 'Open').length;
  const criticalCount = exceptions.filter(e => e.severity === 'Critical' && e.status === 'Open').length;
  const reviewCount = exceptions.filter(e => e.severity === 'Needs Review' && e.status === 'Open').length;
  const infoCount = exceptions.filter(e => e.severity === 'Informational').length;

  const resolve = () => {
    if (!resolutionReason.trim() || !resolutionSource || !resolving) { toast('Select a source and enter a resolution reason.', 'error'); return; }
    const { invoiceId, exceptionId } = resolving;
    const selected = exceptions.find(e => e.id === exceptionId);
    if (!selected) return;
    updateInvoice(invoiceId, current => {
      const nextExceptions = current.exceptions.map(e => e.id === exceptionId ? { ...e, status: 'Resolved' as const } : e);
      let fields = current.fields;
      if (selected.type === 'Quantity Mismatch') {
        fields = fields.map(field => field.key === 'quantity' ? { ...field, verification: 'Verified' as const } : field);
      }
      const hasOpen = nextExceptions.some(e => e.status === 'Open');
      return { ...current, fields, exceptions: nextExceptions, status: hasOpen ? current.status : 'Resolved' };
    });
    addAuditEvent({ invoiceId, actor: 'Finance Manager', action: 'Exception resolved', previousValue: 'Open', newValue: `Resolved using ${resolutionSource}`, reason: resolutionReason, evidence: `${selected.sourceA} | ${selected.sourceB}` });
    toast('Exception resolved with reason');
    setResolving(null); setResolutionReason(''); setResolutionSource('');
  };

  return <AppShell title="Exceptions" description="Prioritised discrepancies requiring human attention">
    <div className="metrics-grid exception-metrics"><MetricCard label="Total Exceptions" value={exceptions.length} change={`${openCount} currently open`} tone="violet" /><MetricCard label="Critical" value={criticalCount} change="Open critical issues" tone="red" /><MetricCard label="Needs Review" value={reviewCount} change="Require verification" tone="amber" /><MetricCard label="Informational" value={infoCount} change="No critical action" tone="green" /></div>
    <div className="exception-toolbar"><label className="search-box"><Search size={16} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search invoice, vendor or exception" /></label><select value={type} onChange={e => setType(e.target.value)} aria-label="Exception type filter"><option>All</option>{types.map(item => <option key={item}>{item}</option>)}</select><select value={priority} onChange={e => setPriority(e.target.value)} aria-label="Priority filter"><option>All</option><option>Critical</option><option>Needs Review</option><option>Informational</option></select><select value={status} onChange={e => setStatus(e.target.value)} aria-label="Exception status filter"><option>All</option><option>Open</option><option>Resolved</option><option>Clarification Requested</option></select></div>
    <div className="exception-centre-grid">{filtered.map(e => <article className="exception-centre-card" key={e.id}>
      <div className="exception-card-top"><span className={`priority-chip ${e.severity.toLowerCase().replace(' ', '-')}`}>{e.severity}</span><StatusBadge status={e.status} /></div>
      <h3>{e.type}</h3><p className="exception-invoice">{e.invoice.vendorName} · {e.invoice.invoiceNumber}</p><p>{e.description}</p>
      <div className="source-grid"><div><small>Source A</small><strong>{e.sourceA}</strong></div><div><small>Source B</small><strong>{e.sourceB}</strong></div></div>
      <div className="exception-difference"><strong>Difference</strong><span>{e.difference}</span></div>
      <div className="card-actions"><button className="secondary-button" onClick={() => navigate(`/review/${e.invoiceId}`)}>View Invoice</button><button className="secondary-button" onClick={() => setEvidence({ invoiceId: e.invoiceId, exceptionId: e.id })}>Review Evidence</button>{e.status === 'Open' && <button className="primary-button" onClick={() => setResolving({ invoiceId: e.invoiceId, exceptionId: e.id })}>Resolve with Reason</button>}</div>
    </article>)}</div>
    {!filtered.length && <div className="empty-state"><CheckCircle2 size={28} /><h3>No exceptions match these filters</h3></div>}
    {resolving && <Modal title="Resolve with reason" onClose={() => setResolving(null)}><div className="modal-body"><p>Original source values remain preserved. Record the evidence supporting this resolution.</p><label>Supporting source<select value={resolutionSource} onChange={e => setResolutionSource(e.target.value)}><option value="">Select source</option><option>Invoice</option><option>Purchase Order</option><option>Other supporting evidence</option></select></label><label>Resolution reason<textarea value={resolutionReason} onChange={e => setResolutionReason(e.target.value)} autoFocus /></label></div><div className="modal-footer"><button className="secondary-button" onClick={() => setResolving(null)}>Cancel</button><button className="primary-button" onClick={resolve}>Confirm Resolution</button></div></Modal>}
    {evidence && (() => { const item = exceptions.find(e => e.id === evidence.exceptionId); return item ? <Modal title="Exception evidence" onClose={() => setEvidence(null)}><div className="modal-body"><span className="priority-chip critical">{item.severity}</span><h3>{item.type} · {item.invoice.invoiceNumber}</h3><p>{item.description}</p><div className="source-grid"><div><small>Source A</small><strong>{item.sourceA}</strong></div><div><small>Source B</small><strong>{item.sourceB}</strong></div></div><p><strong>Difference:</strong> {item.difference}</p><p className="helper">This explanation is generated from synthetic structured demo records.</p></div><div className="modal-footer"><button className="secondary-button" onClick={() => setEvidence(null)}>Close</button><button className="primary-button" onClick={() => navigate(`/review/${item.invoiceId}`)}>Open Invoice Review</button></div></Modal> : null; })()}
  </AppShell>;
}

function ApprovalsPage() {
  const { invoices } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'Pending' | 'Approved' | 'Rejected' | 'All'>('Pending');
  const [search, setSearch] = useState('');
  const [vendor, setVendor] = useState('All');
  const [risk, setRisk] = useState('All');
  const [dateRange, setDateRange] = useState('All dates');
  const [sort, setSort] = useState('Newest first');
  const vendors = [...new Set(invoices.filter(i => i.approvalState !== 'Not Required').map(i => i.vendorName))];
  const approvalInvoices = invoices.filter(i => {
    const tabMatch = tab === 'All' || (tab === 'Pending' && i.approvalState === 'Pending Approval') || (tab === 'Approved' && i.approvalState === 'Approved for Next Stage') || (tab === 'Rejected' && i.approvalState === 'Rejected');
    const riskMatch = risk === 'All' || (risk === 'Critical' && i.exceptions.some(e => e.severity === 'Critical' && e.status === 'Open')) || (risk === 'Needs Review' && i.exceptions.some(e => e.severity === 'Needs Review' && e.status === 'Open'));
    const date = new Date(i.invoiceDate).getTime();
    const dateMatch = dateRange === 'All dates' || (dateRange === 'This month' && i.invoiceDate.slice(0, 7) === sessionMonth) || (dateRange === 'Last 7 days' && sessionTimestamp - date <= 7 * 24 * 60 * 60 * 1000);
    return i.approvalState !== 'Not Required' && tabMatch && riskMatch && dateMatch && (vendor === 'All' || vendor === i.vendorName) && `${i.id} ${i.vendorName} ${i.invoiceNumber}`.toLowerCase().includes(search.toLowerCase());
  }).sort((a,b) => sort === 'Highest amount' ? b.total - a.total : b.invoiceDate.localeCompare(a.invoiceDate));
  const pendingCount = invoices.filter(i => i.approvalState === 'Pending Approval').length;
  const approvedCount = invoices.filter(i => i.approvalState === 'Approved for Next Stage').length;
  const rejectedCount = invoices.filter(i => i.approvalState === 'Rejected').length;
  return <AppShell title="Approvals" description="Human decisions for invoices moving to the next stage">
    <div className="metrics-grid approvals-metrics"><MetricCard label="Pending Approvals" value={pendingCount} change="Awaiting human decision" tone="violet" /><MetricCard label="Approved" value={approvedCount} change="Next stage only" tone="green" /><MetricCard label="Rejected" value={rejectedCount} change="Local demo decisions" tone="red" /><MetricCard label="Avg. Decision Time" value="—" change="Not enough decision history" tone="blue" /></div>
    <section className="panel table-panel">
      <div className="approval-tabs">{(['Pending','Approved','Rejected','All'] as const).map(name => <button className={tab === name ? 'active' : ''} key={name} onClick={() => setTab(name)}>{name} <span>{name === 'Pending' ? pendingCount : name === 'Approved' ? approvedCount : name === 'Rejected' ? rejectedCount : pendingCount + approvedCount + rejectedCount}</span></button>)}</div>
      <div className="table-toolbar"><label className="search-box"><Search size={16} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search invoice, vendor or amount" /></label><select value={dateRange} onChange={e => setDateRange(e.target.value)}><option>All dates</option><option>This month</option><option>Last 7 days</option></select><select value={risk} onChange={e => setRisk(e.target.value)}><option>All</option><option>Critical</option><option>Needs Review</option></select><select value={vendor} onChange={e => setVendor(e.target.value)}><option>All</option>{vendors.map(v => <option key={v}>{v}</option>)}</select><select value={sort} onChange={e => setSort(e.target.value)}><option>Newest first</option><option>Highest amount</option></select></div>
      <div className="invoice-table-wrap"><table className="invoice-table"><thead><tr><th>Invoice</th><th>Vendor</th><th>Amount</th><th>Risk / Exceptions</th><th>Approval State</th><th>Submitted</th><th>Actions</th></tr></thead>
      <tbody>{approvalInvoices.map(i => <tr key={i.id}><td><strong>{i.invoiceNumber}</strong><small className="table-subtext">{i.id}</small></td><td>{i.vendorName}</td><td>{displayInvoiceTotal(i)}</td><td><StatusBadge status={i.exceptions.some(e => e.severity === 'Critical' && e.status === 'Open') ? 'Critical Exception' : i.exceptions.some(e => e.status === 'Open') ? 'Needs Review' : 'No open exception'} /></td><td><StatusBadge status={i.approvalState} /></td><td>{i.invoiceDate}</td><td><button className="table-action" onClick={() => navigate(`/review/${i.id}`)}>{i.approvalState === 'Pending Approval' ? 'Review & Decide' : 'View'}</button></td></tr>)}</tbody></table></div>
      {!approvalInvoices.length && <div className="empty-state"><ClipboardCheck size={28} /><h3>No approvals match these filters</h3></div>}
    </section>
  </AppShell>;
}

function scenarioLabel(scenario: Invoice['scenario']) {
  switch (scenario) {
    case 'High Confidence': return 'High Confidence Invoice';
    case 'Low Confidence': return 'Low Confidence / Unreadable Invoice';
    case 'Conflict': return 'Conflicting Invoice & Purchase Order';
    case 'Human Override': return 'Human Override';
    case 'High Value': return 'High-Value Approval';
  }
}

function scenarioDescription(scenario: Invoice['scenario']) {
  switch (scenario) {
    case 'High Confidence': return 'Clean invoice with evidence-linked values and consistent arithmetic.';
    case 'Low Confidence': return 'Partially unreadable amount; no missing digits are guessed.';
    case 'Conflict': return 'Invoice quantity is 100; the supporting purchase order lists 80.';
    case 'Human Override': return 'Override the hold recommendation and record a reason.';
    case 'High Value': return 'Above the configurable demo threshold; requires explicit human approval.';
  }
}

function AuditHistoryPage() {
  const { auditEvents } = useStore();
  const [search, setSearch] = useState('');
  const [invoice, setInvoice] = useState('All');
  const [action, setAction] = useState('All');
  const [actor, setActor] = useState('All');
  const [dateRange, setDateRange] = useState('All dates');
  const [sortOrder, setSortOrder] = useState('Newest first');
  const [selectedId, setSelectedId] = useState(auditEvents[0]?.id ?? '');
  const invoices = [...new Set(auditEvents.map(e => e.invoiceId))];
  const actions = [...new Set(auditEvents.map(e => e.action))];
  const actors = [...new Set(auditEvents.map(e => e.actor))];
  const filtered = auditEvents.filter(e =>
    (invoice === 'All' || e.invoiceId === invoice) &&
    (action === 'All' || e.action === action) &&
    (actor === 'All' || e.actor === actor) &&
    (dateRange === 'All dates' || (dateRange === 'Today' && new Date(e.timestamp).toDateString() === sessionClock.toDateString()) || (dateRange === 'Last 7 days' && sessionTimestamp - new Date(e.timestamp).getTime() <= 7 * 24 * 60 * 60 * 1000)) &&
    `${e.id} ${e.invoiceId} ${e.actor} ${e.action} ${e.reason}`.toLowerCase().includes(search.toLowerCase())
  ).sort((a,b) => sortOrder === 'Newest first' ? b.timestamp.localeCompare(a.timestamp) : a.timestamp.localeCompare(b.timestamp));
  const selected = filtered.find(e => e.id === selectedId) ?? filtered[0];
  const approvalEvents = auditEvents.filter(e => e.action.toLowerCase().includes('approv')).length;
  const correctionEvents = auditEvents.filter(e => e.action.toLowerCase().includes('correct')).length;
  const overrideEvents = auditEvents.filter(e => e.action.toLowerCase().includes('overrid')).length;
  return <AppShell title="Audit History" description="Every meaningful correction and decision is recorded">
    <div className="metrics-grid audit-metrics"><MetricCard label="Total Events" value={auditEvents.length} change="Append-only local history" tone="violet" /><MetricCard label="Approvals" value={approvalEvents} change="Human workflow decisions" tone="green" /><MetricCard label="Corrections" value={correctionEvents} change="Field edits recorded" tone="amber" /><MetricCard label="Overrides" value={overrideEvents} change="Reasoned human decisions" tone="red" /></div>
    <div className="table-toolbar audit-toolbar"><label className="search-box"><Search size={16} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search invoice ID, vendor or action" /></label><select value={dateRange} onChange={e => setDateRange(e.target.value)} aria-label="Date filter"><option>All dates</option><option>Today</option><option>Last 7 days</option></select><select value={action} onChange={e => setAction(e.target.value)} aria-label="Action filter"><option>All</option>{actions.map(a => <option key={a}>{a}</option>)}</select><select value={invoice} onChange={e => setInvoice(e.target.value)} aria-label="Invoice filter"><option>All</option>{invoices.map(i => <option key={i}>{i}</option>)}</select><select value={actor} onChange={e => setActor(e.target.value)} aria-label="Actor filter"><option>All</option>{actors.map(a => <option key={a}>{a}</option>)}</select><select value={sortOrder} onChange={e => setSortOrder(e.target.value)} aria-label="Sort order"><option>Newest first</option><option>Oldest first</option></select></div>
    <div className="audit-layout">
      <section className="panel audit-panel">
        <div className="panel-header"><div><h2>Audit Timeline</h2><p>Chronological record of all actions and changes</p></div><span className="status-badge grey">Newest first</span></div>
        <div className="audit-timeline">{filtered.map(e => <button className={`audit-event ${selected?.id === e.id ? 'selected' : ''}`} key={e.id} onClick={() => setSelectedId(e.id)}><span className="audit-node"><Check size={12} /></span><div><div className="audit-event-head"><strong>{e.action}</strong><time>{new Date(e.timestamp).toLocaleString('en-IN')}</time></div><p><span>{e.invoiceId}</span> · {e.newValue || e.reason}</p><small>{e.actor} · {e.evidence}</small></div></button>)}</div>
        {!filtered.length && <div className="empty-state"><History size={26} /><h3>No audit events match</h3></div>}
      </section>
      {selected && <aside className="panel event-details"><div className="panel-header"><div><h2>Event Details</h2><p>Complete information about the selected event</p></div><span className="audit-node"><Check size={12} /></span></div><div className="event-detail-body"><h3>{selected.action}</h3><p>{selected.newValue || selected.reason}</p><dl><dt>Event ID</dt><dd>{selected.id}</dd><dt>Invoice ID</dt><dd>{selected.invoiceId}</dd><dt>Action</dt><dd>{selected.action}</dd><dt>Actor</dt><dd>{selected.actor}</dd><dt>Previous State</dt><dd>{selected.previousValue || '—'}</dd><dt>New State</dt><dd>{selected.newValue || '—'}</dd><dt>Reason</dt><dd>{selected.reason || 'No reason supplied'}</dd><dt>Timestamp</dt><dd>{new Date(selected.timestamp).toLocaleString('en-IN')}</dd><dt>Evidence</dt><dd>{selected.evidence || '—'}</dd></dl></div></aside>}
    </div>
  </AppShell>;
}

function TestDataPage() {
  const { invoices, exportData, importData, resetData, toast } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const scenarioInvoices = seedInvoices.map(seed => invoices.find(item => item.id === seed.id) ?? invoices.find(item => item.scenario === seed.scenario)).filter((item): item is Invoice => Boolean(item));
  const download = () => {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'trust-saathi-demo-data.json'; link.click(); URL.revokeObjectURL(url); toast('Current demo data exported');
  };
  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const result = validateStoreData(parsed);
      if (!result.valid) { toast(result.message, 'error'); return; }
      importData(result.data);
      toast(`Imported ${result.data.invoices.length} invoices`);
    } catch (error) {
      if (error instanceof SyntaxError) toast('The selected file is not valid JSON. Existing data was not changed.', 'error');
      else toast('The file could not be read. Existing data was not changed.', 'error');
    }
  };
  const reset = () => { resetData(); setConfirmReset(false); toast('Demo data reset to the original scenarios'); };
  return <AppShell title="Test Data" description="Manage synthetic demo records and scenario fixtures">
    <div className="demo-info-banner"><ShieldCheck size={18} /><strong>Demo Mode</strong><span>You are using synthetic data for evaluation and demonstration. No real financial data is used.</span></div>
    <div className="test-grid">
      <section className="panel test-card"><div className="test-icon"><Download size={20} /></div><h2>Download Data</h2><p>Get the original sample dataset to explore all five scenarios.</p><button className="secondary-button" onClick={() => { const blob = new Blob([JSON.stringify({ invoices: seedInvoices, auditEvents: seedAuditEvents }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href=url; link.download='trust-layer-sample-data.json'; link.click(); URL.revokeObjectURL(url); toast('Original sample dataset downloaded'); }}>Download Sample</button></section>
      <section className="panel test-card"><div className="test-icon"><Download size={20} /></div><h2>Export Current Data</h2><p>Export the current local state, including corrections and audit decisions.</p><button className="primary-button" onClick={download}>Export JSON</button></section>
      <section className="panel test-card"><div className="test-icon"><Upload size={20} /></div><h2>Import Data</h2><p>Load a valid TrustLayer JSON dataset. Invalid data will be rejected.</p><input ref={fileRef} className="hidden" type="file" accept=".json,application/json" onChange={e => importFile(e.target.files?.[0])} /><button className="secondary-button" onClick={() => fileRef.current?.click()}><Upload size={15} /> Import JSON</button></section>
      <section className="panel test-card danger-card"><div className="test-icon"><RefreshCw size={20} /></div><h2>Reset Demo Data</h2><p>Restore all original scenarios and remove local corrections and audit changes.</p><button className="danger-button" onClick={() => setConfirmReset(true)}>Reset Demo Data</button></section>
    </div>
    <section className="panel scenario-list"><div className="panel-header"><div><h2>Five Demo Scenarios</h2><p>Pre-configured synthetic situations for invoice review</p></div><span className="status-badge grey">{scenarioInvoices.length} scenarios · synthetic records</span></div>{[...scenarioInvoices].sort((a,b) => ['Low Confidence','High Confidence','Conflict','Human Override','High Value'].indexOf(a.scenario) - ['Low Confidence','High Confidence','Conflict','Human Override','High Value'].indexOf(b.scenario)).map((i, index) => <button key={i.id} onClick={() => navigate(`/review/${i.id}`)}><span className="scenario-number">0{index + 1}</span><span className="scenario-icon"><FileText size={16} /></span><div><strong>{scenarioLabel(i.scenario)}</strong><small>{scenarioDescription(i.scenario)}</small></div><StatusBadge status={i.status} /><span className="open-scenario">Open Scenario <ArrowRight size={13} /></span></button>)}</section>
    {confirmReset && <Modal title="Reset all demo data?" onClose={() => setConfirmReset(false)}><div className="modal-body"><p>This removes local corrections and audit events created during this session, then restores the original synthetic records.</p></div><div className="modal-footer"><button className="secondary-button" onClick={() => setConfirmReset(false)}>Cancel</button><button className="danger-button" onClick={reset}>Confirm Reset</button></div></Modal>}
  </AppShell>;
}

function AppRoutes() {
  return <Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/tour" element={<DemoTourPage />} />
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/invoices" element={<InvoicesPage />} />
    <Route path="/review/:id" element={<InvoiceReviewPage />} />
    <Route path="/exceptions" element={<ExceptionsPage />} />
    <Route path="/approvals" element={<ApprovalsPage />} />
    <Route path="/audit" element={<AuditHistoryPage />} />
    <Route path="/test-data" element={<TestDataPage />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

export default function App() {
  const { toastState } = useStore();
  return <BrowserRouter>
    <AppRoutes />
    {toastState && <div className={`toast ${toastState.tone}`}>{toastState.tone === 'success' ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}<span>{toastState.message}</span></div>}
  </BrowserRouter>;
}
