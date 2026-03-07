import React from 'react';
import { RefreshCw, Trash2, Plus } from 'lucide-react';
import type { InvoiceData } from '../types';

interface Props {
    templates: InvoiceData[];
    onCreateFromTemplate: (t: InvoiceData) => void;
    onDelete: (id: string) => void;
    onNewInvoice: () => void;
}

const RecurringTemplates: React.FC<Props> = ({ templates, onCreateFromTemplate, onDelete, onNewInvoice }) => (
    <div style={{ padding: '30px', maxWidth: '800px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2 style={{ fontWeight: 800 }}><RefreshCw size={24} style={{ verticalAlign: 'middle', marginRight: '10px' }} />Vorlagen</h2>
            <button onClick={onNewInvoice} className="btn btn-primary"><Plus size={16} /> Neue Rechnung</button>
        </div>
        {templates.length === 0 ? (
            <div className="glass-card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <p>Keine Vorlagen gespeichert.</p>
                <p style={{ fontSize: '0.8rem', marginTop: '8px' }}>Erstelle eine Rechnung und klicke auf das Vorlage-Symbol (↻) um sie als Vorlage zu speichern.</p>
            </div>
        ) : templates.map(t => (
            <div key={t.id} className="glass-card" style={{ padding: '16px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: 700 }}>{t.clientName || 'Ohne Kunde'}</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.items.length} Position(en) · {t.template}</p>
                </div>
                <button onClick={() => onCreateFromTemplate(t)} className="btn" style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--primary)' }}>
                    <Plus size={14} /> Verwenden
                </button>
                <button onClick={() => { if (confirm('Vorlage löschen?')) onDelete(t.id); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
                    <Trash2 size={16} />
                </button>
            </div>
        ))}
    </div>
);
export default RecurringTemplates;
