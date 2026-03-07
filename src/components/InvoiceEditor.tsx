import React, { useRef, useState } from 'react';
import {
    Plus, Trash2, Download, Save, User, CreditCard,
    Settings, Image, Palette, Layout, PenTool, UserPlus, RefreshCw, GripVertical, StickyNote, Package, Mail, Copy
} from 'lucide-react';
import type { InvoiceData, LineItem, InvoiceTemplate, Customer } from '../types';
import { ACCENT_COLORS, UNITS, calculateTotals, fmt } from '../types';
import SignaturePad from './SignaturePad';

interface Props {
    invoice: InvoiceData;
    onChange: (i: InvoiceData) => void;
    onSave: () => void;
    onExportPDF: () => void;
    onExportDeliveryNote: () => void;
    onDelete: () => void;
    customers: Customer[];
    onSaveCustomer: (c: Customer) => void;
    onSaveTemplate: () => void;
}

const InvoiceEditor: React.FC<Props> = ({ invoice, onChange, onSave, onExportPDF, onExportDeliveryNote, onDelete, customers, onSaveCustomer, onSaveTemplate }) => {
    const [dragIdx, setDragIdx] = useState<number | null>(null);
    const logoRef = useRef<HTMLInputElement>(null);
    const set = <K extends keyof InvoiceData>(k: K, v: InvoiceData[K]) => onChange({ ...invoice, [k]: v });
    const setItem = (id: string, key: keyof LineItem, val: string | number) =>
        set('items', invoice.items.map(i => i.id === id ? { ...i, [key]: val } : i));
    const addItem = () => set('items', [...invoice.items, { id: Date.now().toString(), description: '', quantity: 1, price: 0, unit: 'Stück' }]);
    const removeItem = (id: string) => set('items', invoice.items.filter(i => i.id !== id));

    const handleLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0]; if (!f) return;
        const r = new FileReader(); r.onload = ev => set('logo', ev.target?.result as string); r.readAsDataURL(f);
    };

    const handleDragStart = (idx: number) => setDragIdx(idx);
    const handleDragOver = (e: React.DragEvent, idx: number) => {
        e.preventDefault();
        if (dragIdx === null || dragIdx === idx) return;
        const items = [...invoice.items];
        const [moved] = items.splice(dragIdx, 1);
        items.splice(idx, 0, moved);
        set('items', items);
        setDragIdx(idx);
    };

    const loadCustomer = (c: Customer) => onChange({ ...invoice, clientName: c.name, clientEmail: c.email, clientAddress: c.address });
    const saveAsCustomer = () => {
        if (!invoice.clientName) return;
        onSaveCustomer({ id: Date.now().toString(), name: invoice.clientName, email: invoice.clientEmail, address: invoice.clientAddress });
    };

    const payTerms = [
        { label: 'Sofort', days: 0 }, { label: '7 Tage', days: 7 },
        { label: '14 Tage', days: 14 }, { label: '30 Tage', days: 30 },
        { label: '60 Tage', days: 60 },
    ];

    return (
        <div style={{ padding: '24px', overflowY: 'auto', maxHeight: '100vh', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Basisinfo */}
            <div className="glass-card" style={{ padding: '20px' }}>
                <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem' }}>
                    <Layout size={18} color="var(--primary)" /> Basisinformationen
                </h3>

                {/* Doc Type Toggle */}
                <div style={{ display: 'flex', gap: '4px', marginBottom: '16px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', padding: '3px' }}>
                    {(['rechnung', 'angebot', 'gutschrift'] as const).map(dt => {
                        const prefixes: Record<string, string> = { rechnung: 'RE-', angebot: 'AN-', gutschrift: 'GS-' };
                        const labels: Record<string, string> = { rechnung: '📝 Rechnung', angebot: '📎 Angebot', gutschrift: '↩️ Gutschrift' };
                        return (
                            <button key={dt} onClick={() => {
                                const prefix = prefixes[dt];
                                const newNum = prefix + invoice.invoiceNumber.replace(/^(RE-|AN-|GS-|MA-)/, '');
                                onChange({ ...invoice, documentType: dt, invoiceNumber: newNum });
                            }} style={{
                                flex: 1, padding: '8px', borderRadius: '6px', border: 'none', cursor: 'pointer',
                                fontWeight: 600, fontSize: '0.8rem', transition: 'all 0.2s',
                                background: (invoice.documentType || 'rechnung') === dt ? 'var(--primary)' : 'transparent',
                                color: (invoice.documentType || 'rechnung') === dt ? 'white' : 'var(--text-muted)',
                            }}>
                                {labels[dt]}
                            </button>
                        );
                    })}
                </div>

                <div className="grid-2">
                    <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {{ rechnung: 'Rechnungsnummer', angebot: 'Angebotsnummer', gutschrift: 'Gutschriftsnr.' }[invoice.documentType || 'rechnung']}
                        </label>
                        <input value={invoice.invoiceNumber} onChange={e => set('invoiceNumber', e.target.value)} />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Datum</label>
                        <input type="date" value={invoice.date} onChange={e => set('date', e.target.value)} />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            Zahlungsfrist
                        </label>
                        <select value="" onChange={e => {
                            const days = parseInt(e.target.value);
                            const d = new Date(invoice.date || Date.now());
                            d.setDate(d.getDate() + days);
                            set('dueDate', d.toISOString().split('T')[0]);
                        }}>
                            <option value="">Wählen…</option>
                            {payTerms.map(p => <option key={p.days} value={p.days}>{p.label}</option>)}
                        </select>
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Fällig am</label>
                        <input type="date" value={invoice.dueDate} onChange={e => set('dueDate', e.target.value)} />
                    </div>
                </div>

                {/* Service Period */}
                <div className="grid-2" style={{ marginTop: '12px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Leistungszeitraum von</label>
                        <input type="date" value={invoice.servicePeriodStart || ''} onChange={e => set('servicePeriodStart', e.target.value)} />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Leistungszeitraum bis</label>
                        <input type="date" value={invoice.servicePeriodEnd || ''} onChange={e => set('servicePeriodEnd', e.target.value)} />
                    </div>
                </div>

                <div className="grid-2" style={{ marginTop: '12px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>MwSt-Satz (%)</label>
                        <input type="number" value={invoice.taxRate} onChange={e => set('taxRate', parseFloat(e.target.value) || 0)} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'end' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <input type="checkbox" id="kg" checked={invoice.isKleingewerbe}
                                onChange={e => set('isKleingewerbe', e.target.checked)} style={{ width: '18px' }} />
                            <label htmlFor="kg" style={{ fontWeight: 500, fontSize: '0.9rem' }}>Kleingewerbe (§ 19 UStG)</label>
                        </div>
                    </div>
                </div>

                {/* Discount */}
                <div className="grid-2" style={{ marginTop: '12px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Rabatt %</label>
                        <input type="number" min="0" max="100" step="0.5" value={invoice.discount || ''} onChange={e => set('discount', parseFloat(e.target.value) || 0)} placeholder="0" />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Rabatt € (Festbetrag)</label>
                        <input type="number" min="0" step="0.01" value={invoice.discountAmount || ''} onChange={e => set('discountAmount', parseFloat(e.target.value) || 0)} placeholder="0.00" />
                    </div>
                </div>
            </div>

            {/* Sender & Client */}
            <div className="glass-card" style={{ padding: '20px' }}>
                <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem' }}>
                    <CreditCard size={18} color="var(--primary)" /> Absender & Empfänger
                </h3>
                <div className="grid-2">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <p style={{ fontWeight: 600, fontSize: '0.85rem' }}>Von (Absender)</p>
                        <input value={invoice.senderName} onChange={e => set('senderName', e.target.value)} placeholder="Firma/Name" />
                        <input value={invoice.senderEmail} onChange={e => set('senderEmail', e.target.value)} placeholder="E-Mail" />
                        <textarea rows={2} value={invoice.senderAddress} onChange={e => set('senderAddress', e.target.value)} placeholder="Adresse" />
                        <input value={invoice.senderTaxId} onChange={e => set('senderTaxId', e.target.value)} placeholder="Steuernummer" />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <p style={{ fontWeight: 600, fontSize: '0.85rem' }}>An (Empfänger)</p>
                            <button onClick={saveAsCustomer} className="btn" style={{ padding: '4px 8px', fontSize: '0.7rem', background: 'rgba(99,102,241,0.1)', color: 'var(--primary)' }}>
                                <UserPlus size={12} /> Speichern
                            </button>
                        </div>
                        {customers.length > 0 && (
                            <select onChange={e => { const c = customers.find(cc => cc.id === e.target.value); if (c) loadCustomer(c); }} defaultValue="">
                                <option value="">Kunde wählen…</option>
                                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        )}
                        <input value={invoice.clientName} onChange={e => set('clientName', e.target.value)} placeholder="Kundenname" />
                        <input value={invoice.clientEmail} onChange={e => set('clientEmail', e.target.value)} placeholder="E-Mail" />
                        <textarea rows={2} value={invoice.clientAddress} onChange={e => set('clientAddress', e.target.value)} placeholder="Adresse" />
                    </div>
                </div>
            </div>

            {/* Bank & Payment */}
            <div className="glass-card" style={{ padding: '20px' }}>
                <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem' }}>
                    <User size={18} color="var(--primary)" /> Bankverbindung & Zahlung
                </h3>
                <div className="grid-2">
                    <input value={invoice.senderIBAN} onChange={e => set('senderIBAN', e.target.value)} placeholder="IBAN" />
                    <input value={invoice.senderBIC} onChange={e => set('senderBIC', e.target.value)} placeholder="BIC" />
                    <input value={invoice.senderBank} onChange={e => set('senderBank', e.target.value)} placeholder="Bank" />
                    <input value={invoice.paypalUsername || ''} onChange={e => set('paypalUsername', e.target.value)} placeholder="PayPal.me Username" />
                </div>
            </div>

            {/* Line Items */}
            <div className="glass-card" style={{ padding: '20px' }}>
                <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem' }}>
                    <Package size={18} color="var(--primary)" /> Positionen
                </h3>
                {invoice.items.map((item, idx) => (
                    <div key={item.id}
                        draggable
                        onDragStart={() => handleDragStart(idx)}
                        onDragOver={e => handleDragOver(e, idx)}
                        onDragEnd={() => setDragIdx(null)}
                        style={{
                            display: 'flex', gap: '8px', marginBottom: '10px', alignItems: 'center',
                            padding: '8px', borderRadius: '8px', background: 'rgba(255,255,255,0.02)',
                            border: dragIdx === idx ? '1px solid var(--primary)' : '1px solid transparent',
                        }}>
                        <GripVertical size={14} color="var(--text-muted)" style={{ cursor: 'grab', flexShrink: 0 }} />
                        <input value={item.description} onChange={e => setItem(item.id, 'description', e.target.value)} placeholder="Beschreibung" style={{ flex: 3 }} />
                        <input type="number" value={item.quantity} onChange={e => setItem(item.id, 'quantity', parseFloat(e.target.value) || 0)} style={{ width: '70px' }} />
                        <select value={item.unit} onChange={e => setItem(item.id, 'unit', e.target.value)} style={{ width: '90px' }}>
                            {UNITS.map(u => <option key={u}>{u}</option>)}
                        </select>
                        <input type="number" value={item.price} onChange={e => setItem(item.id, 'price', parseFloat(e.target.value) || 0)} placeholder="Preis" style={{ width: '90px' }} />
                        {!invoice.isKleingewerbe && (
                            <input type="number" value={item.taxRate ?? ''} onChange={e => setItem(item.id, 'taxRate', e.target.value === '' ? undefined as any : parseFloat(e.target.value))}
                                placeholder={`${invoice.taxRate}%`} title="MwSt pro Position" style={{ width: '60px', fontSize: '0.8rem' }} />
                        )}
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, width: '80px', textAlign: 'right', flexShrink: 0 }}>
                            {fmt(item.quantity * item.price)}
                        </span>
                        <button onClick={() => removeItem(item.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', flexShrink: 0 }}>
                            <Trash2 size={14} />
                        </button>
                    </div>
                ))}
                <button onClick={addItem} className="btn" style={{ background: 'rgba(99,102,241,0.08)', color: 'var(--primary)', width: '100%', justifyContent: 'center' }}>
                    <Plus size={16} /> Position hinzufügen
                </button>
            </div>

            {/* Design */}
            <div className="glass-card" style={{ padding: '20px' }}>
                <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem' }}>
                    <Settings size={18} color="var(--primary)" /> Design & Extras
                </h3>
                <div style={{ display: 'flex', gap: '6px', marginBottom: '14px' }}>
                    {(['modern', 'classic', 'minimalist', 'dark'] as InvoiceTemplate[]).map(t => (
                        <button key={t} onClick={() => set('template', t)} style={{
                            flex: 1, padding: '8px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 500, fontSize: '0.8rem',
                            background: invoice.template === t ? 'var(--primary)' : 'rgba(255,255,255,0.06)',
                            color: invoice.template === t ? 'white' : 'var(--text-muted)',
                        }}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
                    ))}
                </div>
                <div style={{ display: 'flex', gap: '6px', marginBottom: '14px', flexWrap: 'wrap' }}>
                    {ACCENT_COLORS.map(c => (
                        <button key={c.value} onClick={() => set('accentColor', c.value)} style={{
                            width: '28px', height: '28px', borderRadius: '50%', border: invoice.accentColor === c.value ? '2px solid white' : '2px solid transparent',
                            background: c.value, cursor: 'pointer', transition: 'transform 0.15s',
                        }} title={c.name} />
                    ))}
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '14px' }}>
                    <button onClick={() => logoRef.current?.click()} className="btn" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        <Image size={14} /> Logo Upload
                    </button>
                    <input ref={logoRef} type="file" accept="image/*" onChange={handleLogo} style={{ display: 'none' }} />
                    {invoice.logo && <img src={invoice.logo} alt="Logo" style={{ height: '28px', borderRadius: '4px' }} />}
                </div>
                <textarea rows={2} value={invoice.notes} onChange={e => set('notes', e.target.value)} placeholder="Notizen / Zahlungshinweise (erscheint auf dem PDF)" />
                <div style={{ marginTop: '14px' }}>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                        <PenTool size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Digitale Unterschrift
                    </p>
                    <SignaturePad value={invoice.signature || ''} onChange={v => set('signature', v)} />
                </div>
            </div>

            {/* Internal Notes */}
            <div className="glass-card" style={{ padding: '20px' }}>
                <h3 style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem' }}>
                    <StickyNote size={18} color="#f59e0b" /> Interne Notizen
                </h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Nur für Sie — erscheint NICHT auf der Rechnung.</p>
                <textarea rows={3} value={invoice.internalNotes || ''} onChange={e => set('internalNotes', e.target.value)}
                    placeholder="z.B. Vertragsnummer, Ansprechpartner..." style={{ borderColor: 'rgba(245,158,11,0.2)' }} />
            </div>

            {/* Email Template */}
            <div className="glass-card" style={{ padding: '20px' }}>
                <h3 style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem' }}>
                    <Mail size={18} color="#06b6d4" /> E-Mail Vorlage
                </h3>
                {(() => {
                    const dt = { rechnung: 'Rechnung', angebot: 'Angebot', gutschrift: 'Gutschrift' }[invoice.documentType || 'rechnung'];
                    const t = calculateTotals(invoice);
                    const text = `Sehr geehrte Damen und Herren,\n\nanbei erhalten Sie ${dt === 'Gutschrift' ? 'die' : dt === 'Angebot' ? 'unser' : 'die'} ${dt} Nr. ${invoice.invoiceNumber} über ${fmt(t.total)}.\n\n${dt === 'Rechnung' ? `Bitte überweisen Sie den Betrag bis zum ${new Date(invoice.dueDate).toLocaleDateString('de-DE')} auf folgendes Konto:\nIBAN: ${invoice.senderIBAN || '---'}\nBIC: ${invoice.senderBIC || '---'}${invoice.senderBank ? `\nBank: ${invoice.senderBank}` : ''}` : dt === 'Angebot' ? `Das Angebot ist gültig bis zum ${new Date(invoice.dueDate).toLocaleDateString('de-DE')}.` : 'Die Gutschrift wird in Kürze auf Ihr Konto überwiesen.'}\n\nMit freundlichen Grüßen\n${invoice.senderName || 'Ihr Firmenname'}`;
                    return (<>
                        <textarea readOnly value={text} rows={10} style={{ fontSize: '0.8rem', borderColor: 'rgba(6,182,212,0.2)', lineHeight: 1.5 }} />
                        <button onClick={() => navigator.clipboard.writeText(text)} className="btn" style={{ marginTop: '8px', background: 'rgba(6,182,212,0.1)', color: '#06b6d4', justifyContent: 'center', width: '100%' }}>
                            <Copy size={16} /> In Zwischenablage kopieren
                        </button>
                    </>);
                })()}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '10px', position: 'sticky', bottom: 0, background: 'var(--bg-dark)', padding: '12px 0', borderTop: '1px solid var(--border-glass)', flexWrap: 'wrap' }}>
                <button onClick={() => { if (confirm('Rechnung wirklich löschen?')) onDelete(); }} className="btn" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '8px 12px' }}>
                    <Trash2 size={16} />
                </button>
                <button onClick={onSave} className="btn" style={{ flex: 1, background: 'rgba(255,255,255,0.08)', color: 'white', justifyContent: 'center' }}>
                    <Save size={16} /> Speichern
                </button>
                <button onClick={onSaveTemplate} className="btn" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)', padding: '8px 12px' }}>
                    <RefreshCw size={14} />
                </button>
                <button onClick={onExportPDF} className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                    <Download size={16} /> PDF
                </button>
                <button onClick={onExportDeliveryNote} className="btn" style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', padding: '8px 12px' }}>
                    <Palette size={14} /> LS
                </button>
            </div>
        </div>
    );
};
export default InvoiceEditor;
