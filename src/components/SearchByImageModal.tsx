import React, { useRef, useState } from 'react';
import { Camera, X, Loader2, Sparkles } from 'lucide-react';
import { readFileAsDataURL } from '../utils';

interface SearchByImageModalProps {
  onClose: () => void;
  onImageMatched: (sku: string) => void;
  catalog: { sku: string, name: string, categoryName: string, description?: string }[];
}

export function SearchByImageModal({ onClose, onImageMatched, catalog }: SearchByImageModalProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startSearch = async (dataUrl: string) => {
    try {
      const res = await fetch('/api/search-by-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: 'image/jpeg',
          catalog
        })
      });
      const result = await res.json();
      if (result.sku && result.sku !== 'NENHUM') {
        onImageMatched(result.sku);
      } else {
        alert("A IA não encontrou nenhuma peça similar no seu catálogo.");
      }
    } catch(e) {
      console.error(e);
      alert("Erro ao buscar a peça por imagem.");
    } finally {
      onClose();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const dataUrl = await readFileAsDataURL(file);
      setSelectedImage(dataUrl);
      startSearch(dataUrl);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden relative p-6">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-600 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        
        <div className="text-center mb-6">
          <div className="mx-auto w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center mb-3">
            <Sparkles className="w-6 h-6 text-amber-600" />
          </div>
          <h2 className="text-lg font-bold text-stone-900">Busca por Imagem com IA</h2>
          <p className="text-sm text-stone-500 mt-1">Tire uma foto ou envie uma imagem da peça para encontrá-la no catálogo.</p>
        </div>

        {selectedImage ? (
           <div className="rounded-lg overflow-hidden border border-stone-200 mb-4 bg-stone-50 relative aspect-square flex items-center justify-center">
             <img src={selectedImage} alt="" className="max-w-full max-h-full object-contain" />
             <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 text-amber-600 animate-spin mb-3" />
                <span className="text-sm font-medium text-stone-700 animate-pulse">A IA está analisando...</span>
             </div>
           </div>
        ) : (
          <div className="space-y-3">
             <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-stone-900 text-white rounded-xl font-medium hover:bg-stone-800 transition-colors"
             >
                <Camera className="w-5 h-5" />
                Tirar Foto / Enviar
             </button>
             <input 
                ref={fileInputRef}
                type="file" 
                accept="image/*"
                capture="environment"
                className="hidden" 
                onChange={handleFileChange}
             />
          </div>
        )}
      </div>
    </div>
  );
}
