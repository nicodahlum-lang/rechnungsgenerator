import React, { useState } from 'react';
import { Search, Trash2, Copy, Edit, AlertTriangle } from 'lucide-react';
import type { InvoiceData, InvoiceStatus } from '../types';
import { calculateTotals, fmt } from '../types';

interface Props {
    invoices: InvoiceData[];
    onEdit: (i: InvoiceData) => void;
    onDelete: (id: string) => void;
    onStatusChange: (id: string, s: InvoiceStatus) => void;
    onPayment: (id: string, amount: number) => void;
    onDuplicate: (i: InvoiceData) => void;
    onNewInvoice: () => void;
    onCreateDunning?: (i: InvoiceData) => void;
    onConvertToInvoice?: (i: InvoiceData) => void;
}

const InvoiceHistory: React.FC<Props> = ({ invoices, onEdit, onDelete, onStatusChange, onPayment, onDuplicate, onNewInvoice, onCreateDunning, onConvertToInvoice }) => {
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('');

    const filtered = invoices.filter(i => {
        const matchSearch = !search || i.invoiceNumber.toLowerCase().includes(search.toLowerCase()) || i.clientName.toLowerCase().includes(search.toLowerCase());
        const matchStatus = !statusFilter || i.status === statusFilter;
        return matchSearch && matchStatus;
    });

    return (
        <div style={{ padding: '30px', maxWidth: '900px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2 style={{ fontWeight: 800 }}>Archiv</h2>
                <button onClick={onNewInvoice} className="btn btn-primary">+ Neu</button>
            </div>

            {/* Search & Filter */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <div style={{ flex: 1, position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Suchen..." style={{ paddingLeft: '36px' }} />
                </div>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: '140px' }}>
                    <option value="">Alle Status</option>
                    <option value="Entwurf">Entwurf</option>
                    <option value="Gesendet">Gesendet</option>
                    <option value="Bezahlt">Bezahlt</option>
                </select>
            </div>

            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '12px' }}>{filtered.length} Ergebnisse</p>

            {filtered.map(inv => {
                const t = calculateTotals(inv);
                const overdue = inv.status === 'Gesendet' && new Date(inv.dueDate) < new Date();
                const dt = inv.documentType || 'rechnung';
                return (
                    <div key={inv.id} className="glass-card" style={{ padding: '16px', marginBottom: '10px', display: 'flex', gap: '14px', alignItems: 'center' }}>
                        <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => onEdit(inv)}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                <span style={{ fontWeight: 700 }}>#{inv.invoiceNumber}</span>
                                {dt === 'angebot' && <span style={{ background: 'rgba(99,102,241,0.1)', color: '#6366f1', padding: '2px 6px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 600 }}>ANGEBOT</span>}
                                {dt === 'gutschrift' && <span style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '2px 6px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 600 }}>GUTSCHRIFT</span>}
                                {overdue && <AlertTriangle size={14} color="#ef4444" />}
                            </div>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{inv.clientName || '—'} · {new Date(inv.date).toLocaleDateString('de-DE')}</p>
                        </div>
                        <span style={{ fontWeight: 700, fontSize: '1rem' }}>{fmt(t.total)}</span>
                        <select value={inv.status} onChange={e => onStatusChange(inv.id, e.target.value as InvoiceStatus)}
                            style={{ width: '110px', fontSize: '0.8rem', background: inv.status === 'Bezahlt' ? 'rgba(16,185,129,0.1)' : inv.status === 'Gesendet' ? 'rgba(245,158,11,0.1)' : 'rgba(255,255,255,0.04)' }}>
                            <option>Entwurf</option><option>Gesendet</option><option>Bezahlt</option>
                        </select>
                        {inv.status === 'Gesendet' && <button onClick={() => { const a = prompt('Betrag:'); if (a) onPayment(inv.id, parseFloat(a)); }} className="btn" style={{ padding: '6px 8px', background: 'rgba(16,185,129,0.1)', color: '#10b981', fontSize: '0.75rem' }}>€</button>}
                        {dt === 'angebot' && onConvertToInvoice && (
                            <button onClick={() => onConvertToInvoice(inv)} className="btn" title="In Rechnung umwandeln" style={{ padding: '6px 8px', background: 'rgba(99,102,241,0.1)', color: 'var(--primary)', fontSize: '0.75rem' }}>→ RE</button>
                        )}
                        {inv.status === 'Gesendet' && overdue && onCreateDunning && (
                            <button onClick={() => onCreateDunning(inv)} className="btn" title="Mahnung erstellen" style={{ padding: '6px 8px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '0.75rem' }}>⚠️</button>
                        )}
                        <button onClick={() => onDuplicate(inv)} title="Kopieren" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><Copy size={16} /></button>
                        <button onClick={() => onEdit(inv)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><Edit size={16} /></button>
                        <button onClick={() => { if (confirm('Löschen?')) onDelete(inv.id); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}><Trash2 size={16} /></button>
                    </div>
                );
            })}
            {filtered.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px' }}>Keine Rechnungen gefunden</p>}
        </div>
    );
};
export default InvoiceHistory;
