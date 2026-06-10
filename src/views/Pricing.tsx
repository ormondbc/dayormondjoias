import React, { useState } from 'react';
import { useStore } from '../store';
import { Percent, Plus, Trash2 } from 'lucide-react';
import { PricingRule, FixedCost } from '../types';
import { formatCurrency } from '../utils';

export function PricingRulesView() {
  const { pricingRules, addRule, updateRule, deleteRule, integrations, updateIntegrations } = useStore();
  
  const [newRule, setNewRule] = useState<Partial<PricingRule>>({ name: '', markupPercentage: 0, taxPercentage: 0 });
  const [isAdding, setIsAdding] = useState(false);

  const fixedCosts = integrations.fixedCosts || [];
  const [newFixedCost, setNewFixedCost] = useState<Partial<FixedCost>>({ name: '', amount: 0 });
  const [isAddingFixedCost, setIsAddingFixedCost] = useState(false);

  const totalFixedCosts = fixedCosts.reduce((acc, c) => acc + c.amount, 0);

  const handleAdd = () => {
    if (!newRule.name) return;
    addRule({
      id: crypto.randomUUID(),
      name: newRule.name,
      markupPercentage: Number(newRule.markupPercentage),
      taxPercentage: Number(newRule.taxPercentage)
    });
    setIsAdding(false);
    setNewRule({ name: '', markupPercentage: 0, taxPercentage: 0 });
  };

  const handleAddFixedCost = () => {
    if (!newFixedCost.name) return;
    updateIntegrations({
      fixedCosts: [...fixedCosts, {
        id: crypto.randomUUID(),
        name: newFixedCost.name,
        amount: Number(newFixedCost.amount)
      }]
    });
    setIsAddingFixedCost(false);
    setNewFixedCost({ name: '', amount: 0 });
  };

  const deleteFixedCost = (id: string) => {
    updateIntegrations({
      fixedCosts: fixedCosts.filter(c => c.id !== id)
    });
  };

  const updateFixedCost = (id: string, updates: Partial<FixedCost>) => {
    updateIntegrations({
      fixedCosts: fixedCosts.map(c => c.id === id ? { ...c, ...updates } : c)
    });
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-serif text-stone-900">Motor de Precificação</h2>
          <p className="text-stone-500 mt-1">Configure o percentual de markup e impostos por categoria de produto.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2 rounded-lg hover:bg-stone-800 transition-all font-medium text-sm shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Nova Regra
        </button>
      </div>

      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-stone-500 uppercase bg-stone-50/80 border-b border-stone-200">
            <tr>
              <th className="px-6 py-4 font-medium tracking-wider">Nome da Regra / Categoria</th>
              <th className="px-6 py-4 font-medium tracking-wider">Markup (%)</th>
              <th className="px-6 py-4 font-medium tracking-wider">Impostos & Taxas (%)</th>
              <th className="px-6 py-4 font-medium tracking-wider text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 bg-white">
            {isAdding && (
              <tr className="bg-amber-50/30">
                <td className="px-6 py-4">
                  <input type="text" placeholder="Ex: Ouro 24k" 
                         className="w-full bg-white border border-stone-200 rounded px-3 py-1.5 focus:outline-none"
                         value={newRule.name} onChange={e => setNewRule({...newRule, name: e.target.value})} autoFocus />
                </td>
                <td className="px-6 py-4">
                  <div className="relative">
                    <input type="number" 
                           className="w-24 bg-white border border-stone-200 rounded px-3 py-1.5 focus:outline-none pr-8"
                           value={newRule.markupPercentage} onChange={e => setNewRule({...newRule, markupPercentage: Number(e.target.value)})} />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 text-xs">%</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="relative">
                    <input type="number" 
                           className="w-24 bg-white border border-stone-200 rounded px-3 py-1.5 focus:outline-none pr-8"
                           value={newRule.taxPercentage} onChange={e => setNewRule({...newRule, taxPercentage: Number(e.target.value)})} />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 text-xs">%</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <button onClick={handleAdd} className="text-amber-700 font-medium text-sm hover:underline mr-4">Salvar</button>
                  <button onClick={() => setIsAdding(false)} className="text-stone-500 font-medium text-sm hover:underline">Cancelar</button>
                </td>
              </tr>
            )}
            
            {pricingRules.map(rule => (
              <tr key={rule.id} className="hover:bg-stone-50/50 transition-colors">
                <td className="px-6 py-4 font-medium text-stone-900 flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-stone-100 flex items-center justify-center text-stone-400">
                    <Percent className="w-3 h-3" />
                  </div>
                  <input type="text" value={rule.name} 
                         onChange={e => updateRule(rule.id, { name: e.target.value })}
                         className="bg-transparent border-b border-transparent hover:border-stone-300 focus:border-amber-500 focus:outline-none px-1" />
                </td>
                <td className="px-6 py-4">
                  <div className="relative inline-block">
                    <input type="number" value={rule.markupPercentage}
                           onChange={e => updateRule(rule.id, { markupPercentage: Number(e.target.value) })}
                           className="w-20 bg-transparent border-b border-transparent hover:border-stone-300 focus:border-amber-500 focus:outline-none font-medium text-stone-900 pr-4" />
                    <span className="absolute right-0 top-1/2 -translate-y-1/2 text-stone-400 text-xs">%</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="relative inline-block">
                    <input type="number" value={rule.taxPercentage}
                           onChange={e => updateRule(rule.id, { taxPercentage: Number(e.target.value) })}
                           className="w-20 bg-transparent border-b border-transparent hover:border-stone-300 focus:border-amber-500 focus:outline-none font-medium text-stone-900 pr-4" />
                    <span className="absolute right-0 top-1/2 -translate-y-1/2 text-stone-400 text-xs">%</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <button onClick={() => deleteRule(rule.id)} className="text-stone-400 hover:text-red-600 transition-colors">
                    <Trash2 className="w-4 h-4 ml-auto" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="bg-stone-100/50 rounded-lg p-4 border border-stone-200">
        <h4 className="text-sm font-semibold text-stone-800 mb-2">Como o sistema precifica?</h4>
        <p className="text-xs text-stone-600 leading-relaxed max-w-3xl">
          1. O custo base é calculado somando o <strong>Custo Bruto</strong> com o <strong>Custo Operacional</strong> da peça.<br/>
          2. O <strong>Preço de Venda (Final)</strong> é gerado aplicando o <strong>Markup</strong> sobre o custo base.<br/>
          3. A <strong>Margem de Contribuição Liquida</strong> reflete o Preço de Venda subtraído das Taxas/Impostos e dos custos originais.
        </p>
      </div>

      <div className="flex justify-between items-end pt-8 mt-8 border-t border-stone-200">
        <div>
          <h2 className="text-2xl font-serif text-stone-900">Custos Operacionais Fixos (Embalagem e Envio)</h2>
          <p className="text-stone-500 mt-1">Valores padrão agregados automaticamente ao Custo Operacional de cada nova peça cadastrada.</p>
        </div>
        <div className="flex gap-4 items-center">
          <div className="text-right">
             <span className="text-sm text-stone-500 mr-2">Custo Fixo Total por Peça:</span>
             <span className="font-medium text-stone-900 border-b border-stone-300 pb-0.5">{formatCurrency(totalFixedCosts)}</span>
          </div>
          <button 
            onClick={() => setIsAddingFixedCost(true)}
            className="flex items-center gap-2 bg-stone-100 text-stone-700 border border-stone-200 px-4 py-2 rounded-lg hover:bg-stone-200 transition-all font-medium text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Adicionar Item
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden mb-8">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-stone-500 uppercase bg-stone-50/80 border-b border-stone-200">
            <tr>
              <th className="px-6 py-4 font-medium tracking-wider">Descrição (Papelaria, Embalagem, etc)</th>
              <th className="px-6 py-4 font-medium tracking-wider">Custo (R$)</th>
              <th className="px-6 py-4 font-medium tracking-wider text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 bg-white">
            {isAddingFixedCost && (
              <tr className="bg-stone-50/30">
                <td className="px-6 py-4">
                  <input type="text" placeholder="Ex: Sacola Kraft" 
                         className="w-full bg-white border border-stone-200 rounded px-3 py-1.5 focus:outline-none"
                         value={newFixedCost.name || ''} onChange={e => setNewFixedCost({...newFixedCost, name: e.target.value})} autoFocus />
                </td>
                <td className="px-6 py-4">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-xs">R$</span>
                    <input type="number" step="0.01"
                           className="w-32 bg-white border border-stone-200 rounded px-3 py-1.5 focus:outline-none pl-8"
                           value={newFixedCost.amount || ''} onChange={e => setNewFixedCost({...newFixedCost, amount: Number(e.target.value)})} />
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <button onClick={handleAddFixedCost} className="text-amber-700 font-medium text-sm hover:underline mr-4">Salvar</button>
                  <button onClick={() => setIsAddingFixedCost(false)} className="text-stone-500 font-medium text-sm hover:underline">Cancelar</button>
                </td>
              </tr>
            )}
            
            {fixedCosts.map(cost => (
              <tr key={cost.id} className="hover:bg-stone-50/50 transition-colors">
                <td className="px-6 py-4 font-medium text-stone-900 flex items-center gap-2">
                  <input type="text" value={cost.name} 
                         onChange={e => updateFixedCost(cost.id, { name: e.target.value })}
                         className="bg-transparent border-b border-transparent hover:border-stone-300 focus:border-amber-500 focus:outline-none px-1 w-full" />
                </td>
                <td className="px-6 py-4">
                  <div className="relative inline-block">
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 text-xs">R$</span>
                    <input type="number" step="0.01" value={cost.amount}
                           onChange={e => updateFixedCost(cost.id, { amount: Number(e.target.value) })}
                           className="w-24 bg-transparent border-b border-transparent hover:border-stone-300 focus:border-amber-500 focus:outline-none font-medium text-stone-900 pl-5" />
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <button onClick={() => deleteFixedCost(cost.id)} className="text-stone-400 hover:text-red-600 transition-colors">
                    <Trash2 className="w-4 h-4 ml-auto" />
                  </button>
                </td>
              </tr>
            ))}
            {fixedCosts.length === 0 && !isAddingFixedCost && (
              <tr>
                <td colSpan={3} className="px-6 py-8 text-center text-stone-500">
                  Nenhum custo fixo cadastrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
