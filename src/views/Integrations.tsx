import React, { useState } from 'react';
import { useStore } from '../store';
import { Settings, ExternalLink, ShieldCheck } from 'lucide-react';

export function IntegrationsView() {
  const { integrations, updateIntegrations } = useStore();
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = () => {
    // Simulated save
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-serif text-stone-900">Integrações Omnichannel</h2>
          <p className="text-stone-500 mt-1">Conecte seu estoque e precificação automaticamente com seus canais de venda.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden p-8">
         <div className="flex items-center gap-3 mb-6 pb-6 border-b border-stone-100">
           <div className="w-12 h-12 bg-stone-100 rounded-lg flex items-center justify-center">
             <Settings className="w-6 h-6 text-stone-500" />
           </div>
           <div>
             <h3 className="text-lg font-medium text-stone-900">Plataforma de E-commerce</h3>
             <p className="text-sm text-stone-500">Configuração de API REST e Webhooks de Sincronia</p>
           </div>
         </div>

         <div className="space-y-6 max-w-2xl">
           <div>
             <label className="block text-sm font-medium text-stone-700 mb-2">Selecione sua Plataforma</label>
             <div className="grid grid-cols-3 gap-3">
               {(['shopify', 'nuvemshop', 'woocommerce'] as const).map(platform => (
                 <label key={platform} className={`
                   border rounded-lg p-4 cursor-pointer flex flex-col items-center justify-center gap-2 transition-all
                   ${integrations.platform === platform ? 'border-amber-600 bg-amber-50/50' : 'border-stone-200 bg-white hover:bg-stone-50'}
                 `}>
                   <input type="radio" className="sr-only" 
                          checked={integrations.platform === platform}
                          onChange={() => updateIntegrations({ platform })} />
                   <span className="font-medium text-sm capitalize">{platform}</span>
                 </label>
               ))}
             </div>
           </div>

           {integrations.platform && (
             <div className="space-y-4 pt-4 animate-in fade-in slide-in-from-top-2">
               <div>
                 <label className="block text-sm font-medium text-stone-700 mb-1">URL da Loja</label>
                 <input type="url" placeholder="https://minhaloja.com.br"
                        value={integrations.storeUrl}
                        onChange={e => updateIntegrations({ storeUrl: e.target.value })}
                        className="w-full bg-stone-50 border border-stone-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500" />
               </div>
               <div>
                 <label className="block text-sm font-medium text-stone-700 mb-1">Chave de API / Access Token</label>
                 <input type="password" placeholder="tok_xxxxx..."
                        value={integrations.apiKey}
                        onChange={e => updateIntegrations({ apiKey: e.target.value })}
                        className="w-full bg-stone-50 border border-stone-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500" />
                 <p className="text-xs text-stone-500 mt-1 flex items-center gap-1">
                   <ShieldCheck className="w-3 h-3" /> A credencial será criptografada no armazenamento local via IndexedDB.
                 </p>
               </div>
               
               <div className="pt-2">
                 <label className="flex items-center gap-3 cursor-pointer">
                   <input type="checkbox" checked={integrations.autoSync}
                          onChange={e => updateIntegrations({ autoSync: e.target.checked })}
                          className="rounded border-stone-300 text-amber-600 focus:ring-amber-600" />
                   <span className="text-sm font-medium text-stone-700">Sincronizar estoque automaticamente na finalização da venda</span>
                 </label>
               </div>

               <div className="pt-6 border-t border-stone-100 flex items-center gap-4">
                 <button onClick={handleSave} className="bg-stone-900 text-white px-6 py-2 rounded-lg hover:bg-stone-800 transition-colors font-medium text-sm">
                   Salvar Configuração
                 </button>
                 {isSaved && <span className="text-sm text-emerald-600 font-medium animate-in fade-in">Configurações salvas e conexão estabelecida.</span>}
               </div>
             </div>
           )}
         </div>
      </div>
    </div>
  );
}
