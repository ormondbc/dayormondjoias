import { create } from 'zustand';
import { PricingRule, Product, IntegrationSettings, ComputedProduct, Customer, Sale } from './types';
import { useMemo } from 'react';
import { db, auth } from './firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot, query, getDocs } from 'firebase/firestore';

interface AppState {
  products: Product[];
  pricingRules: PricingRule[];
  integrations: IntegrationSettings;
  customers: Customer[];
  sales: Sale[];
  
  // Actions
  addProduct: (product: Product) => Promise<void>;
  updateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  
  addRule: (rule: PricingRule) => Promise<void>;
  updateRule: (id: string, rule: Partial<PricingRule>) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
  
  updateIntegrations: (settings: Partial<IntegrationSettings>) => Promise<void>;
  syncProductsExternal: () => Promise<void>;

  addCustomer: (customer: Customer) => Promise<void>;
  updateCustomer: (id: string, customer: Partial<Customer>) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;

  addSale: (sale: Sale) => Promise<void>;
  updateSale: (id: string, sale: Partial<Sale>) => Promise<void>;
  deleteSale: (id: string) => Promise<void>;

  setInitialData: (products: Product[], pricingRules: PricingRule[], integrations: IntegrationSettings, customers: Customer[], sales: Sale[]) => void;
}

export const useStore = create<AppState>()(
  (set, get) => ({
    products: [],
    pricingRules: [],
    customers: [],
    sales: [],
    integrations: {
      platform: null,
      apiKey: '',
      storeUrl: '',
      autoSync: false,
      fixedCosts: [
        { id: '1', name: 'Sacola', amount: 1.75 },
        { id: '2', name: 'Caixinha', amount: 0.80 },
        { id: '3', name: 'Certificado 4x4', amount: 0.11 },
        { id: '4', name: 'Tags agradecimento', amount: 0.50 },
        { id: '5', name: 'Papel seda', amount: 0.33 },
        { id: '6', name: 'Cetin', amount: 0.20 },
        { id: '7', name: 'Envio', amount: 1.70 },
      ]
    },

    setInitialData: (products, pricingRules, integrations, customers, sales) => 
      set({ products, pricingRules, integrations, customers, sales }),

    addProduct: async (product) => {
      const user = auth.currentUser;
      if (!user) return;
      const productWithUser = { ...product, userId: user.uid };
      await setDoc(doc(db, `users/${user.uid}/products`, product.id), productWithUser);
      // Let onSnapshot handle local state update
    },
    
    updateProduct: async (id, updates) => {
      try {
        const user = auth.currentUser;
        if (!user) return;
        
        // Remove undefined values to avoid Firestore errors
        const sanitizedUpdates = Object.fromEntries(
          Object.entries(updates).filter(([_, v]) => v !== undefined)
        );

        await setDoc(doc(db, `users/${user.uid}/products`, id), sanitizedUpdates, { merge: true });
      } catch (err) {
        console.error("updateProduct error:", err);
      }
    },
    
    deleteProduct: async (id) => {
      const user = auth.currentUser;
      if (!user) return;
      await deleteDoc(doc(db, `users/${user.uid}/products`, id));
    },

    addRule: async (rule) => {
      const user = auth.currentUser;
      if (!user) return;
      const ruleWithUser = { ...rule, userId: user.uid };
      await setDoc(doc(db, `users/${user.uid}/pricingRules`, rule.id), ruleWithUser);
    },
    
    updateRule: async (id, updates) => {
      const user = auth.currentUser;
      if (!user) return;
      const rule = get().pricingRules.find(r => r.id === id);
      if (!rule) return;
      await setDoc(doc(db, `users/${user.uid}/pricingRules`, id), { ...rule, ...updates }, { merge: true });
    },
    
    deleteRule: async (id) => {
      const user = auth.currentUser;
      if (!user) return;
      await deleteDoc(doc(db, `users/${user.uid}/pricingRules`, id));
    },

    updateIntegrations: async (updates) => {
      const user = auth.currentUser;
      if (!user) return;
      const current = get().integrations;
      const newValue = { ...current, ...updates, userId: user.uid };
      await setDoc(doc(db, `users/${user.uid}/integrations`, 'settings'), newValue);
    },

    syncProductsExternal: async () => {
      const user = auth.currentUser;
      if (!user) return;
      
      const pSnapshot = await getDocs(collection(db, `users/${user.uid}/products`));
      const batchPromises = pSnapshot.docs.map(d => 
        setDoc(doc(db, `users/${user.uid}/products`, d.id), { syncedWithEcommerce: true }, { merge: true })
      );
      await Promise.all(batchPromises);
    },

    addCustomer: async (customer) => {
      const user = auth.currentUser;
      if (!user) return;
      await setDoc(doc(db, `users/${user.uid}/customers`, customer.id), customer);
    },

    updateCustomer: async (id, updates) => {
      const user = auth.currentUser;
      if (!user) return;
      const customer = get().customers.find(c => c.id === id);
      if (!customer) return;
      await setDoc(doc(db, `users/${user.uid}/customers`, id), { ...customer, ...updates }, { merge: true });
    },

    deleteCustomer: async (id) => {
      const user = auth.currentUser;
      if (!user) return;
      await deleteDoc(doc(db, `users/${user.uid}/customers`, id));
    },

    addSale: async (sale) => {
      const user = auth.currentUser;
      if (!user) return;
      await setDoc(doc(db, `users/${user.uid}/sales`, sale.id), sale);
    },

    updateSale: async (id, updates) => {
      const user = auth.currentUser;
      if (!user) return;
      const sale = get().sales.find(s => s.id === id);
      if (!sale) return;
      await setDoc(doc(db, `users/${user.uid}/sales`, id), { ...sale, ...updates }, { merge: true });
    },

    deleteSale: async (id) => {
      const user = auth.currentUser;
      if (!user) return;
      await deleteDoc(doc(db, `users/${user.uid}/sales`, id));
    }
  })
);

export function useComputedProducts(): ComputedProduct[] {
  const products = useStore(state => state.products);
  const pricingRules = useStore(state => state.pricingRules);
  const integrations = useStore(state => state.integrations);

  return useMemo(() => {
    const totalFixedCosts = (integrations.fixedCosts || []).reduce((acc, c) => acc + c.amount, 0);

    return products.map(product => {
      const rule = pricingRules.find(r => r.id === product.categoryId) || { 
        id: 'default', name: 'Sem Regra', markupPercentage: 0, taxPercentage: 0 
      };
      
      const totalCost = product.rawCost + (product.operationCost || 0) + totalFixedCosts;
      const appliedMarkup = product.customMarkupPercentage !== undefined && product.customMarkupPercentage !== null 
        ? product.customMarkupPercentage 
        : rule.markupPercentage;

      const finalPrice = totalCost * (1 + appliedMarkup / 100);
      const cardFee = finalPrice * 0.07;
      const netPrice = finalPrice * (1 - rule.taxPercentage / 100) - cardFee;
      const contributionMargin = netPrice - totalCost;
      const marginPercentage = finalPrice > 0 ? (contributionMargin / finalPrice) * 100 : 0;

      const cashDiscount1Piece = finalPrice * 0.95;
      const cashDiscountMultiplePieces = finalPrice * 0.93;

      return {
        ...product,
        appliedMarkup,
        finalPrice,
        netPrice,
        contributionMargin,
        marginPercentage,
        categoryName: rule.name,
        cardFee,
        cashDiscount1Piece,
        cashDiscountMultiplePieces
      };
    });
  }, [products, pricingRules, integrations]);
}

