import React, { useMemo } from 'react';
import { useComputedProducts, useStore } from '../store';
import { formatCurrency } from '../utils';
import { Layers, TrendingUp, Gem, AlertCircle, DollarSign } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

export function DashboardView() {
  const computedProducts = useComputedProducts();
  const { sales } = useStore();
  
  const totalItems = computedProducts.reduce((acc, curr) => acc + (Number(curr.stock) || 0), 0);
  const lowStockItems = computedProducts.filter(p => {
    const stock = Number(p.stock) || 0;
    return stock > 0 && stock <= 3;
  }).length;
  
  const totalStockValueCost = computedProducts.reduce((acc, curr) => 
    acc + ((curr.rawCost + curr.operationCost) * curr.stock), 0);
    
  const totalExpectedRevenue = computedProducts.reduce((acc, curr) => 
    acc + (curr.finalPrice * curr.stock), 0);
    
  const expectedProfit = computedProducts.reduce((acc, curr) => 
    acc + (curr.contributionMargin * curr.stock), 0);

  const salesThisMonth = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    return sales.reduce((acc, sale) => {
      if (new Date(sale.date).getTime() >= startOfMonth) {
        return acc + sale.finalTotal;
      }
      return acc;
    }, 0);
  }, [sales]);

  // Group by category for a simple chart
  const dataByCategory = computedProducts.reduce((acc, curr) => {
    const existing = acc.find(x => x.name === curr.categoryName);
    if (existing) {
      existing.value += curr.stock;
    } else {
      acc.push({ name: curr.categoryName, value: curr.stock });
    }
    return acc;
  }, [] as {name: string, value: number}[]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl font-serif text-stone-900">Visão Geral</h2>
        <p className="text-stone-500 mt-1">Resumo financeiro e de estoque do seu negócio.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <KPI Card title="Vendas no Mês" value={formatCurrency(salesThisMonth)} icon={DollarSign} textClass="text-emerald-700" />
        <KPI Card title="Valor de Estoque" value={formatCurrency(totalStockValueCost)} icon={Layers} />
        <KPI Card title="Receita Potencial" value={formatCurrency(totalExpectedRevenue)} icon={TrendingUp} />
        <KPI Card title="Lucro Esperado" value={formatCurrency(expectedProfit)} icon={Gem} textClass="text-amber-700" />
        <KPI Card title="Alerta de Estoque Baixo" value={`${lowStockItems} itens`} icon={AlertCircle} textClass={lowStockItems > 0 ? "text-red-600" : "text-stone-600"} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-stone-200 p-6 shadow-sm">
          <h3 className="font-medium text-stone-900 mb-6">Distribuição de Estoque (Peças por Categoria)</h3>
          <div className="h-72">
            {dataByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={dataByCategory}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#b45309" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#b45309" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#78716c'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#78716c'}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e7e5e4', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Area type="monotone" dataKey="value" stroke="#b45309" strokeWidth={2} fillOpacity={1} fill="url(#colorValue)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
               <div className="w-full h-full flex items-center justify-center text-stone-400">
                 Nenhum produto cadastrado
               </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm flex flex-col">
          <h3 className="font-medium text-stone-900 mb-4">Ações Rápidas</h3>
          <ul className="space-y-3 flex-1">
             <li className="flex justify-between items-center py-2 border-b border-stone-100">
               <span className="text-sm text-stone-600">Total de Peças Físicas</span>
               <span className="font-medium text-stone-900">{totalItems}</span>
             </li>
             <li className="flex justify-between items-center py-2 border-b border-stone-100">
               <span className="text-sm text-stone-600">Margem Média Geral</span>
               <span className="font-medium text-amber-700">
                 {totalExpectedRevenue > 0 ? ((expectedProfit / totalExpectedRevenue) * 100).toFixed(1) + '%' : '0%'}
               </span>
             </li>
          </ul>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm mt-6">
        <h3 className="font-medium text-stone-900 mb-4">Últimas Vendas</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-stone-500 bg-stone-50 border-b border-stone-200 uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Data</th>
                <th className="px-4 py-3 font-medium">Itens Vendidos</th>
                <th className="px-4 py-3 font-medium text-right">Valor Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sales.slice().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10).map(sale => {
                const date = new Date(sale.date);
                const itemsCount = sale.items.reduce((acc, item) => acc + item.quantity, 0);
                const itemsDesc = sale.items.map(item => {
                  const product = computedProducts.find(p => p.id === item.productId);
                  return `${item.quantity}x ${product ? product.name : 'Produto Removido'}`;
                }).join(', ');
                
                return (
                  <tr key={sale.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-4 py-3 text-stone-900 whitespace-nowrap">
                      {date.toLocaleDateString('pt-BR')} {date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-4 py-3 text-stone-600 truncate max-w-md" title={itemsDesc}>
                      <span className="font-medium text-stone-900">{itemsCount} peças</span> - {itemsDesc}
                    </td>
                    <td className="px-4 py-3 text-emerald-700 font-medium text-right">
                      {formatCurrency(sale.finalTotal)}
                    </td>
                  </tr>
                );
              })}
              {sales.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-stone-500 bg-stone-50/50">Nenhuma venda realizada ainda.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KPI({ title, value, icon: Icon, trend, textClass = "text-stone-900" }: any) {
  return (
    <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm flex flex-col justify-between">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-stone-500 text-sm font-medium">{title}</h3>
        <div className="bg-stone-50 p-2 rounded-md">
          <Icon className="w-5 h-5 text-stone-400" />
        </div>
      </div>
      <div>
        <p className={`text-2xl font-serif ${textClass}`}>{value}</p>
        {trend && <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full mt-2 inline-block">{trend} mês</span>}
      </div>
    </div>
  );
}
