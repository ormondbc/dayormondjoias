export interface PricingRule {
  id: string;
  name: string;
  markupPercentage: number;
  taxPercentage: number;
}

export interface FixedCost {
  id: string;
  name: string;
  amount: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  rawCost: number;
  operationCost: number;
  stock: number;
  imageUrl?: string;
  pdfInvoiceUrl?: string;
  pdfInvoiceName?: string;
  createdAt: string;
  syncedWithEcommerce: boolean;
  userId?: string;
  customMarkupPercentage?: number | null;
  description?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  workplace?: string;
  email?: string;
}

export interface SaleItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface Sale {
  id: string;
  customerId: string;
  items: SaleItem[];
  totalBasePrice: number;
  totalDiscount: number;
  finalTotal: number;
  date: string;
  paymentMethod?: string;
  status: 'completed' | 'pending' | 'canceled';
}

export interface ComputedProduct extends Product {
  appliedMarkup: number; // The markup actually used
  finalPrice: number; // (rawCost + operationCost) * (1 + appliedMarkup/100)
  netPrice: number;   // finalPrice * (1 - taxPercentage/100) - cardFee
  contributionMargin: number; // netPrice - (rawCost + operationCost + fixedCosts)
  marginPercentage: number;   // (contributionMargin / finalPrice) * 100
  categoryName: string;
  cardFee: number;
  cashDiscount1Piece: number;
  cashDiscountMultiplePieces: number;
}

export interface IntegrationSettings {
  platform: 'shopify' | 'nuvemshop' | 'woocommerce' | null;
  apiKey: string;
  storeUrl: string;
  autoSync: boolean;
  fixedCosts?: FixedCost[];
}
