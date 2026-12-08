export interface VerifiedBuyerItem {
  id: string;
  name: string;
  location: string;
  crops: string;
  indicativePrice: string;
  capacityRange: string;
  paymentTerms: string;
}

export interface MockOrderItem {
  id: string;
  lotCode: string;
  crop: string;
  quantityQuintals: number;
  market: string;
  status: 'dispatched' | 'weighed' | 'settled';
  updatedAt: string;
}

export const SAMPLE_BUYERS: readonly VerifiedBuyerItem[] = [
  {
    id: 'buyer-sahyadri',
    name: 'Sahyadri Agro FPO Procurement',
    location: 'Nashik / Mohadi',
    crops: 'Onion, Tomato',
    indicativePrice: '₹2,520 – ₹2,780 / qtl',
    capacityRange: '5 – 120 qtl',
    paymentTerms: 'NEFT within 48 hrs',
  },
  {
    id: 'buyer-pune-fresh',
    name: 'Deccan Cold Chain Traders',
    location: 'Market Yard, Pune',
    crops: 'Tomato, Onion',
    indicativePrice: '₹1,950 – ₹2,400 / qtl',
    capacityRange: '10 – 80 qtl',
    paymentTerms: 'UPI / IMPS same day',
  },
  {
    id: 'buyer-kolhapur-oil',
    name: 'Panchganga Oilseed Mill',
    location: 'Kolhapur MIDC',
    crops: 'Soybean',
    indicativePrice: '₹4,680 – ₹4,890 / qtl',
    capacityRange: '15 – 250 qtl',
    paymentTerms: 'Bank transfer 24 hrs',
  },
];

export const SAMPLE_ORDERS: readonly MockOrderItem[] = [
  {
    id: 'ord-101',
    lotCode: 'MS-2026-104',
    crop: 'Onion (Grade A)',
    quantityQuintals: 18,
    market: 'Lasalgaon Mandi',
    status: 'settled',
    updatedAt: '2026-12-06',
  },
  {
    id: 'ord-102',
    lotCode: 'MS-2026-119',
    crop: 'Soybean (FAQ)',
    quantityQuintals: 25,
    market: 'Pune Mandi',
    status: 'weighed',
    updatedAt: '2026-12-08',
  },
  {
    id: 'ord-103',
    lotCode: 'MS-2026-127',
    crop: 'Tomato (Grade A)',
    quantityQuintals: 10,
    market: 'Nashik Mandi',
    status: 'dispatched',
    updatedAt: '2026-12-08',
  },
];
