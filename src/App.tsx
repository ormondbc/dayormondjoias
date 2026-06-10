import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './views/Dashboard';
import { CatalogView } from './views/Catalog';
import { PricingRulesView } from './views/Pricing';
import { ReportsView } from './views/Reports';
import { IntegrationsView } from './views/Integrations';
import { ShowroomView } from './views/Showroom';
import { PosView } from './views/Pos';
import { auth, db } from './firebase';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { useStore } from './store';
import { Product, PricingRule, IntegrationSettings } from './types';

export default function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const setInitialData = useStore(state => state.setInitialData);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    let products: Product[] = [];
    let pricingRules: PricingRule[] = [];
    let integrations: IntegrationSettings = { platform: null, apiKey: '', storeUrl: '', autoSync: false };
    let customers: any[] = [];
    let sales: any[] = [];

    const updateStore = () => {
      setInitialData(products, pricingRules, integrations, customers, sales);
    };

    const unsubProducts = onSnapshot(collection(db, `users/${user.uid}/products`), (snap) => {
      products = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
      updateStore();
    });

    const unsubRules = onSnapshot(collection(db, `users/${user.uid}/pricingRules`), (snap) => {
      pricingRules = snap.docs.map(d => ({ id: d.id, ...d.data() } as PricingRule));
      updateStore();
    });

    const unsubIntegrations = onSnapshot(doc(db, `users/${user.uid}/integrations`, 'settings'), (snap) => {
      if (snap.exists()) {
        integrations = snap.data() as IntegrationSettings;
        if (!integrations.fixedCosts) {
          integrations.fixedCosts = [
            { id: '1', name: 'Sacola', amount: 1.75 },
            { id: '2', name: 'Caixinha', amount: 0.80 },
            { id: '3', name: 'Certificado 4x4', amount: 0.11 },
            { id: '4', name: 'Tags agradecimento', amount: 0.50 },
            { id: '5', name: 'Papel seda', amount: 0.33 },
            { id: '6', name: 'Cetin', amount: 0.20 },
            { id: '7', name: 'Envio', amount: 1.70 },
          ];
        }
      } else {
        integrations.fixedCosts = [
          { id: '1', name: 'Sacola', amount: 1.75 },
          { id: '2', name: 'Caixinha', amount: 0.80 },
          { id: '3', name: 'Certificado 4x4', amount: 0.11 },
          { id: '4', name: 'Tags agradecimento', amount: 0.50 },
          { id: '5', name: 'Papel seda', amount: 0.33 },
          { id: '6', name: 'Cetin', amount: 0.20 },
          { id: '7', name: 'Envio', amount: 1.70 },
        ];
      }
      updateStore();
    });

    const unsubCustomers = onSnapshot(collection(db, `users/${user.uid}/customers`), (snap) => {
      customers = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));
      updateStore();
    });

    const unsubSales = onSnapshot(collection(db, `users/${user.uid}/sales`), (snap) => {
      sales = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));
      updateStore();
    });

    return () => {
      unsubProducts();
      unsubRules();
      unsubIntegrations();
      unsubCustomers();
      unsubSales();
    };
  }, [user, setInitialData]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      console.error(e);
      alert('Erro ao fazer login. Tente novamente.');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-4 border-amber-600 border-t-transparent animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-xl shadow-sm border border-stone-200 max-w-sm w-full text-center">
          <svg width="40" height="60" viewBox="0 0 50 80" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" className="text-[#60412e] mx-auto mb-4">
            <path d="M25 5 L35 55 L25 75 L15 55 Z" />
            <path d="M25 5 L10 35 C5 45 5 55 15 65 L25 75" />
            <path d="M25 5 L40 35 C45 45 45 55 35 65 L25 75" />
            <path d="M25 62 L29 67 L25 72 L21 67 Z" />
          </svg>
          <h1 className="font-serif text-2xl text-[#60412e] mb-2">Day Ormond</h1>
          <p className="text-sm text-stone-500 mb-8">Faça login para acessar o sistema ERP e salvar seus dados na nuvem com segurança.</p>
          <button
            onClick={handleLogin}
            className="w-full py-2 bg-[#60412e] text-white rounded-lg hover:bg-[#7b5844] transition-colors font-medium shadow-sm"
          >
            Entrar com Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 flex">
      <Sidebar currentView={currentView} onChangeView={setCurrentView} />
      
      <main className="flex-1 ml-64 min-w-0 bg-stone-50">
        <div className="p-8">
          {currentView === 'dashboard' && <DashboardView />}
          {currentView === 'catalog' && <CatalogView />}
          {currentView === 'showroom' && <ShowroomView />}
          {currentView === 'pos' && <PosView />}
          {currentView === 'pricing' && <PricingRulesView />}
          {currentView === 'reports' && <ReportsView />}
          {currentView === 'integrations' && <IntegrationsView />}
        </div>
      </main>
    </div>
  );
}

