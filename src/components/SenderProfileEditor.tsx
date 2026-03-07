import React, { useState } from 'react';
import { Save, Trash2, Upload, Download } from 'lucide-react';
import type { SenderProfile } from '../types';

interface Props {
    profile: SenderProfile | null;
    onSave: (p: SenderProfile) => void;
    onClearAll: () => void;
    onExportJSON: () => void;
    onImportJSON: (data: string) => void;
}

const empty: SenderProfile = { name: '', email: '', address: '', taxId: '', iban: '', bic: '', bank: '', paypalUsername: '', logo: '', isKleingewerbe: true };

const SenderProfileEditor: React.FC<Props> = ({ profile, onSave, onClearAll, onExportJSON, onImportJSON }) => {
    const [form, setForm] = useState<SenderProfile>(profile || empty);
    const set = <K extends keyof SenderProfile>(k: K, v: SenderProfile[K]) => setForm({ ...form, [k]: v });

    const handleImport = () => {
        const input = document.createElement('input'); input.type = 'file'; input.accept = '.json';
        input.onchange = (e: any) => {
            const f = e.target.files[0]; if (!f) return;
            const r = new FileReader(); r.onload = ev => { if (ev.target?.result) onImportJSON(ev.target.result as string); }; r.readAsText(f);
        };
        input.click();
    };

    return (
        <div style={{ padding: '30px', maxWidth: '600px', margin: '0 auto' }}>
            <h2 style={{ fontWeight: 800, marginBottom: '24px' }}>Absenderprofil</h2>
            <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="Firma/Name" />
                <input value={form.email} onChange={e => set('email', e.target.value)} placeholder="E-Mail" />
                <textarea rows={2} value={form.address} onChange={e => set('address', e.target.value)} placeholder="Adresse" />
                <input value={form.taxId} onChange={e => set('taxId', e.target.value)} placeholder="Steuernummer" />
                <div className="grid-2">
                    <input value={form.iban} onChange={e => set('iban', e.target.value)} placeholder="IBAN" />
                    <input value={form.bic} onChange={e => set('bic', e.target.value)} placeholder="BIC" />
                </div>
                <input value={form.bank} onChange={e => set('bank', e.target.value)} placeholder="Bank" />
                <input value={form.paypalUsername} onChange={e => set('paypalUsername', e.target.value)} placeholder="PayPal.me Username" />
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input type="checkbox" id="spkg" checked={form.isKleingewerbe} onChange={e => set('isKleingewerbe', e.target.checked)} style={{ width: '18px' }} />
                    <label htmlFor="spkg" style={{ fontSize: '0.9rem' }}>Kleingewerbe (§ 19 UStG)</label>
                </div>
                <button onClick={() => onSave(form)} className="btn btn-primary" style={{ justifyContent: 'center' }}>
                    <Save size={16} /> Profil speichern
                </button>
            </div>

            {/* Backup */}
            <div className="glass-card" style={{ padding: '20px', marginTop: '16px' }}>
                <h3 style={{ marginBottom: '12px', fontSize: '0.95rem' }}>📦 Backup</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={onExportJSON} className="btn" style={{ flex: 1, background: 'rgba(99,102,241,0.08)', color: 'var(--primary)', justifyContent: 'center' }}>
                        <Download size={16} /> JSON Export
                    </button>
                    <button onClick={handleImport} className="btn" style={{ flex: 1, background: 'rgba(16,185,129,0.08)', color: '#10b981', justifyContent: 'center' }}>
                        <Upload size={16} /> JSON Import
                    </button>
                </div>
            </div>

            {/* Danger */}
            <div className="glass-card" style={{ padding: '20px', marginTop: '16px', borderColor: 'rgba(239,68,68,0.2)' }}>
                <h3 style={{ marginBottom: '12px', fontSize: '0.95rem', color: '#ef4444' }}>⚠️ Gefahrenzone</h3>
                <button onClick={() => { if (confirm('ALLE Daten löschen? Das kann nicht rückgängig gemacht werden!')) onClearAll(); }}
                    className="btn" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', justifyContent: 'center', width: '100%' }}>
                    <Trash2 size={16} /> Alle Daten löschen
                </button>
            </div>
        </div>
    );
};
export default SenderProfileEditor;
