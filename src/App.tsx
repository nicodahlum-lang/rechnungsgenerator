import React, { useState, useEffect } from 'react';
import {
    LayoutDashboard, History, Plus, CheckCircle, RefreshCw, Settings, Clock, Sun, Moon
} from 'lucide-react';
import type { InvoiceData, Customer, SenderProfile, InvoiceStatus } from './types';
import { createEmptyInvoice, createInvoiceFromProfile, calculateTotals, fmt } from './types';
import Dashboard from './components/Dashboard';
import InvoiceHistory from './components/InvoiceHistory';
import InvoiceEditor from './components/InvoiceEditor';
import InvoicePreview from './components/InvoicePreview';
import RecurringTemplates from './components/RecurringTemplates';
import SenderProfileEditor from './components/SenderProfileEditor';
import DeliveryNote from './components/DeliveryNote';
import TimeTracker from './components/TimeTracker';
import type { TimeEntry } from './components/TimeTracker';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

type View = 'dashboard' | 'history' | 'editor' | 'templates' | 'settings' | 'timetracker';

const App: React.FC = () => {
    const load = <T,>(key: string, def: T): T => { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : def; } catch { return def; } };

    const [invoices, setInvoices] = useState<InvoiceData[]>(() => load('nomad_invoices', []));
    const [currentView, setCurrentView] = useState<View>('dashboard');
    const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);
    const [toast, setToast] = useState<string | null>(null);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [customers, setCustomers] = useState<Customer[]>(() => load('nomad_customers', []));
    const [templates, setTemplates] = useState<InvoiceData[]>(() => load('nomad_templates', []));
    const [senderProfile, setSenderProfile] = useState<SenderProfile | null>(() => load('nomad_sender_profile', null));
    const [timeEntries, setTimeEntries] = useState<TimeEntry[]>(() => load('nomad_time_entries', []));
    const [darkMode, setDarkMode] = useState(() => localStorage.getItem('nomad_dark_mode') !== 'light');

    useEffect(() => { localStorage.setItem('nomad_invoices', JSON.stringify(invoices)); }, [invoices]);
    useEffect(() => { localStorage.setItem('nomad_customers', JSON.stringify(customers)); }, [customers]);
    useEffect(() => { localStorage.setItem('nomad_templates', JSON.stringify(templates)); }, [templates]);
    useEffect(() => { if (senderProfile) localStorage.setItem('nomad_sender_profile', JSON.stringify(senderProfile)); }, [senderProfile]);
    useEffect(() => { localStorage.setItem('nomad_time_entries', JSON.stringify(timeEntries)); }, [timeEntries]);
    useEffect(() => { document.documentElement.classList.toggle('light-mode', !darkMode); localStorage.setItem('nomad_dark_mode', darkMode ? 'dark' : 'light'); }, [darkMode]);

    // Auto-save
    useEffect(() => {
        if (!activeInvoice) return;
        const t = setTimeout(() => setInvoices(prev => {
            const exists = prev.find(i => i.id === activeInvoice.id);
            return exists ? prev.map(i => i.id === activeInvoice.id ? activeInvoice : i) : [activeInvoice, ...prev];
        }), 2000);
        return () => clearTimeout(t);
    }, [activeInvoice]);

    // Keyboard shortcuts
    useEffect(() => {
        const h = (e: KeyboardEvent) => {
            if (!e.ctrlKey && !e.metaKey) return;
            if (e.key === 's' && currentView === 'editor' && activeInvoice) { e.preventDefault(); saveInvoice(); }
            else if (e.key === 'p' && currentView === 'editor' && activeInvoice) { e.preventDefault(); exportPDF(); }
            else if (e.key === 'n') { e.preventDefault(); createNew(); }
        };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    });

    useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 2500); return () => clearTimeout(t); } }, [toast]);

    const showToast = (msg: string) => setToast(msg);

    const nextInvoiceNumber = (prefix = 'RE') => {
        const yr = new Date().getFullYear();
        const existing = invoices.map(i => i.invoiceNumber).filter(n => n.startsWith(`${prefix}-${yr}-`))
            .map(n => parseInt(n.split('-').pop() || '0', 10)).filter(n => !isNaN(n));
        const next = existing.length > 0 ? Math.max(...existing) + 1 : 1;
        return `${prefix}-${yr}-${String(next).padStart(4, '0')}`;
    };

    const createNew = () => {
        const inv = senderProfile ? createInvoiceFromProfile(senderProfile) : createEmptyInvoice();
        inv.invoiceNumber = nextInvoiceNumber('RE');
        setActiveInvoice(inv);
        setCurrentView('editor');
    };

    const saveInvoice = () => {
        if (!activeInvoice) return;
        setInvoices(prev => {
            const exists = prev.find(i => i.id === activeInvoice.id);
            return exists ? prev.map(i => i.id === activeInvoice.id ? activeInvoice : i) : [activeInvoice, ...prev];
        });
        showToast('Gespeichert!');
    };

    const saveCustomer = (c: Customer) => {
        setCustomers(prev => { const exists = prev.find(x => x.name === c.name); return exists ? prev.map(x => x.name === c.name ? c : x) : [...prev, c]; });
        showToast('Kunde gespeichert!');
    };

    const editInvoice = (i: InvoiceData) => { setActiveInvoice(i); setCurrentView('editor'); };
    const deleteInvoice = (id: string) => { setInvoices(prev => prev.filter(i => i.id !== id)); if (activeInvoice?.id === id) setActiveInvoice(null); showToast('Gelöscht!'); };
    const deleteActiveInvoice = () => { if (activeInvoice) { deleteInvoice(activeInvoice.id); setCurrentView('history'); } };

    const changeStatus = (id: string, status: InvoiceStatus) => {
        setInvoices(prev => prev.map(i => i.id === id ? { ...i, status } : i));
        if (activeInvoice?.id === id) setActiveInvoice(prev => prev ? { ...prev, status } : prev);
    };

    const recordPayment = (id: string, amount: number) => {
        setInvoices(prev => prev.map(i => i.id === id ? { ...i, paidAmount: (i.paidAmount || 0) + amount } : i));
        showToast(`${fmt(amount)} erfasst!`);
    };

    const duplicateInvoice = (inv: InvoiceData) => {
        const dup = { ...inv, id: Date.now().toString(), invoiceNumber: nextInvoiceNumber('RE'), status: 'Entwurf' as const, paidAmount: 0, date: new Date().toISOString().split('T')[0] };
        setActiveInvoice(dup);
        setCurrentView('editor');
        showToast('Kopie erstellt!');
    };

    // Convert Angebot → Rechnung (#2)
    const convertToInvoice = (inv: InvoiceData) => {
        const converted: InvoiceData = {
            ...inv, id: Date.now().toString(), documentType: 'rechnung',
            invoiceNumber: nextInvoiceNumber('RE'), status: 'Entwurf', paidAmount: 0, dunningLevel: 0,
            date: new Date().toISOString().split('T')[0],
        };
        setActiveInvoice(converted);
        setCurrentView('editor');
        showToast('Angebot in Rechnung umgewandelt!');
    };

    // Create Dunning (#1)
    const createDunning = (inv: InvoiceData) => {
        const level = Math.min((inv.dunningLevel || 0) + 1, 3);
        const days = level === 1 ? 14 : level === 2 ? 7 : 5;
        const dueDate = new Date(); dueDate.setDate(dueDate.getDate() + days);
        const dunning: InvoiceData = {
            ...inv, id: Date.now().toString(),
            invoiceNumber: `MA-${level}-${inv.invoiceNumber.replace(/^(RE-|MA-\d-)/, '')}`,
            dunningLevel: level, status: 'Entwurf', date: new Date().toISOString().split('T')[0],
            dueDate: dueDate.toISOString().split('T')[0],
        };
        setActiveInvoice(dunning);
        setCurrentView('editor');
        showToast(`${level}. Mahnung erstellt!`);
    };

    const saveTemplate = () => { if (!activeInvoice) return; setTemplates(prev => [...prev, { ...activeInvoice, id: 'tpl_' + Date.now() }]); showToast('Vorlage gespeichert!'); };
    const createFromTemplate = (t: InvoiceData) => {
        const inv = { ...t, id: Date.now().toString(), invoiceNumber: nextInvoiceNumber('RE'), status: 'Entwurf' as const, paidAmount: 0, date: new Date().toISOString().split('T')[0] };
        setActiveInvoice(inv);
        setCurrentView('editor');
    };
    const deleteTemplate = (id: string) => setTemplates(prev => prev.filter(t => t.id !== id));

    const clearAllData = () => { localStorage.clear(); setInvoices([]); setCustomers([]); setTemplates([]); setSenderProfile(null); setTimeEntries([]); setActiveInvoice(null); setCurrentView('dashboard'); showToast('Alle Daten gelöscht!'); };

    const exportJSON = () => {
        const data = { invoices, customers, templates, senderProfile, timeEntries, exportedAt: new Date().toISOString() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob); const a = document.createElement('a');
        a.href = url; a.download = `backup-${new Date().toISOString().split('T')[0]}.json`; a.click();
    };

    const importJSON = (raw: string) => {
        try {
            const d = JSON.parse(raw);
            if (d.invoices) setInvoices(d.invoices);
            if (d.customers) setCustomers(d.customers);
            if (d.templates) setTemplates(d.templates);
            if (d.senderProfile) setSenderProfile(d.senderProfile);
            if (d.timeEntries) setTimeEntries(d.timeEntries);
            showToast('Backup importiert!');
        } catch { showToast('Ungültige Datei!'); }
    };

    const exportPDF = async () => {
        const el = document.getElementById('invoice-preview');
        if (!el) return;
        const canvas = await html2canvas(el, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const props = pdf.getImageProperties(imgData);
        const w = pdf.internal.pageSize.getWidth();
        const h = (props.height * w) / props.width;
        pdf.addImage(imgData, 'PNG', 0, 0, w, h);
        pdf.save(`${activeInvoice?.invoiceNumber || 'rechnung'}.pdf`);
        showToast('PDF exportiert!');
    };

    const exportDeliveryNote = async () => {
        const el = document.getElementById('delivery-note');
        if (!el || !activeInvoice) return;
        const canvas = await html2canvas(el, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const props = pdf.getImageProperties(imgData);
        const w = pdf.internal.pageSize.getWidth();
        const h = (props.height * w) / props.width;
        pdf.addImage(imgData, 'PNG', 0, 0, w, h);
        pdf.save(`LS-${activeInvoice.invoiceNumber}.pdf`);
        showToast('Lieferschein exportiert!');
    };

    const navItems = [
        { view: 'dashboard' as View, icon: LayoutDashboard, label: 'Dashboard' },
        { view: 'history' as View, icon: History, label: 'Archiv' },
        { view: 'timetracker' as View, icon: Clock, label: 'Zeiterfassung' },
        { view: 'templates' as View, icon: RefreshCw, label: 'Vorlagen' },
        { view: 'settings' as View, icon: Settings, label: 'Profil' },
    ];

    return (
        <div style={{ display: 'flex', minHeight: '100vh' }}>
            {/* Mobile */}
            <button className="mobile-toggle no-print" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? '✕' : '☰'}</button>
            <div className={`sidebar-overlay${mobileOpen ? ' open' : ''}`} onClick={() => setMobileOpen(false)} />

            {/* Sidebar */}
            <aside className={`no-print sidebar${mobileOpen ? ' open' : ''}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '40px' }}>
                    <div style={{ background: 'var(--accent-gradient)', padding: '8px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="4" y="2" width="12" height="16" rx="2" fill="white" opacity="0.9" /><path d="M7 6h6M7 9h6M7 12h4" stroke="#1e293b" strokeWidth="1.2" strokeLinecap="round" /><circle cx="16" cy="16" r="6" fill="#0d9488" /><text x="13.5" y="19.5" fontSize="5" fill="white" fontWeight="700">€</text></svg>
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1rem', fontWeight: 800, lineHeight: 1.2 }}>Rechnungs<span style={{ color: 'var(--primary)' }}>generator</span></h1>
                        <p style={{ fontSize: '0.6rem', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>Nomad Invoice Suite</p>
                    </div>
                </div>

                <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {navItems.map(n => (
                        <button key={n.view} onClick={() => { setCurrentView(n.view); setMobileOpen(false); }} className="nav-btn" data-active={currentView === n.view}>
                            <n.icon size={18} /> {n.label}
                        </button>
                    ))}
                    <button onClick={() => { createNew(); setMobileOpen(false); }} className="nav-btn" data-active={currentView === 'editor'}>
                        <Plus size={18} /> Neue Rechnung
                    </button>
                </nav>

                <div style={{ marginTop: 'auto' }}>
                    <button onClick={() => setDarkMode(!darkMode)} className="nav-btn" style={{ marginBottom: '10px', justifyContent: 'center' }}>
                        {darkMode ? <Sun size={16} /> : <Moon size={16} />} {darkMode ? 'Hell' : 'Dunkel'}
                    </button>
                    <div className="glass-card" style={{ padding: '14px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <p style={{ fontWeight: 600, color: '#10b981' }}>§ 19 UStG</p>
                        <p style={{ marginTop: '4px' }}>{invoices.length} Rechnungen · {templates.length} Vorlagen</p>
                    </div>
                    <div style={{ marginTop: '8px', padding: '10px 14px', fontSize: '0.65rem', color: 'var(--text-muted)', lineHeight: 1.8 }}>
                        <p style={{ fontWeight: 600, fontSize: '0.7rem', marginBottom: '4px' }}>⌨️ Shortcuts</p>
                        <p>⌘/Ctrl+S · Speichern</p>
                        <p>⌘/Ctrl+P · PDF Export</p>
                        <p>⌘/Ctrl+N · Neue Rechnung</p>
                    </div>
                </div>
            </aside>

            {/* Main */}
            <div className="main-content"
                onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
                onDrop={e => {
                    e.preventDefault();
                    const file = e.dataTransfer.files[0];
                    if (file?.name.endsWith('.json')) {
                        const r = new FileReader(); r.onload = ev => { if (ev.target?.result) importJSON(ev.target.result as string); }; r.readAsText(file);
                    } else showToast('Nur .json Dateien');
                }}
            >
                {toast && <div className="toast"><CheckCircle size={16} /> {toast}</div>}

                {currentView === 'dashboard' && <Dashboard invoices={invoices} onNewInvoice={createNew} />}

                {currentView === 'history' && (
                    <InvoiceHistory invoices={invoices} onEdit={editInvoice} onDelete={deleteInvoice}
                        onStatusChange={changeStatus} onPayment={recordPayment} onDuplicate={duplicateInvoice}
                        onNewInvoice={createNew} onCreateDunning={createDunning} onConvertToInvoice={convertToInvoice} />
                )}

                {currentView === 'editor' && activeInvoice && (
                    <div className="editor-layout">
                        <InvoiceEditor invoice={activeInvoice} onChange={setActiveInvoice} onSave={saveInvoice}
                            onExportPDF={exportPDF} onExportDeliveryNote={exportDeliveryNote} onDelete={deleteActiveInvoice}
                            customers={customers} onSaveCustomer={saveCustomer} onSaveTemplate={saveTemplate} />
                        <div className="preview-pane">
                            <InvoicePreview invoice={activeInvoice} />
                        </div>
                        <div style={{ position: 'absolute', left: '-9999px' }}>
                            <DeliveryNote invoice={activeInvoice} />
                        </div>
                    </div>
                )}

                {currentView === 'templates' && (
                    <RecurringTemplates templates={templates} onCreateFromTemplate={createFromTemplate} onDelete={deleteTemplate} onNewInvoice={createNew} />
                )}

                {currentView === 'timetracker' && (
                    <TimeTracker entries={timeEntries}
                        onSaveEntry={e => setTimeEntries(prev => [...prev, e])}
                        onDeleteEntry={id => setTimeEntries(prev => prev.filter(e => e.id !== id))}
                        onAddToInvoice={e => {
                            const h = parseFloat((e.duration / 3600).toFixed(2));
                            const inv = senderProfile ? createInvoiceFromProfile(senderProfile) : createEmptyInvoice();
                            inv.invoiceNumber = nextInvoiceNumber('RE');
                            inv.items = [{ id: Date.now().toString(), description: e.project, quantity: h, price: e.hourlyRate, unit: 'Stunden' }];
                            setActiveInvoice(inv); setCurrentView('editor');
                            showToast('Zeiteintrag zur Rechnung hinzugefügt!');
                        }}
                    />
                )}

                {currentView === 'settings' && (
                    <SenderProfileEditor profile={senderProfile}
                        onSave={p => { setSenderProfile(p); showToast('Profil gespeichert!'); }}
                        onClearAll={clearAllData} onExportJSON={exportJSON} onImportJSON={importJSON} />
                )}
            </div>
        </div>
    );
};
export default App;
