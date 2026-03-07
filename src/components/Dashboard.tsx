import React, { useMemo } from 'react';
import { TrendingUp, CheckCircle, AlertCircle, BarChart3, Download, Plus, Users } from 'lucide-react';
import type { InvoiceData } from '../types';
import { calculateTotals, fmt } from '../types';

interface Props { invoices: InvoiceData[]; onNewInvoice: () => void; }

const Dashboard: React.FC<Props> = ({ invoices, onNewInvoice }) => {
    const year = new Date().getFullYear();
    const stats = useMemo(() => {
        const yInv = invoices.filter(i => new Date(i.date).getFullYear() === year);
        const totalRevenue = yInv.reduce((s, i) => s + calculateTotals(i).total, 0);
        const paidRevenue = yInv.reduce((s, i) => s + (i.paidAmount || 0), 0);
        const outstanding = totalRevenue - paidRevenue;
        const drafts = yInv.filter(i => i.status === 'Entwurf').length;
        const overdue = yInv.filter(i => i.status === 'Gesendet' && new Date(i.dueDate) < new Date()).length;
        const monthly = Array.from({ length: 12 }, (_, m) => yInv.filter(i => new Date(i.date).getMonth() === m).reduce((s, i) => s + calculateTotals(i).total, 0));
        const maxMonthly = Math.max(...monthly, 1);
        return { totalRevenue, paidRevenue, outstanding, drafts, overdue, count: yInv.length, monthly, maxMonthly };
    }, [invoices, year]);

    const customerStats = useMemo(() => {
        const yInv = invoices.filter(i => new Date(i.date).getFullYear() === year && i.clientName);
        const map = new Map<string, { total: number; paid: number; count: number }>();
        yInv.forEach(inv => {
            const t = calculateTotals(inv).total;
            const e = map.get(inv.clientName) || { total: 0, paid: 0, count: 0 };
            e.total += t; e.paid += inv.paidAmount || 0; e.count += 1;
            map.set(inv.clientName, e);
        });
        return Array.from(map.entries()).map(([name, data]) => ({ name, ...data })).sort((a, b) => b.total - a.total);
    }, [invoices, year]);

    const exportCSV = () => {
        const yInv = invoices.filter(i => new Date(i.date).getFullYear() === year);
        const rows = ['Nr,Datum,Kunde,Netto,MwSt,Brutto,Status', ...yInv.map(i => {
            const t = calculateTotals(i);
            return `${i.invoiceNumber},${i.date},${i.clientName},${t.subtotal.toFixed(2)},${t.taxAmount.toFixed(2)},${t.total.toFixed(2)},${i.status}`;
        })].join('\n');
        const blob = new Blob([rows], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `EÜR-${year}.csv`; a.click();
    };

    const cards = [
        { label: 'Umsatz ' + year, value: fmt(stats.totalRevenue), icon: TrendingUp, color: '#6366f1' },
        { label: 'Bezahlt', value: fmt(stats.paidRevenue), icon: CheckCircle, color: '#10b981' },
        { label: 'Ausstehend', value: fmt(stats.outstanding), icon: AlertCircle, color: '#f59e0b' },
        { label: 'Rechnungen', value: stats.count.toString(), icon: BarChart3, color: '#06b6d4' },
    ];

    return (
        <div style={{ padding: '30px', maxWidth: '1100px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                <h2 style={{ fontWeight: 800 }}>Dashboard <span style={{ color: 'var(--primary)' }}>{year}</span></h2>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={exportCSV} className="btn" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}><Download size={16} /> CSV</button>
                    <button onClick={onNewInvoice} className="btn btn-primary"><Plus size={16} /> Neu</button>
                </div>
            </div>

            {/* Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                {cards.map(c => (
                    <div key={c.label} className="glass-card" style={{ padding: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{c.label}</span>
                            <c.icon size={18} color={c.color} />
                        </div>
                        <p style={{ fontSize: '1.5rem', fontWeight: 800 }}>{c.value}</p>
                    </div>
                ))}
            </div>

            {stats.drafts > 0 && <p style={{ color: '#f59e0b', fontSize: '0.85rem', marginBottom: '8px' }}>⚠️ {stats.drafts} Entwürfe · {stats.overdue} überfällig</p>}

            {/* Monthly Chart */}
            <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
                <h3 style={{ marginBottom: '20px' }}>Monatsumsatz {year}</h3>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', height: '150px' }}>
                    {stats.monthly.map((val, i) => (
                        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}>
                            <div style={{ width: '100%', borderRadius: '4px 4px 0 0', height: `${Math.max((val / stats.maxMonthly) * 120, 4)}px`, background: val > 0 ? 'var(--accent-gradient)' : 'rgba(255,255,255,0.05)', transition: 'height 0.3s ease' }} />
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                {['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][i]}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Forecast */}
            {(() => {
                const cm = new Date().getMonth();
                const mwd = stats.monthly.slice(0, cm + 1).filter(v => v > 0);
                if (mwd.length < 1) return null;
                const avg = mwd.reduce((s, v) => s + v, 0) / mwd.length;
                const forecast = stats.totalRevenue + avg * (11 - cm);
                const trend = stats.monthly[cm] > (stats.monthly[Math.max(0, cm - 1)] || 0);
                return (
                    <div className="glass-card" style={{ padding: '24px', marginBottom: '24px', display: 'flex', gap: '24px', alignItems: 'center' }}>
                        <div style={{ flex: 1 }}>
                            <h3 style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <TrendingUp size={20} color={trend ? '#10b981' : '#f59e0b'} /> Umsatzprognose {year}
                            </h3>
                            <div style={{ display: 'flex', gap: '30px' }}>
                                <div><p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Ø Monatlich</p><p style={{ fontWeight: 700, fontSize: '1.2rem' }}>{fmt(avg)}</p></div>
                                <div><p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Prognose Jahresende</p><p style={{ fontWeight: 700, fontSize: '1.2rem', color: 'var(--primary)' }}>{fmt(forecast)}</p></div>
                            </div>
                        </div>
                        <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: trend ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <TrendingUp size={28} color={trend ? '#10b981' : '#f59e0b'} style={{ transform: trend ? 'none' : 'scaleY(-1)' }} />
                        </div>
                    </div>
                );
            })()}

            {/* Customer Stats */}
            {customerStats.length > 0 && (
                <div className="glass-card" style={{ padding: '24px' }}>
                    <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}><Users size={18} /> Kunden</h3>
                    {customerStats.slice(0, 5).map(c => (
                        <div key={c.name} style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                            <div style={{ width: '120px', fontWeight: 600, fontSize: '0.85rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                            <div style={{ flex: 1, height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${Math.min((c.paid / c.total) * 100, 100)}%`, background: 'var(--accent-gradient)', borderRadius: '4px', transition: 'width 0.5s ease' }} />
                            </div>
                            <span style={{ fontSize: '0.85rem', fontWeight: 600, width: '100px', textAlign: 'right' }}>{fmt(c.total)}</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', width: '30px' }}>{c.count}x</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
export default Dashboard;
