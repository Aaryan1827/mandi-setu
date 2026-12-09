/**
 * Demo buyer directory and initial mock order items for Group Pool and My Sales tabs.
 */
import type { SellingRequest, VerifiedBuyerItem } from '../types/index.js';

export const SAMPLE_BUYERS: readonly VerifiedBuyerItem[] = [
  {
    id: 'buyer-sahyadri',
    name: 'Sahyadri Agro FPO Procurement',
    location: 'Nashik / Mohadi',
    crops: ['Onion', 'Tomato', 'Maize'],
    minQuintals: 5,
    maxQuintals: 150,
    indicativePrice: '₹2,300 – ₹2,780 / qtl',
    paymentTerms: 'NEFT within 48 hrs',
    verificationCriteria: 'Demo verification: FPO registration, GST, and mandi license checked.',
  },
  {
    id: 'buyer-pune-fresh',
    name: 'Deccan Cold Chain Traders',
    location: 'Market Yard, Pune',
    crops: ['Tomato', 'Onion'],
    minQuintals: 1,
    maxQuintals: 80,
    indicativePrice: '₹1,950 – ₹2,400 / qtl',
    paymentTerms: 'UPI / IMPS same day',
    verificationCriteria: 'Demo verification: APMC trader pass and bank settlement history.',
  },
  {
    id: 'buyer-kolhapur-oil',
    name: 'Panchganga Oilseed & Cotton Mill',
    location: 'Kolhapur MIDC',
    crops: ['Soybean', 'Cotton', 'Maize'],
    minQuintals: 5,
    maxQuintals: 500,
    indicativePrice: '₹2,350 – ₹7,550 / qtl',
    paymentTerms: 'Bank transfer 24 hrs',
    verificationCriteria: 'Demo verification: Mill factory license and e-NAM trader ID.',
  },
];

export const INITIAL_DEMO_ORDERS: readonly SellingRequest[] = [
  {
    id: 'DEMO-104',
    crop: 'Onion',
    quantity: 18,
    targetMandi: 'Lasalgaon Mandi',
    channel: 'pool',
    buyerName: 'Sahyadri Agro FPO Procurement',
    estimatedNet: 44100,
    status: 'paid',
    createdAt: '2026-12-06',
    provenance: {
      commodity: 'Onion',
      grade: 'Grade A',
      unit: 'Quintal (100 kg)',
      date: '2026-12-06',
      source: 'Sample data - replace with Agmarknet',
    },
    activityLog: [
      {
        id: 'act-1',
        timestamp: '2026-12-06',
        message: 'Sample settled demo order',
        actor: 'buyer',
      },
    ],
  },
];
