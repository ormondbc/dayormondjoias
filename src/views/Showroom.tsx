import React, { useState } from 'react';
import { useStore, useComputedProducts } from '../store';
import { formatCurrency } from '../utils';
import { Search, Image as ImageIcon, Sparkles } from 'lucide-react';
import { ProductDetailsModal } from '../components/ProductDetailsModal';
import { SearchByImageModal } from '../components/SearchByImageModal';

export function ShowroomView() {
  const computedProducts = useComputedProducts();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [isAiSearchOpen, setIsAiSearchOpen] = useState(false);

  const filteredProducts = computedProducts.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-serif text-stone-900">Catálogo de Venda</h2>
          <p className="text-stone-500 mt-1">Visualize seus produtos com os preços finais para exibir aos clientes.</p>
        </div>
      </div>

      <div className="flex gap-3">
        <div className="flex bg-white rounded-lg border border-stone-200 px-3 py-2 w-full max-w-md shadow-sm">
          <Search className="text-stone-400 w-5 h-5 mr-2" />
          <input 
            type="text" 
            placeholder="Buscar peça ao cliente..." 
            className="bg-transparent border-none outline-none w-full text-sm placeholder:text-stone-400 text-stone-900"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button 
          onClick={() => setIsAiSearchOpen(true)}
          className="flex items-center gap-2 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-800 px-4 py-2 rounded-lg font-medium text-sm transition-colors border border-amber-200/50"
        >
          <Sparkles className="w-4 h-4" />
          <span className="hidden sm:inline">Buscar por Imagem IA</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-stone-500 uppercase bg-stone-50/80 border-b border-stone-200">
            <tr>
              <th className="px-6 py-4 font-medium tracking-wider w-16">Foto</th>
              <th className="px-6 py-4 font-medium tracking-wider">SKU</th>
              <th className="px-6 py-4 font-medium tracking-wider">Produto</th>
              <th className="px-6 py-4 font-medium tracking-wider text-right">Preço de Venda</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 bg-white">
            {filteredProducts.map(product => (
              <tr 
                key={product.id} 
                className="hover:bg-stone-50/80 transition-colors cursor-pointer"
                onClick={() => setSelectedProduct(product)}
              >
                <td className="px-6 py-4">
                  {product.imageUrl ? (
                    <img src={product.imageUrl} alt="" className="w-10 h-10 rounded object-cover border border-stone-200 bg-stone-50" />
                  ) : (
                    <div className="w-10 h-10 rounded bg-stone-100 flex items-center justify-center border border-stone-200">
                      <ImageIcon className="w-4 h-4 text-stone-300" />
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 text-stone-500 font-mono text-xs">
                  {product.sku}
                </td>
                <td className="px-6 py-4">
                  <div className="font-medium text-stone-900 text-base">{product.name}</div>
                  <div className="text-xs text-stone-500 mt-1">{product.categoryName}</div>
                </td>
                <td className="px-6 py-4 text-right">
                  <span className="font-medium text-lg text-stone-900">{formatCurrency(product.finalPrice)}</span>
                  <div className="text-[10px] text-stone-500 mt-1">ou 3x de {formatCurrency(product.finalPrice / 3)} s/juros</div>
                  <div className="text-[10px] text-amber-600 font-medium">À vista: {formatCurrency(product.cashDiscount1Piece)} (-5%)</div>
                  <div className="text-xs text-emerald-600 mt-1.5 font-medium">Pronta Entrega</div>
                </td>
              </tr>
            ))}
            {filteredProducts.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-stone-500">
                  Nenhum produto encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {selectedProduct && (
        <ProductDetailsModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
      
      {isAiSearchOpen && (
        <SearchByImageModal 
          catalog={computedProducts.map(p => ({ sku: p.sku, name: p.name, categoryName: p.categoryName, description: p.description }))}
          onClose={() => setIsAiSearchOpen(false)} 
          onImageMatched={(sku) => {
            setSearchTerm(sku);
            const foundProduct = computedProducts.find(p => p.sku === sku);
            if (foundProduct) {
              setSelectedProduct(foundProduct);
            }
          }} 
        />
      )}
    </div>
  );
}
