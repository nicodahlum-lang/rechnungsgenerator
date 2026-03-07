import React from 'react';
import type { InvoiceData } from '../types';

interface Props { invoice: InvoiceData; }

const DeliveryNote: React.FC<Props> = ({ invoice }) => (
    <div id="delivery-note" style={{ width: '210mm', minHeight: '297mm', padding: '20mm', background: 'white', color: '#1e293b', fontSize: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '30px', borderBottom: '2px solid #e2e8f0', paddingBottom: '20px' }}>
            <div>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: "'Outfit', sans-serif" }}>LIEFERSCHEIN</h1>
                <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '4px' }}>zur Rechnung #{invoice.invoiceNumber}</p>
            </div>
            <div style={{ textAlign: 'right' }}>
                <p style={{ fontWeight: 700 }}>{invoice.senderName}</p>
                <p style={{ whiteSpace: 'pre-line', fontSize: '0.8rem', color: '#64748b' }}>{invoice.senderAddress}</p>
            </div>
        </div>
        <div style={{ marginBottom: '30px' }}>
            <p style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.1em', marginBottom: '4px' }}>Empfänger</p>
            <p style={{ fontWeight: 700 }}>{invoice.clientName}</p>
            <p style={{ whiteSpace: 'pre-line', fontSize: '0.85rem', color: '#64748b' }}>{invoice.clientAddress}</p>
        </div>
        <p style={{ marginBottom: '16px', fontSize: '0.85rem', color: '#64748b' }}>Datum: {new Date(invoice.date).toLocaleDateString('de-DE')}</p>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
                <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                    <th style={{ textAlign: 'left', padding: '10px 0', fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase' }}>Pos.</th>
                    <th style={{ textAlign: 'left', padding: '10px 0', fontSize: '0.75rem', color: '#94a3b8' }}>Beschreibung</th>
                    <th style={{ textAlign: 'right', padding: '10px 0', fontSize: '0.75rem', color: '#94a3b8' }}>Menge</th>
                    <th style={{ textAlign: 'right', padding: '10px 0', fontSize: '0.75rem', color: '#94a3b8' }}>Einheit</th>
                    <th style={{ textAlign: 'center', padding: '10px 0', fontSize: '0.75rem', color: '#94a3b8' }}>Erhalten</th>
                </tr>
            </thead>
            <tbody>
                {invoice.items.map((item, i) => (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 0' }}>{i + 1}</td>
                        <td>{item.description || '—'}</td>
                        <td style={{ textAlign: 'right' }}>{item.quantity}</td>
                        <td style={{ textAlign: 'right' }}>{item.unit}</td>
                        <td style={{ textAlign: 'center' }}>☐</td>
                    </tr>
                ))}
            </tbody>
        </table>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '60px' }}>
            <div style={{ borderTop: '1px solid #e2e8f0', width: '200px', paddingTop: '8px', textAlign: 'center', fontSize: '0.75rem', color: '#94a3b8' }}>Unterschrift Absender</div>
            <div style={{ borderTop: '1px solid #e2e8f0', width: '200px', paddingTop: '8px', textAlign: 'center', fontSize: '0.75rem', color: '#94a3b8' }}>Unterschrift Empfänger</div>
        </div>
    </div>
);
export default DeliveryNote;
