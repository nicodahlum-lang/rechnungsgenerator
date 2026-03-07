import React from 'react';
import type { InvoiceData } from '../types';
import { calculateTotals, fmt } from '../types';

interface Props { invoice: InvoiceData; }

const InvoicePreview: React.FC<Props> = ({ invoice }) => {
    const tpl = invoice.template || 'modern';
    const accent = invoice.accentColor || '#6366f1';
    const isDark = tpl === 'dark';
    const totals = calculateTotals(invoice);
    const dt = invoice.documentType || 'rechnung';
    const titles: Record<string, string> = { rechnung: 'RECHNUNG', angebot: 'ANGEBOT', gutschrift: 'GUTSCHRIFT' };
    const subLabels: Record<string, string> = { rechnung: 'Rechnung an', angebot: 'Angebot an', gutschrift: 'Gutschrift an' };

    const bg = isDark ? '#1e293b' : 'white';
    const textColor = isDark ? '#f1f5f9' : '#1e293b';
    const mutedColor = isDark ? '#94a3b8' : '#64748b';
    const borderColor = isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0';
    const headerBg = isDark ? accent : (tpl === 'classic' ? '#f8fafc' : 'transparent');

    const fmtDateDE = (d: string) => d ? new Date(d).toLocaleDateString('de-DE') : '';

    return (
        <div id="invoice-preview" className="invoice-a4" style={{ background: bg, color: textColor, fontSize: '0.85rem', position: 'relative' }}>
            {/* Watermark for dunning */}
            {(invoice.dunningLevel || 0) > 0 && (
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%) rotate(-30deg)', fontSize: '5rem', fontWeight: 800, opacity: 0.06, color: '#ef4444', pointerEvents: 'none', whiteSpace: 'nowrap' }}>
                    {invoice.dunningLevel === 1 ? '1. MAHNUNG' : invoice.dunningLevel === 2 ? '2. MAHNUNG' : '3. MAHNUNG'}
                </div>
            )}

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '40px', padding: tpl === 'classic' ? '20px' : '0', background: headerBg, borderRadius: tpl === 'classic' ? '8px' : '0', borderBottom: tpl === 'modern' ? `3px solid ${accent}` : 'none' }}>
                <div>
                    {invoice.logo && <img src={invoice.logo} alt="Logo" style={{ height: '40px', marginBottom: '10px' }} />}
                    <h1 style={{ fontSize: tpl === 'minimalist' ? '1.5rem' : '2rem', fontWeight: 800, color: isDark ? accent : (tpl === 'minimalist' ? textColor : accent), letterSpacing: tpl === 'minimalist' ? '0.15em' : '0.05em', marginBottom: '6px', fontFamily: "'Outfit', sans-serif" }}>
                        {(invoice.dunningLevel || 0) > 0 ? `${invoice.dunningLevel}. MAHNUNG` : titles[dt]}
                    </h1>
                    <p style={{ opacity: 0.7, fontSize: '0.9rem' }}>#{invoice.invoiceNumber}</p>
                </div>
                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                    <p style={{ fontWeight: 700 }}>{invoice.senderName || 'Firmenname'}</p>
                    <p style={{ whiteSpace: 'pre-line', fontSize: '0.8rem', color: mutedColor }}>{invoice.senderAddress}</p>
                    <p style={{ fontSize: '0.75rem', color: mutedColor }}>{invoice.senderEmail}</p>
                    {invoice.senderTaxId && <p style={{ fontSize: '0.75rem', color: mutedColor }}>St.-Nr.: {invoice.senderTaxId}</p>}
                </div>
            </div>

            {/* Client + Dates */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '40px' }}>
                <div>
                    <p style={{ color: isDark ? accent : '#94a3b8', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '6px', fontWeight: 600 }}>
                        {subLabels[dt]}
                    </p>
                    <p style={{ fontWeight: 700, fontSize: '1rem' }}>{invoice.clientName || 'Kundenname'}</p>
                    <p style={{ whiteSpace: 'pre-line', fontSize: '0.85rem', color: mutedColor }}>{invoice.clientAddress}</p>
                </div>
                <div style={{ textAlign: 'right', fontSize: '0.85rem' }}>
                    <p><span style={{ color: mutedColor }}>Datum:</span> {fmtDateDE(invoice.date)}</p>
                    <p><span style={{ color: mutedColor }}>{dt === 'angebot' ? 'Gültig bis:' : 'Fällig:'}</span> {fmtDateDE(invoice.dueDate)}</p>
                    {invoice.servicePeriodStart && invoice.servicePeriodEnd && (
                        <p style={{ marginTop: '4px' }}>
                            <span style={{ color: mutedColor }}>Leistungszeitraum:</span><br />
                            {fmtDateDE(invoice.servicePeriodStart)} – {fmtDateDE(invoice.servicePeriodEnd)}
                        </p>
                    )}
                </div>
            </div>

            {/* Items Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '24px' }}>
                <thead>
                    <tr style={{ borderBottom: `2px solid ${borderColor}` }}>
                        <th style={{ textAlign: 'left', padding: '10px 0', fontSize: '0.75rem', color: mutedColor, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Beschreibung</th>
                        <th style={{ textAlign: 'right', padding: '10px 0', fontSize: '0.75rem', color: mutedColor }}>Menge</th>
                        <th style={{ textAlign: 'right', padding: '10px 0', fontSize: '0.75rem', color: mutedColor }}>Einheit</th>
                        <th style={{ textAlign: 'right', padding: '10px 0', fontSize: '0.75rem', color: mutedColor }}>Einzelpreis</th>
                        {!invoice.isKleingewerbe && invoice.items.some(i => i.taxRate !== undefined) && (
                            <th style={{ textAlign: 'right', padding: '10px 0', fontSize: '0.75rem', color: mutedColor }}>MwSt</th>
                        )}
                        <th style={{ textAlign: 'right', padding: '10px 0', fontSize: '0.75rem', color: mutedColor }}>Gesamt</th>
                    </tr>
                </thead>
                <tbody>
                    {invoice.items.map(item => (
                        <tr key={item.id} style={{ borderBottom: `1px solid ${borderColor}` }}>
                            <td style={{ padding: '12px 0' }}>{item.description || '—'}</td>
                            <td style={{ textAlign: 'right', padding: '12px 0' }}>{item.quantity}</td>
                            <td style={{ textAlign: 'right', padding: '12px 0' }}>{item.unit}</td>
                            <td style={{ textAlign: 'right', padding: '12px 0' }}>{fmt(item.price)}</td>
                            {!invoice.isKleingewerbe && invoice.items.some(i => i.taxRate !== undefined) && (
                                <td style={{ textAlign: 'right', padding: '12px 0', fontSize: '0.8rem' }}>{item.taxRate ?? invoice.taxRate}%</td>
                            )}
                            <td style={{ textAlign: 'right', padding: '12px 0', fontWeight: 600 }}>{fmt(item.quantity * item.price)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Totals */}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <div style={{ width: '240px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ color: mutedColor, fontSize: '0.9rem' }}>Zwischensumme</span>
                        <span style={{ fontSize: '0.9rem' }}>{fmt(totals.subtotal)}</span>
                    </div>
                    {totals.discountValue > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                            <span style={{ color: '#ef4444', fontSize: '0.9rem' }}>Rabatt</span>
                            <span style={{ color: '#ef4444', fontSize: '0.9rem' }}>-{fmt(totals.discountValue)}</span>
                        </div>
                    )}
                    {!invoice.isKleingewerbe && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                            <span style={{ color: mutedColor, fontSize: '0.9rem' }}>MwSt{!invoice.items.some(i => i.taxRate !== undefined) ? ` (${invoice.taxRate}%)` : ''}</span>
                            <span style={{ fontSize: '0.9rem' }}>{fmt(totals.taxAmount)}</span>
                        </div>
                    )}
                    {invoice.isKleingewerbe && (
                        <p style={{ fontSize: '0.7rem', color: mutedColor, marginBottom: '12px' }}>Gem. § 19 UStG wird keine USt berechnet.</p>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${accent}`, paddingTop: '12px' }}>
                        <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>Gesamt</span>
                        <span style={{ fontWeight: 800, fontSize: '1.1rem', color: accent }}>{fmt(totals.total)}</span>
                    </div>
                </div>
            </div>

            {/* Dunning Notice */}
            {(invoice.dunningLevel || 0) > 0 && (
                <div style={{ marginTop: '24px', padding: '16px', background: 'rgba(239,68,68,0.05)', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.2)' }}>
                    <p style={{ fontWeight: 700, color: '#ef4444', marginBottom: '8px' }}>{invoice.dunningLevel}. Zahlungserinnerung</p>
                    <p style={{ fontSize: '0.85rem', color: mutedColor }}>
                        {invoice.dunningLevel === 1 && `Die oben aufgeführte Rechnung ist noch nicht beglichen. Bitte überweisen Sie den Betrag umgehend.`}
                        {invoice.dunningLevel === 2 && `Trotz unserer Erinnerung ist die Zahlung bisher nicht eingegangen. Wir bitten Sie dringend, den Betrag innerhalb von 7 Tagen zu überweisen.`}
                        {invoice.dunningLevel === 3 && `Trotz mehrfacher Mahnung steht die Zahlung weiterhin aus. Wir behalten uns vor, rechtliche Schritte einzuleiten, sollte der Betrag nicht innerhalb von 5 Tagen eingehen.`}
                    </p>
                </div>
            )}

            {/* Notes & Signature */}
            <div style={{ marginTop: '30px' }}>
                {invoice.notes && <p style={{ fontSize: '0.8rem', color: mutedColor, whiteSpace: 'pre-line', marginBottom: '16px' }}>{invoice.notes}</p>}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '20px' }}>
                    <div style={{ fontSize: '0.75rem', color: mutedColor }}>
                        {invoice.senderIBAN && <p>IBAN: {invoice.senderIBAN}</p>}
                        {invoice.senderBIC && <p>BIC: {invoice.senderBIC}</p>}
                        {invoice.senderBank && <p>Bank: {invoice.senderBank}</p>}
                    </div>
                    {invoice.signature && <img src={invoice.signature} alt="Unterschrift" style={{ height: '50px' }} />}
                </div>
                {dt !== 'angebot' && invoice.paypalUsername && (
                    <div style={{ marginTop: '12px', display: 'inline-block', padding: '8px 16px', background: '#FFC439', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, color: '#003087' }}>
                        PayPal.me/{invoice.paypalUsername}
                    </div>
                )}
            </div>
        </div>
    );
};
export default InvoicePreview;
