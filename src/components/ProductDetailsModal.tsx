import React, { useState } from 'react';
import { X, Sparkles, Loader2 } from 'lucide-react';
import { useStore, type ComputedProduct } from '../store';

interface ProductDetailsModalProps {
  product: ComputedProduct;
  onClose: () => void;
}

export function ProductDetailsModal({ product, onClose }: ProductDetailsModalProps) {
  const { updateProduct } = useStore();
  const [description, setDescription] = useState(product.description || '');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateDescription = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch('/api/generate-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: product.name, imageUrl: product.imageUrl }),
      });
      const data = await res.json();
      if (data.description) {
        setDescription(data.description);
        updateProduct(product.id, { description: data.description });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm px-4 py-8">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden flex flex-col md:flex-row max-h-full relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-white/80 md:bg-stone-50 rounded-full hover:bg-stone-100 transition-colors"
        >
          <X className="w-5 h-5 text-stone-600" />
        </button>

        <div className="md:w-1/2 bg-stone-50 flex items-center justify-center p-8 min-h-[300px]">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="max-w-full max-h-[500px] object-contain rounded-lg shadow-sm" />
          ) : (
            <div className="w-48 h-48 bg-stone-200 rounded flex items-center justify-center text-stone-400">
              Sem Imagem
            </div>
          )}
        </div>
        
        <div className="md:w-1/2 p-8 overflow-y-auto flex flex-col">
          <div className="mb-2 text-xs font-semibold text-amber-600 tracking-wider uppercase">
            {product.categoryName || "Sem Regra"}
          </div>
          <h2 className="text-2xl font-bold text-stone-900 mb-2 leading-tight">{product.name}</h2>
          <div className="flex items-center gap-3 mb-6">
            <span className="text-sm px-2.5 py-1 bg-stone-100 text-stone-600 rounded-md font-mono">
              SKU: {product.sku}
            </span>
            {Number(product.stock) <= 0 ? (
              <span className="text-sm px-2.5 py-1 bg-red-50 text-red-700 rounded-md font-medium">
                Esgotado
              </span>
            ) : (
              <span className="text-sm px-2.5 py-1 bg-amber-50 text-amber-700 rounded-md font-medium">
                Estoque: {product.stock} un.
              </span>
            )}
          </div>

          <div className="mb-8 bg-stone-50 p-4 rounded-xl border border-stone-100">
            <div className="text-3xl font-bold text-stone-900 mb-1">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.finalPrice)}
            </div>
            <div className="text-sm text-stone-500 mb-4">
              ou em até <span className="font-semibold text-stone-700">3x de {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.finalPrice / 3)}</span> sem juros no cartão
            </div>
            
            <div className="space-y-2 pt-3 border-t border-stone-200/60">
              <div className="flex items-center justify-between text-sm">
                <span className="text-stone-600">Pagamento à vista (1 peça)</span>
                <span className="font-medium text-emerald-700">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.cashDiscount1Piece)} <span className="text-emerald-600 font-bold ml-1 text-xs">(-5%)</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-stone-600">A partir de 2 peças à vista</span>
                <span className="font-medium text-emerald-700">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.cashDiscountMultiplePieces)} <span className="text-emerald-600 font-bold ml-1 text-xs">(-7%)</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex-grow">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider">Detalhes com IA</h3>
              <button 
                onClick={handleGenerateDescription}
                disabled={isGenerating}
                className="flex items-center gap-1.5 text-xs font-medium text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-full transition-colors disabled:opacity-50"
              >
                {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {description ? "Gerar Novamente" : "Gerar Detalhes"}
              </button>
            </div>
            
            <div className="bg-stone-50 rounded-xl p-5 min-h-[120px] text-stone-700 text-sm leading-relaxed border border-stone-100">
              {description || <span className="text-stone-400 italic">Nenhum detalhe disponível. Clique em gerar detalhes para utilizar a Inteligência Artificial.</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
