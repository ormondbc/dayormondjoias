import React, { useState } from 'react';
import { useStore, useComputedProducts } from '../store';
import { formatCurrency, readFileAsDataURL } from '../utils';
import { Plus, UploadCloud, Search, Image as ImageIcon, FileText, CheckCircle2, RefreshCw, Sparkles } from 'lucide-react';
import { Product } from '../types';
import { ProductDetailsModal } from '../components/ProductDetailsModal';
import { SearchByImageModal } from '../components/SearchByImageModal';

export function CatalogView() {
  const { products, pricingRules, addProduct, updateProduct, deleteProduct, syncProductsExternal, integrations } = useStore();
  const computedProducts = useComputedProducts();
  const totalFixedCosts = (integrations.fixedCosts || []).reduce((acc, c) => acc + c.amount, 0);
  
  const [isAdding, setIsAdding] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  
  const [isFetchingImage, setIsFetchingImage] = useState(false);
  const [isBulkSyncingImages, setIsBulkSyncingImages] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [isAiSearchOpen, setIsAiSearchOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<Product>>({
    sku: '', name: '', categoryId: pricingRules[0]?.id || '', rawCost: 0, operationCost: 0, stock: 1
  });

  const fetchGazinImage = async (skuToSearch: string) => {
    if (!skuToSearch) return;
    setIsFetchingImage(true);
    try {
      const res = await fetch(`/api/gazin-image/${encodeURIComponent(skuToSearch)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.imageUrl) {
          setFormData(prev => ({ ...prev, imageUrl: data.imageUrl }));
        }
      }
    } catch (error) {
      console.error("Failed to fetch Gazin image", error);
    } finally {
      setIsFetchingImage(false);
    }
  };

  const syncMissingGazinImages = async () => {
    setIsBulkSyncingImages(true);
    const missingImageProducts = computedProducts.filter(p => !p.imageUrl && p.sku);
    let count = 0;
    
    for (const prod of missingImageProducts) {
      try {
        const res = await fetch(`/api/gazin-image/${encodeURIComponent(prod.sku)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.imageUrl) {
            updateProduct(prod.id, { imageUrl: data.imageUrl });
            count++;
          }
        }
      } catch (error) {
        console.error(`Failed to fetch Gazin image for ${prod.sku}`, error);
      }
    }
    
    setIsBulkSyncingImages(false);
    alert(count > 0 ? `${count} fotos importadas com sucesso da Gazin!` : 'Nenhuma foto nova encontrada.');
  };

  const handleOpenAdd = () => {
    setFormData({ sku: '', name: '', categoryId: pricingRules[0]?.id || '', rawCost: 0, operationCost: 0, stock: 1 });
    setIsAdding(true);
  };

  const handleSave = () => {
    if (!formData.name || !formData.sku) return;
    
    if (formData.id) {
      updateProduct(formData.id, formData);
    } else {
      addProduct({
        ...formData,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        syncedWithEcommerce: false,
      } as Product);
    }
    setIsAdding(false);
    setFormData({ sku: '', name: '', categoryId: pricingRules[0]?.id || '', rawCost: 0, operationCost: 0, stock: 1 });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const b64 = await readFileAsDataURL(e.target.files[0]);
      setFormData(prev => ({ ...prev, imageUrl: b64 }));
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      const b64 = await readFileAsDataURL(file);
      setFormData(prev => ({ ...prev, pdfInvoiceUrl: b64, pdfInvoiceName: file.name }));
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    await syncProductsExternal();
    setIsSyncing(false);
  };

  const handleAiNfeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const file = e.target.files[0];
    
    try {
      setIsSyncing(true); // Re-use the syncing spinner for simplicity
      const b64 = await readFileAsDataURL(file);
      
      const response = await fetch("/api/extract-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          pdfBase64: b64, 
          pdfMimeType: file.type 
        }),
      });

      if (!response.ok) {
        let errMsg = await response.text();
        try {
          const parsed = JSON.parse(errMsg);
          if (parsed.error) {
            errMsg = typeof parsed.error === 'string' ? parsed.error : JSON.stringify(parsed.error);
            try {
              const innerParsed = JSON.parse(errMsg);
              if (innerParsed.error && innerParsed.error.message) {
                errMsg = innerParsed.error.message;
              }
            } catch (e) {}
          }
        } catch (e) {}
        throw new Error(errMsg);
      }

      const data = await response.json();
      
      if (data.products && Array.isArray(data.products)) {
        const defaultCategory = pricingRules[0]?.id || '';
        
        data.products.forEach((p: any) => {
          addProduct({
            id: crypto.randomUUID(),
            sku: p.sku === 'GERAR' || !p.sku ? `SKU-${Math.floor(Math.random() * 10000)}` : p.sku,
            name: p.name,
            categoryId: defaultCategory,
            rawCost: Number(p.rawCost) || 0,
            operationCost: 0,
            stock: 1,
            pdfInvoiceUrl: b64,
            pdfInvoiceName: file.name,
            createdAt: new Date().toISOString(),
            syncedWithEcommerce: false,
          } as Product);
        });
        alert(`${data.products.length} peças cadastradas com sucesso a partir da NFe!`);
      }
    } catch (err: any) {
      console.error(err);
      alert(`Erro ao processar a NFe: ${err.message}`);
    } finally {
      setIsSyncing(false);
      // Reset input
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  const filtered = computedProducts.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-serif text-stone-900">Estoque & Gestão</h2>
          <p className="text-stone-500 mt-1">Gerencie suas peças, insira custos para calcular markup, veja margens e anexos.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={syncMissingGazinImages}
            disabled={isBulkSyncingImages}
            className="flex items-center gap-2 bg-white border border-stone-200 text-stone-700 px-4 py-2 rounded-lg hover:bg-stone-50 disabled:opacity-50 transition-all font-medium text-sm shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${isBulkSyncingImages ? 'animate-spin' : ''}`} />
            Buscar Fotos
          </button>
          <button 
            onClick={handleSync}
            disabled={isSyncing}
            className="flex items-center gap-2 bg-white border border-stone-200 text-stone-700 px-4 py-2 rounded-lg hover:bg-stone-50 disabled:opacity-50 transition-all font-medium text-sm shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            Sincronizar E-commerce
          </button>
          <button 
            onClick={() => document.getElementById('ai-nfe-upload')?.click()}
            disabled={isSyncing}
            className="flex items-center gap-2 bg-amber-50 text-amber-900 border border-amber-200 px-4 py-2 rounded-lg hover:bg-amber-100 transition-all font-medium text-sm shadow-sm"
          >
            <UploadCloud className="w-4 h-4" />
            Extrair de NFe (AI)
            <input 
              id="ai-nfe-upload" 
              type="file" 
              accept="application/pdf,image/*" 
              className="hidden" 
              onChange={handleAiNfeUpload} 
            />
          </button>
          <button 
            onClick={handleOpenAdd}
            className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2 rounded-lg hover:bg-stone-800 transition-all font-medium text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Nova Peça
          </button>
        </div>
      </div>

      {isAdding && (
        <div className="bg-white border border-stone-200 rounded-xl shadow-sm p-6 mb-8 animate-in fade-in slide-in-from-top-4 duration-300">
          <h3 className="text-lg font-serif mb-4 pb-2 border-b border-stone-100">Cadastro de Peça</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-500 mb-1 uppercase tracking-wider">SKU</label>
                  <input type="text" className="w-full bg-stone-50 border border-stone-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500" placeholder="Ex: AN123" 
                         value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})} onBlur={() => !formData.imageUrl && fetchGazinImage(formData.sku || '')} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-500 mb-1 uppercase tracking-wider">Nome da Peça</label>
                  <input type="text" className="w-full bg-stone-50 border border-stone-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500" placeholder="Anel Solitário..." 
                         value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-500 mb-1 uppercase tracking-wider">Categoria / Regra</label>
                  <select className="w-full bg-stone-50 border border-stone-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
                          value={formData.categoryId} onChange={e => setFormData({...formData, categoryId: e.target.value})}>
                    <option value="">Sem Regra</option>
                    {pricingRules.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-500 mb-1 uppercase tracking-wider">Estoque (Qtd)</label>
                  <input type="number" min="0" className="w-full bg-stone-50 border border-stone-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500" 
                         value={formData.stock} onChange={e => setFormData({...formData, stock: Number(e.target.value)})} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-500 mb-1 uppercase tracking-wider">Custo da Peça (R$)</label>
                  <input type="number" step="0.01" className="w-full bg-stone-50 border border-stone-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500" 
                         value={formData.rawCost} onChange={e => setFormData({...formData, rawCost: Number(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-500 mb-1 uppercase tracking-wider" title="Para além dos custos fixos globais (embalagem)">Custo Extra da Peça (R$)</label>
                  <input type="number" step="0.01" className="w-full bg-stone-50 border border-stone-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500" 
                         value={formData.operationCost} onChange={e => setFormData({...formData, operationCost: Number(e.target.value)})} />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-xs font-medium text-stone-500 mb-1 uppercase tracking-wider">
                  Foto para Catálogo
                  {isFetchingImage && <RefreshCw className="w-3 h-3 animate-spin text-amber-500" />}
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-stone-200 border-dashed rounded-md bg-stone-50 relative overflow-hidden">
                  {isFetchingImage ? (
                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-stone-50/80">
                      <RefreshCw className="w-6 h-6 animate-spin text-amber-500 mb-2" />
                      <span className="text-xs text-stone-500 font-medium tracking-wide">Buscando foto Gazin...</span>
                    </div>
                  ) : null}
                  <div className="space-y-1 text-center">
                    {formData.imageUrl ? (
                      <img src={formData.imageUrl} alt="Preview" className="mx-auto h-24 object-contain rounded" />
                    ) : (
                      <ImageIcon className="mx-auto h-8 w-8 text-stone-400" />
                    )}
                    <div className="text-sm text-stone-600 mt-2">
                       Faça upload da imagem principal ou busque pelo SKU
                    </div>
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                  </div>
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-stone-500 mb-1 uppercase tracking-wider">NFe ou Ficha Técnica (PDF)</label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                    <div className="bg-stone-50 border border-stone-200 rounded-md px-4 py-2 flex items-center justify-between text-sm">
                      <span className="text-stone-500 truncate">{formData.pdfInvoiceName || 'Selecionar Arquivo PDF...'}</span>
                      <UploadCloud className="w-4 h-4 text-stone-400" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-stone-100">
            <button onClick={() => setIsAdding(false)} className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-stone-900">
              Cancelar
            </button>
            <button onClick={handleSave} className="px-6 py-2 bg-amber-700 text-white text-sm font-medium rounded-lg hover:bg-amber-800 transition-colors shadow-sm">
              Salvar Peça
            </button>
          </div>
        </div>
      )}

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex gap-3 w-full max-w-xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input 
                type="text" 
                placeholder="Buscar p/ nome ou SKU..." 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-stone-50 border border-stone-200 rounded-md focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
            <button 
              onClick={() => setIsAiSearchOpen(true)}
              className="flex items-center gap-2 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200/50 px-4 py-2 rounded-md font-medium text-sm transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Buscar por Imagem IA</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-stone-500 uppercase bg-stone-50/80 border-b border-stone-200">
              <tr>
                <th className="px-6 py-4 font-medium tracking-wider">Peça / SKU</th>
                <th className="px-6 py-4 font-medium tracking-wider">Preço Final</th>
                <th className="px-6 py-4 font-medium tracking-wider">Margem (%)</th>
                <th className="px-6 py-4 font-medium tracking-wider">Estoque</th>
                <th className="px-6 py-4 font-medium tracking-wider text-center">Docs & E-Com</th>
                <th className="px-6 py-4 font-medium tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 bg-white">
              {filtered.map(product => (
                <tr key={product.id} className="hover:bg-stone-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div 
                        className="cursor-pointer flex items-center gap-3"
                        onClick={() => setSelectedProduct(product)}
                      >
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt="" className="w-10 h-10 rounded object-cover border border-stone-200 bg-stone-50 hover:opacity-80 transition-opacity" />
                        ) : (
                          <div className="w-10 h-10 rounded bg-stone-100 flex items-center justify-center border border-stone-200 hover:bg-stone-200 transition-colors">
                            <ImageIcon className="w-4 h-4 text-stone-300" />
                          </div>
                        )}
                        <div className="font-medium text-stone-900 hover:text-amber-600 transition-colors">{product.name}</div>
                      </div>
                      
                      <div className="flex flex-col justify-center">
                        <div className="text-xs text-stone-500 flex items-center h-5">
                          <span className="mr-1">{product.sku} •</span>
                          <select 
                            className="bg-transparent border-b border-transparent hover:border-stone-300 focus:outline-none focus:border-amber-500 text-stone-500 cursor-pointer max-w-[120px] truncate"
                            value={product.categoryId || ''}
                            onChange={e => updateProduct(product.id, { categoryId: e.target.value })}
                          >
                            <option value="">Sem Regra</option>
                            {pricingRules.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-stone-900">{formatCurrency(product.finalPrice)}</div>
                    <div className="text-xs text-stone-500" title={`Custo da Peça: ${formatCurrency(product.rawCost)} + Extras Específicos: ${formatCurrency(product.operationCost || 0)} + Fixos Globais: ${formatCurrency(totalFixedCosts)} + Taxa Cartão (7%): ${formatCurrency(product.cardFee)}`}>
                      Custo Total Base: {formatCurrency(product.rawCost + (product.operationCost || 0) + totalFixedCosts)}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 mb-1.5" title="Defina um markup personalizado para substituir a regra da categoria">
                      <span className="text-[10px] uppercase font-bold text-stone-400">Mar.:</span>
                      <input 
                        type="number"
                        className="w-14 bg-white border border-stone-200 rounded px-1 py-0.5 text-xs text-stone-700 focus:outline-none focus:border-amber-400 placeholder:text-stone-400 font-medium"
                        placeholder={product.appliedMarkup.toString()}
                        value={product.customMarkupPercentage ?? ''}
                        onChange={e => {
                          const val = e.target.value;
                          updateProduct(product.id, { customMarkupPercentage: val === '' ? null : Number(val) });
                        }}
                      />
                      <span className="text-[10px] text-stone-400">%</span>
                    </div>
                    <div className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100" title="Margem de Contribuição">
                      {product.marginPercentage.toFixed(1)}% liq.
                    </div>
                    <div className="text-xs text-stone-500 mt-1 font-mono">{formatCurrency(product.contributionMargin)}</div>
                  </td>
                  <td className="px-6 py-4">
                    {Number(product.stock) <= 0 ? (
                      <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        Esgotado
                      </span>
                    ) : (
                      <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-medium ${product.stock > 3 ? 'bg-stone-100 text-stone-800' : 'bg-red-50 text-red-700'}`}>
                        {product.stock} un.
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-3">
                      {product.pdfInvoiceUrl ? (
                         <a href={product.pdfInvoiceUrl} download={product.pdfInvoiceName} title="Baixar NFe" className="text-stone-400 hover:text-amber-700 transition-colors">
                           <FileText className="w-4 h-4" />
                         </a>
                      ) : (
                         <span className="text-stone-300"><FileText className="w-4 h-4" /></span>
                      )}
                      {product.syncedWithEcommerce ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" title="Sincronizado" />
                      ) : (
                        <RefreshCw className="w-4 h-4 text-stone-300" title="Não Sincronizado" />
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => { setFormData(product); setIsAdding(true); }}
                      className="text-stone-400 hover:text-stone-900 font-medium text-sm mr-3"
                    >
                      Editar
                    </button>
                    <button 
                      onClick={() => deleteProduct(product.id)}
                      className="text-stone-400 hover:text-red-600 font-medium text-sm"
                    >
                      Excluir
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-stone-500">
                    Nenhuma peça encontrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
