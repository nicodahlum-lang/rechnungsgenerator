import React, { useRef, useEffect, useState } from 'react';
import { Eraser } from 'lucide-react';

interface Props { value: string; onChange: (dataUrl: string) => void; }

const SignaturePad: React.FC<Props> = ({ value, onChange }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);

    useEffect(() => {
        const c = canvasRef.current; if (!c) return;
        const ctx = c.getContext('2d'); if (!ctx) return;
        c.width = c.offsetWidth * 2; c.height = c.offsetHeight * 2;
        ctx.scale(2, 2); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#1e293b';
        if (value) { const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, c.offsetWidth, c.offsetHeight); img.src = value; }
    }, []);

    const pos = (e: React.MouseEvent | React.TouchEvent) => {
        const r = canvasRef.current!.getBoundingClientRect();
        if ('touches' in e) return { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top };
        return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const start = (e: React.MouseEvent | React.TouchEvent) => { e.preventDefault(); const ctx = canvasRef.current?.getContext('2d'); if (!ctx) return; setIsDrawing(true); const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    const draw = (e: React.MouseEvent | React.TouchEvent) => { e.preventDefault(); if (!isDrawing) return; const ctx = canvasRef.current?.getContext('2d'); if (!ctx) return; const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
    const end = () => { setIsDrawing(false); const c = canvasRef.current; if (c) onChange(c.toDataURL('image/png')); };
    const clear = () => { const c = canvasRef.current; if (!c) return; c.getContext('2d')?.clearRect(0, 0, c.width, c.height); onChange(''); };

    return (
        <div>
            <div style={{ position: 'relative', border: '1px dashed var(--border-glass)', borderRadius: '8px', overflow: 'hidden' }}>
                <canvas ref={canvasRef} style={{ width: '100%', height: '120px', cursor: 'crosshair', touchAction: 'none' }}
                    onMouseDown={start} onMouseMove={draw} onMouseUp={end} onMouseLeave={end}
                    onTouchStart={start} onTouchMove={draw} onTouchEnd={end} />
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                <button onClick={clear} className="btn" style={{ padding: '6px 12px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '0.8rem' }}>
                    <Eraser size={14} /> Löschen
                </button>
            </div>
        </div>
    );
};
export default SignaturePad;
