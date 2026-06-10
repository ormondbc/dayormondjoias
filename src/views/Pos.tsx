import React, { useState, useMemo } from 'react';
import { useStore, useComputedProducts } from '../store';
import { Customer, SaleItem } from '../types';
import { Search, Plus, Trash2, ShoppingCart, CheckCircle, ChevronLeft, User as UserIcon, Calendar, Clock, Receipt } from 'lucide-react';
import { formatCurrency } from '../utils';

function SaleHistoryCard({ sale, computedProducts, onDelete }: { sale: any, computedProducts: any[], onDelete: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  
  const date = new Date(sale.date);
  const formattedDate = date.toLocaleDateString('pt-BR');
  const formattedTime = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const handleConfirmDelete = () => {
    if (deletePassword === '1621272413') {
      onDelete();
    } else {
      setDeleteError('Senha incorreta!');
    }
  };

  return (
    <div className="border border-stone-200 rounded-lg overflow-hidden bg-white shadow-sm mb-3">
      {showDeleteConfirm ? (
        <div className="p-4 bg-red-50">
          <h4 className="font-bold text-red-900 mb-2">Apagar Venda?</h4>
          <p className="text-xs text-red-700 mb-3">O estoque será restaurado devolvendo as peças.</p>
          <input 
            type="password" 
            placeholder="Senha do administrador"
            className="w-full p-2 bg-white border border-red-200 rounded outline-none focus:border-red-500 mb-2 text-sm"
            value={deletePassword}
            onChange={e => setDeletePassword(e.target.value)}
          />
          {deleteError && <p className="text-xs text-red-600 font-bold mb-2">{deleteError}</p>}
          <div className="flex gap-2">
             <button 
               onClick={() => {
                 setShowDeleteConfirm(false);
                 setDeletePassword('');
                 setDeleteError('');
               }}
               className="flex-1 bg-white border border-stone-200 text-stone-700 py-1.5 rounded text-sm font-medium hover:bg-stone-50"
             >
               Cancelar
             </button>
             <button 
               onClick={handleConfirmDelete}
               className="flex-1 bg-red-600 text-white py-1.5 rounded text-sm font-medium hover:bg-red-700"
             >
               Confirmar
             </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-stretch">
            <button 
              onClick={() => setExpanded(!expanded)}
              className="flex-1 flex items-center justify-between p-3 hover:bg-stone-50 transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 flex-shrink-0">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-medium text-stone-900 text-sm flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-stone-400"/> {formattedDate} <Clock className="w-3.5 h-3.5 text-stone-400 ml-1"/> {formattedTime}</div>
                  <div className="text-xs text-stone-500 mt-0.5">{sale.items.length} peças</div>
                </div>
              </div>
              <div className="text-right pr-2">
                <div className="font-bold text-stone-900 text-sm">{formatCurrency(sale.finalTotal)}</div>
                <div className="text-xs text-emerald-600 font-medium uppercase tracking-wider mt-0.5" style={{fontSize: '0.625rem'}}>{sale.paymentMethod === 'cartao' ? 'Cartão' : 'À Vista'}</div>
              </div>
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setShowDeleteConfirm(true);
              }}
              className="px-4 border-l border-stone-200 flex flex-shrink-0 items-center justify-center text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer bg-white"
              title="Apagar Venda"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
          {expanded && (
            <div className="p-3 border-t border-stone-100 bg-stone-50 space-y-2.5">
              {sale.items.map((item: any, idx: number) => {
                const product = computedProducts.find(p => p.id === item.productId);
                const productName = product ? product.name : 'Produto Excluído';
                return (
                  <div key={idx} className="flex justify-between items-start text-sm">
                    <span className="text-stone-600 pr-3 text-xs leading-tight flex-1">{item.quantity}x <span className="font-medium text-stone-800">{productName}</span></span>
                    <span className="text-stone-900 whitespace-nowrap ml-2 font-medium text-xs">{formatCurrency(item.unitPrice * item.quantity)}</span>
                  </div>
                );
              })}
              {sale.totalDiscount > 0 && (
                 <div className="flex justify-between text-emerald-700 items-center pt-2 mt-2 border-t border-stone-200">
                    <span className="text-xs font-bold">Desconto Aplicado</span>
                    <span className="text-xs font-bold">- {formatCurrency(sale.totalDiscount)}</span>
                 </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function PosView() {
  const { customers, sales, addCustomer, addSale, updateProduct, deleteSale } = useStore();
  const computedProducts = useComputedProducts();

  const executeDeleteSale = async (sale: any) => {
    for (const item of sale.items) {
      const product = computedProducts.find(p => p.id === item.productId);
      if (product && product.stock !== undefined) {
        await updateProduct(product.id, {
          stock: product.stock + item.quantity
        });
      }
    }
    await deleteSale(sale.id);
  };

  const [step, setStep] = useState<'customer' | 'cart'>('customer');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  
  // Customer Form State
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custWorkplace, setCustWorkplace] = useState('');
  const [custEmail, setCustEmail] = useState('');
  
  const [customerSearch, setCustomerSearch] = useState('');

  // Cart State
  const [cartItems, setCartItems] = useState<{ product: any; quantity: number }[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'a_vista' | 'cartao'>('cartao');
  
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(customerSearch.toLowerCase()) || 
    c.phone.includes(customerSearch)
  );

  const filteredProducts = computedProducts.filter(p => 
    p.name.toLowerCase().includes(productSearch.toLowerCase()) || 
    p.sku.toLowerCase().includes(productSearch.toLowerCase())
  );

  const totalItems = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  const cartCalculations = useMemo(() => {
    let baseTotal = 0;
    
    cartItems.forEach(item => {
      baseTotal += item.product.finalPrice * item.quantity;
    });

    let discount = 0;
    let finalTotal = baseTotal;

    if (paymentMethod === 'a_vista') {
      if (totalItems === 1) {
        discount = baseTotal * 0.05;
      } else if (totalItems > 1) {
        discount = baseTotal * 0.07;
      }
      finalTotal = baseTotal - discount;
    }

    return { baseTotal, discount, finalTotal };
  }, [cartItems, paymentMethod, totalItems]);

  const handleSelectCustomer = (id: string) => {
    setSelectedCustomerId(id);
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName || !custPhone) return;

    const newCust: Customer = {
      id: Date.now().toString(),
      name: custName,
      phone: custPhone,
      address: custAddress,
      workplace: custWorkplace,
      email: custEmail
    };

    await addCustomer(newCust);
    setSelectedCustomerId(newCust.id);
    setStep('cart');
  };

  const currentCustomer = customers.find(c => c.id === selectedCustomerId);
  
  const customerHistory = useMemo(() => {
    if (!selectedCustomerId) return [];
    return sales.filter(s => s.customerId === selectedCustomerId).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [sales, selectedCustomerId]);

  const addToCart = (product: any) => {
    const stock = Number(product.stock) || 0;
    if (stock <= 0) {
      alert('Produto Esgotado!');
      return;
    }

    setCartItems(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= stock) {
          alert('Quantidade máxima em estoque atingida.');
          return prev;
        }
        return prev.map(i => i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCartItems(prev => prev.filter(i => i.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCartItems(prev => prev.map(i => {
      if (i.product.id === productId) {
        const stock = Number(i.product.stock) || 0;
        if (quantity > stock) {
          alert('Quantidade máxima em estoque atingida.');
          return { ...i, quantity: stock };
        }
        return { ...i, quantity };
      }
      return i;
    }));
  };

  const [isFinishingSale, setIsFinishingSale] = useState(false);

  const handleFinishSale = async () => {
    if (!selectedCustomerId || cartItems.length === 0 || isFinishingSale) return;
    setIsFinishingSale(true);

    try {
      const sale = {
        id: Date.now().toString(),
        customerId: selectedCustomerId,
        date: new Date().toISOString(),
        items: cartItems.map(i => ({
          productId: i.product.id,
          quantity: i.quantity,
          unitPrice: i.product.finalPrice
        })),
        totalBasePrice: cartCalculations.baseTotal,
        totalDiscount: cartCalculations.discount,
        finalTotal: cartCalculations.finalTotal,
        paymentMethod,
        status: 'completed' as const
      };

      await addSale(sale);
      
      // Update stock for each product
      for (const item of cartItems) {
        let currentStock = Number(item.product.stock);
        if (isNaN(currentStock)) currentStock = 1;

        const newStock = Math.max(0, currentStock - item.quantity);
        console.log(`Atualizando estoque do produto ${item.product.id}: de ${currentStock} para ${newStock}`);
        
        await updateProduct(item.product.id, {
          stock: newStock
        });
      }
      
      // reset flow
      setStep('customer');
      setSelectedCustomerId(null);
      setCartItems([]);
      setIsNewCustomer(false);
      setPaymentMethod('cartao');
      alert("Venda finalizada com sucesso!");
    } catch (err) {
      console.error("Erro ao finalizar venda:", err);
      alert("Houve um erro ao finalizar a venda. Tente novamente.");
    } finally {
      setIsFinishingSale(false);
    }
  };

  if (step === 'customer') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-stone-900">Realizar Venda</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Customer Search */}
          <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm h-fit">
            <h2 className="text-lg font-bold text-stone-900 mb-4">Buscar Cliente</h2>
            <div className="relative mb-4">
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input 
                type="text" 
                placeholder="Nome ou telefone..." 
                value={customerSearch}
                onChange={e => setCustomerSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-amber-500"
              />
            </div>
            
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredCustomers.length === 0 ? (
                <div className="text-sm text-stone-500 text-center py-4">Nenhum cliente encontrado.</div>
              ) : (
                filteredCustomers.map(c => (
                  <button 
                    key={c.id}
                    onClick={() => handleSelectCustomer(c.id)}
                    className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-stone-50 border border-stone-100 transition-colors text-left"
                  >
                    <div>
                      <div className="font-medium text-stone-900">{c.name}</div>
                      <div className="text-sm text-stone-500">{c.phone}</div>
                    </div>
                    <ChevronLeft className="w-5 h-5 text-stone-400 rotate-180" />
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Customer Details & History OR New Customer Form */}
          {selectedCustomerId && currentCustomer ? (
            <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm flex flex-col min-h-0 h-fit max-h-[80vh]">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">{currentCustomer.name}</h2>
                  <div className="text-sm text-stone-500">{currentCustomer.phone}</div>
                </div>
                <button
                  onClick={() => {
                    setSelectedCustomerId(null);
                    setIsNewCustomer(false);
                  }}
                  className="text-stone-400 hover:text-stone-600 p-2 hover:bg-stone-100 rounded-full transition-colors"
                >
                  <ChevronLeft className="w-5 h-5 -rotate-180" />
                </button>
              </div>

              <button 
                onClick={() => setStep('cart')}
                className="w-full mb-6 bg-emerald-600 text-white font-medium py-3 rounded-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 flex-shrink-0"
              >
                <ShoppingCart className="w-5 h-5" /> Iniciar Nova Venda
              </button>

              <h3 className="font-bold text-stone-900 mb-3 flex-shrink-0 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-stone-400" />
                Histórico de Compras
              </h3>
              <div className="flex-1 overflow-y-auto pr-2 -mr-2">
                {customerHistory.length === 0 ? (
                  <p className="text-sm text-stone-500 text-center py-6 bg-stone-50 rounded-lg border border-dashed border-stone-200">Nenhuma compra anterior.</p>
                ) : (
                  customerHistory.map(sale => (
                    <SaleHistoryCard key={sale.id} sale={sale} computedProducts={computedProducts} onDelete={() => executeDeleteSale(sale)} />
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
              <h2 className="text-lg font-bold text-stone-900 mb-4 flex items-center gap-2">
                <UserIcon className="w-5 h-5 text-stone-400" />
                Novo Cliente
              </h2>
              <form onSubmit={handleCreateCustomer} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Nome *</label>
                  <input required type="text" value={custName} onChange={e => setCustName(e.target.value)} className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg outline-none focus:border-amber-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Telefone / WhatsApp *</label>
                  <input required type="tel" value={custPhone} onChange={e => setCustPhone(e.target.value)} className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg outline-none focus:border-amber-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">E-mail (Opcional)</label>
                  <input type="email" value={custEmail} onChange={e => setCustEmail(e.target.value)} className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg outline-none focus:border-amber-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Endereço (Opcional)</label>
                  <input type="text" value={custAddress} onChange={e => setCustAddress(e.target.value)} className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg outline-none focus:border-amber-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Local de Trabalho (Opcional)</label>
                  <input type="text" value={custWorkplace} onChange={e => setCustWorkplace(e.target.value)} className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg outline-none focus:border-amber-500" />
                </div>
                <button type="submit" className="w-full bg-amber-600 text-white font-medium py-3 rounded-lg hover:bg-amber-700 transition-colors">
                  Cadastrar e Continuar
                </button>
              </form>
            </div>
          )}

        </div>
      </div>
    );
  }

  // Cart Step
  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-80px)]">
      {/* Product Selection */}
      <div className="flex-1 bg-white rounded-xl border border-stone-200 shadow-sm flex flex-col min-h-0">
        <div className="p-4 border-b border-stone-100 flex items-center justify-between shadow-sm z-10">
          <div className="flex items-center gap-3">
            <button onClick={() => setStep('customer')} className="p-2 hover:bg-stone-100 rounded-full text-stone-500 transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="font-bold text-stone-900">Catálogo de Produtos</h2>
              <div className="text-xs text-stone-500">Cliente: {currentCustomer?.name}</div>
            </div>
          </div>
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input 
              type="text" 
              placeholder="Buscar produto..." 
              value={productSearch}
              onChange={e => setProductSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-stone-50 border border-stone-200 rounded-md focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 bg-stone-50/30">
          <div className="p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 auto-rows-max">
            {filteredProducts.map(product => {
              const isOutOfStock = Number(product.stock) <= 0;
              return (
              <div key={product.id} className={`bg-white border rounded-xl overflow-hidden transition-all flex flex-col group ${isOutOfStock ? 'border-stone-200 opacity-60 cursor-not-allowed' : 'border-stone-200 hover:border-amber-400 hover:shadow-md cursor-pointer'}`} onClick={() => !isOutOfStock && addToCart(product)}>
                 <div className="aspect-square bg-stone-100 flex items-center justify-center relative border-b border-stone-100">
                   {product.imageUrl ? (
                     <img src={product.imageUrl} alt="" className="w-full h-full object-cover" />
                   ) : (
                     <span className="text-stone-400 text-sm font-medium">Sem Imagem</span>
                   )}
                   {isOutOfStock ? (
                     <div className="absolute inset-0 bg-stone-900/10 flex items-center justify-center">
                       <span className="bg-red-600 text-white px-3 py-1 text-xs font-bold uppercase rounded-md shadow-sm transform -rotate-12">Esgotado</span>
                     </div>
                   ) : (
                     <div className="absolute inset-0 bg-stone-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                       <div className="bg-white text-stone-900 px-4 py-2 rounded-full font-medium text-sm flex items-center gap-2 shadow-sm">
                         <Plus className="w-4 h-4" /> Adicionar
                       </div>
                     </div>
                   )}
                 </div>
                 <div className="p-3 flex flex-col flex-1">
                   <div className="text-xs text-stone-400 font-mono mb-1">{product.sku}</div>
                   <div className="font-medium text-stone-800 text-sm mb-2 leading-tight line-clamp-2">{product.name}</div>
                   <div className="mt-auto pt-2 text-amber-600 font-bold border-t border-stone-50">
                     {formatCurrency(product.finalPrice)}
                   </div>
                 </div>
              </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cart Checkout */}
      <div className="w-full lg:w-96 bg-white rounded-xl border border-stone-200 shadow-sm flex flex-col min-h-0 flex-shrink-0">
         <div className="p-4 border-b border-stone-100 bg-stone-50 rounded-t-xl flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-stone-700" />
            <h2 className="font-bold text-stone-900">Pedido Atual</h2>
            <span className="bg-stone-200 text-stone-600 px-2 py-0.5 rounded-full text-xs font-bold ml-auto">{totalItems} itens</span>
         </div>
         
         <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {cartItems.length === 0 ? (
              <div className="text-center text-stone-400 py-12 flex flex-col items-center">
                <ShoppingCart className="w-12 h-12 mb-3 text-stone-200" />
                <p>Nenhum item no pedido.</p>
                <p className="text-sm mt-1">Selecione produtos no catálogo ao lado.</p>
              </div>
            ) : (
              cartItems.map(item => (
                <div key={item.product.id} className="flex gap-3 bg-stone-50 p-3 rounded-lg border border-stone-100">
                   {item.product.imageUrl ? (
                     <img src={item.product.imageUrl} alt="" className="w-12 h-12 rounded object-cover border border-stone-200" />
                   ) : (
                     <div className="w-12 h-12 rounded bg-stone-200 border border-stone-200 flex-shrink-0" />
                   )}
                   <div className="flex-1 min-w-0">
                     <div className="font-medium text-stone-900 text-sm truncate">{item.product.name}</div>
                     <div className="text-amber-700 font-medium text-sm">{formatCurrency(item.product.finalPrice)}</div>
                     
                     <div className="flex items-center gap-2 mt-2">
                       <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="w-6 h-6 rounded bg-stone-200 text-stone-600 flex items-center justify-center hover:bg-stone-300">-</button>
                       <span className="text-sm font-medium w-4 text-center">{item.quantity}</span>
                       <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="w-6 h-6 rounded bg-stone-200 text-stone-600 flex items-center justify-center hover:bg-stone-300">+</button>
                       
                       <button onClick={() => removeFromCart(item.product.id)} className="ml-auto text-stone-400 hover:text-red-500">
                         <Trash2 className="w-4 h-4" />
                       </button>
                     </div>
                   </div>
                </div>
              ))
            )}
         </div>

         <div className="p-4 border-t border-stone-100 bg-stone-50 rounded-b-xl">
           <div className="mb-4">
             <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">Forma de Pagamento</label>
             <select 
               value={paymentMethod}
               onChange={(e: any) => setPaymentMethod(e.target.value)}
               className="w-full bg-white border border-stone-200 rounded-lg p-2.5 text-sm outline-none focus:border-amber-500"
             >
               <option value="cartao">Cartão (Até 3x sem juros)</option>
               <option value="a_vista">À vista (Dinheiro/PIX) {totalItems === 1 ? '(5% desc)' : totalItems > 1 ? '(7% desc)' : ''}</option>
             </select>
           </div>

           <div className="space-y-2 mb-4 text-sm">
             <div className="flex justify-between text-stone-500">
               <span>Subtotal</span>
               <span>{formatCurrency(cartCalculations.baseTotal)}</span>
             </div>
             {cartCalculations.discount > 0 && (
               <div className="flex justify-between text-emerald-600 font-medium pt-1">
                 <span>Desconto À Vista</span>
                 <span>- {formatCurrency(cartCalculations.discount)}</span>
               </div>
             )}
             <div className="flex justify-between text-stone-900 font-bold text-xl pt-2 border-t border-stone-200">
               <span>Total</span>
               <span>{formatCurrency(cartCalculations.finalTotal)}</span>
             </div>
           </div>

           <button 
             onClick={handleFinishSale}
             disabled={cartItems.length === 0 || isFinishingSale}
             className="w-full bg-emerald-600 text-white font-medium py-3 rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
           >
             <CheckCircle className="w-5 h-5" /> {isFinishingSale ? 'Finalizando...' : 'Finalizar Pedido'}
           </button>
         </div>
      </div>
    </div>
  );
}
