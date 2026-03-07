import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Plus, Trash2, ArrowRight } from 'lucide-react';

export interface TimeEntry {
    id: string; project: string; hourlyRate: number; duration: number; date: string;
}

interface Props {
    entries: TimeEntry[];
    onSaveEntry: (e: TimeEntry) => void;
    onDeleteEntry: (id: string) => void;
    onAddToInvoice: (e: TimeEntry) => void;
}

const TimeTracker: React.FC<Props> = ({ entries, onSaveEntry, onDeleteEntry, onAddToInvoice }) => {
    const [running, setRunning] = useState(false);
    const [elapsed, setElapsed] = useState(0);
    const [project, setProject] = useState('');
    const [rate, setRate] = useState(75);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        if (running) {
            timerRef.current = setInterval(() => setElapsed(p => p + 1), 1000);
        } else if (timerRef.current) {
            clearInterval(timerRef.current);
        }
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [running]);

    const fmtTime = (s: number) => {
        const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const sec = s % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    };

    const save = () => {
        if (elapsed < 60 || !project) return;
        onSaveEntry({ id: Date.now().toString(), project, hourlyRate: rate, duration: elapsed, date: new Date().toISOString() });
        setElapsed(0); setRunning(false);
    };

    const today = new Date().toISOString().split('T')[0];
    const todayEntries = entries.filter(e => e.date.startsWith(today));
    const todayTotal = todayEntries.reduce((s, e) => s + e.duration, 0);

    return (
        <div style={{ padding: '30px', maxWidth: '700px', margin: '0 auto' }}>
            <h2 style={{ fontWeight: 800, marginBottom: '24px' }}>⏱️ Zeiterfassung</h2>

            <div className="glass-card" style={{ padding: '24px', textAlign: 'center', marginBottom: '20px' }}>
                <div style={{ fontSize: '3rem', fontWeight: 800, fontFamily: "'Outfit', monospace", letterSpacing: '0.05em', marginBottom: '16px', color: running ? '#10b981' : 'var(--text-main)' }}>
                    {fmtTime(elapsed)}
                </div>
                <div className="grid-2" style={{ marginBottom: '16px' }}>
                    <input value={project} onChange={e => setProject(e.target.value)} placeholder="Projektname" />
                    <input type="number" value={rate} onChange={e => setRate(parseFloat(e.target.value) || 0)} placeholder="€/h" />
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                    <button onClick={() => setRunning(!running)} className="btn" style={{
                        background: running ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
                        color: running ? '#ef4444' : '#10b981', padding: '12px 24px', fontSize: '1rem'
                    }}>
                        {running ? <Pause size={20} /> : <Play size={20} />} {running ? 'Stopp' : 'Start'}
                    </button>
                    <button onClick={() => { setElapsed(0); setRunning(false); }} className="btn" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}>
                        <RotateCcw size={16} />
                    </button>
                    {elapsed >= 60 && project && (
                        <button onClick={save} className="btn btn-primary"> <Plus size={16} /> Eintrag speichern</button>
                    )}
                </div>
            </div>

            {todayTotal > 0 && (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '12px' }}>Heute: {fmtTime(todayTotal)} ({(todayTotal / 3600).toFixed(1)}h)</p>
            )}

            {entries.slice().reverse().map(e => {
                const h = (e.duration / 3600).toFixed(2);
                return (
                    <div key={e.id} className="glass-card" style={{ padding: '14px', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ flex: 1 }}>
                            <p style={{ fontWeight: 600 }}>{e.project}</p>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(e.date).toLocaleDateString('de-DE')} · {h}h × {e.hourlyRate}€ = <strong>{(parseFloat(h) * e.hourlyRate).toFixed(2)}€</strong></p>
                        </div>
                        <button onClick={() => onAddToInvoice(e)} className="btn" style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--primary)', fontSize: '0.8rem', padding: '6px 12px' }}>
                            <ArrowRight size={14} /> Rechnung
                        </button>
                        <button onClick={() => onDeleteEntry(e.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
                            <Trash2 size={14} />
                        </button>
                    </div>
                );
            })}
        </div>
    );
};
export default TimeTracker;
