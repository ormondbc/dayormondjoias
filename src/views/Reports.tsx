import React from 'react';
import { useComputedProducts } from '../store';
import { formatCurrency, exportToCSV } from '../utils';
import { Download, FileSpreadsheet } from 'lucide-react';

export function ReportsView() {
  const computedProducts = useComputedProducts();

  const handleExport = () => {
    const data = computedProducts.map(p => ({
      'SKU': p.sku,
      'Produto': p.name,
      'Categoria': p.categoryName,
      'Custo Bruto': p.rawCost,
      'Custo Operacao': p.operationCost,
      'Custo Total': p.rawCost + p.operationCost,
      'Preco Venda': p.finalPrice,
      'Receita Liquida': p.netPrice,
      'Margem (R$)': p.contributionMargin,
      'Margem (%)': p.marginPercentage.toFixed(2) + '%',
      'Estoque Físico': p.stock,
      'Lucro Total Esperado (Estoque*Margem)': (p.contributionMargin * p.stock)
    }));
    
    exportToCSV(`Relatorio_Day_Ormond_${new Date().toISOString().split('T')[0]}.csv`, data);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-serif text-stone-900">Relatórios Analíticos</h2>
          <p className="text-stone-500 mt-1">Análise detalhada de margem de contribuição por peça.</p>
        </div>
        <button 
          onClick={handleExport}
          className="flex items-center gap-2 bg-emerald-700 text-white px-4 py-2 rounded-lg hover:bg-emerald-800 transition-all font-medium text-sm shadow-sm"
        >
          <Download className="w-4 h-4" />
          Exportar Excel (CSV)
        </button>
      </div>

      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
           <h3 className="font-medium text-stone-900 flex items-center gap-2">
             <FileSpreadsheet className="w-5 h-5 text-stone-400" /> Detalhamento de Peças Cadastradas
           </h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[10px] text-stone-500 uppercase bg-stone-50 border-b border-stone-200">
              <tr>
                <th className="px-4 py-3 font-medium tracking-wider">SKU / Peça</th>
                <th className="px-4 py-3 font-medium tracking-wider text-right">Custo Base</th>
                <th className="px-4 py-3 font-medium tracking-wider text-right bg-amber-50/50 border-l border-r border-amber-100">Markup Alvo</th>
                <th className="px-4 py-3 font-medium tracking-wider text-right">Impostos</th>
                <th className="px-4 py-3 font-medium tracking-wider text-right">Margem Contrib. R$</th>
                <th className="px-4 py-3 font-medium tracking-wider text-right">Margem %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {computedProducts.map(p => (
                <tr key={p.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3">
                    <span className="font-medium text-stone-900">{p.sku}</span>
                    <span className="text-stone-500 ml-2">{p.name}</span>
                  </td>
                  <td className="px-4 py-3 text-right text-stone-600">
                     {formatCurrency(p.rawCost + p.operationCost)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-stone-900 bg-amber-50/30 border-l border-r border-amber-50">
                     {formatCurrency(p.finalPrice)}
                  </td>
                  <td className="px-4 py-3 text-right text-red-600/80">
                     - {formatCurrency(p.finalPrice - p.netPrice)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-emerald-700">
                     {formatCurrency(p.contributionMargin)}
                  </td>
                  <td className="px-4 py-3 text-right">
                     <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700">
                        {p.marginPercentage.toFixed(1)}%
                     </span>
                  </td>
                </tr>
              ))}
              {computedProducts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-stone-500">
                    Nenhum dado financeiro para gerar relatório.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
