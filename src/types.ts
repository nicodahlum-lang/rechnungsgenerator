export interface LineItem {
    id: string;
    description: string;
    quantity: number;
    price: number;
    unit: string;
    taxRate?: number; // per-item tax rate override
}

export interface SenderProfile {
    name: string; email: string; address: string; taxId: string;
    iban: string; bic: string; bank: string; paypalUsername: string;
    logo: string; isKleingewerbe: boolean;
}

export interface Customer {
    id: string; name: string; email: string; address: string;
}

export type InvoiceTemplate = 'modern' | 'classic' | 'minimalist' | 'dark';
export type InvoiceStatus = 'Entwurf' | 'Gesendet' | 'Bezahlt';
export type DocumentType = 'rechnung' | 'angebot' | 'gutschrift';

export interface InvoiceData {
    id: string;
    invoiceNumber: string;
    date: string;
    dueDate: string;
    senderName: string;
    senderEmail: string;
    senderAddress: string;
    senderTaxId: string;
    senderIBAN: string;
    senderBIC: string;
    senderBank: string;
    clientName: string;
    clientEmail: string;
    clientAddress: string;
    items: LineItem[];
    notes: string;
    taxRate: number;
    isKleingewerbe: boolean;
    status: InvoiceStatus;
    template: InvoiceTemplate;
    accentColor: string;
    logo: string;
    signature: string;
    paypalUsername: string;
    paidAmount: number;
    internalNotes: string;
    documentType: DocumentType;
    discount: number;
    discountAmount: number;
    servicePeriodStart: string;
    servicePeriodEnd: string;
    dunningLevel: number; // 0 = none, 1-3 = mahnung level
}

const today = () => new Date().toISOString().split('T')[0];
const in14 = () => new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];

export const createEmptyInvoice = (): InvoiceData => ({
    id: Date.now().toString(),
    invoiceNumber: 'RE-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000),
    date: today(), dueDate: in14(),
    senderName: '', senderEmail: '', senderAddress: '', senderTaxId: '',
    senderIBAN: '', senderBIC: '', senderBank: '',
    clientName: '', clientEmail: '', clientAddress: '',
    items: [{ id: '1', description: '', quantity: 1, price: 0, unit: 'Stück' }],
    notes: '', taxRate: 19, isKleingewerbe: true,
    status: 'Entwurf', template: 'modern', accentColor: '#6366f1',
    logo: '', signature: '', paypalUsername: '', paidAmount: 0,
    internalNotes: '', documentType: 'rechnung',
    discount: 0, discountAmount: 0,
    servicePeriodStart: '', servicePeriodEnd: '',
    dunningLevel: 0,
});

export const createInvoiceFromProfile = (p: SenderProfile): InvoiceData => ({
    ...createEmptyInvoice(),
    senderName: p.name, senderEmail: p.email, senderAddress: p.address,
    senderTaxId: p.taxId, senderIBAN: p.iban, senderBIC: p.bic,
    senderBank: p.bank, paypalUsername: p.paypalUsername,
    logo: p.logo, isKleingewerbe: p.isKleingewerbe,
});

export const calculateTotals = (inv: InvoiceData) => {
    const subtotal = inv.items.reduce((s, i) => s + i.quantity * i.price, 0);
    const dv = subtotal * ((inv.discount || 0) / 100) + (inv.discountAmount || 0);
    const afterDiscount = Math.max(subtotal - dv, 0);
    // Per-item tax if any item has taxRate override
    const hasPerItemTax = inv.items.some(i => i.taxRate !== undefined && i.taxRate !== null);
    let taxAmount: number;
    if (inv.isKleingewerbe) {
        taxAmount = 0;
    } else if (hasPerItemTax) {
        const discountRatio = subtotal > 0 ? afterDiscount / subtotal : 1;
        taxAmount = inv.items.reduce((s, i) => {
            const itemTotal = i.quantity * i.price * discountRatio;
            const rate = i.taxRate ?? inv.taxRate;
            return s + itemTotal * (rate / 100);
        }, 0);
    } else {
        taxAmount = afterDiscount * (inv.taxRate / 100);
    }
    return { subtotal, discountValue: dv, afterDiscount, taxAmount, total: afterDiscount + taxAmount };
};

export const fmt = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });

export const ACCENT_COLORS = [
    { name: 'Indigo', value: '#6366f1' }, { name: 'Emerald', value: '#10b981' },
    { name: 'Rose', value: '#f43f5e' }, { name: 'Amber', value: '#f59e0b' },
    { name: 'Cyan', value: '#06b6d4' }, { name: 'Violet', value: '#8b5cf6' },
    { name: 'Sky', value: '#0ea5e9' }, { name: 'Orange', value: '#f97316' },
];

export const UNITS = ['Stück', 'Stunden', 'Tage', 'Pauschal', 'Seiten', 'kg', 'm', 'm²', 'Liter'];
