import React, { useState } from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import { useApp } from '@/app/AppContext';

export const UpdateBanner: React.FC = () => {
  const { updateCheck, prepareAndConfirmUpdate, postponeAvailableUpdate } = useApp();
  const [installing, setInstalling] = useState(false);
  const [error, setError] = useState('');

  if (updateCheck?.status !== 'update-available' || !updateCheck.manifest) {
    return null;
  }

  const { manifest } = updateCheck;

  const handleInstall = async () => {
    setError('');
    setInstalling(true);
    try {
      await prepareAndConfirmUpdate();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al preparar actualización.');
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      data-testid="update-banner"
      className="pixel-card p-3 mb-4 bg-[#BFD8F5] text-[#2D2424]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Download className="w-5 h-5 shrink-0" />
          <div>
            <p className="text-sm font-bold">
              Nueva versión disponible: v{manifest.version}
            </p>
            <p className="text-xs flex items-center gap-1 text-[#2D2424]/80">
              <ShieldCheck className="w-3.5 h-3.5" /> Firma Ed25519 verificada · Tus datos locales se conservarán
            </p>
          </div>
        </div>
      </div>

      {manifest.features.length > 0 && (
        <ul className="mt-2 text-xs list-disc list-inside space-y-0.5">
          {manifest.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}

      {error && (
        <p className="mt-2 text-xs text-red-800 bg-red-100 border border-red-400 rounded p-1.5">
          {error}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={installing}
          onClick={handleInstall}
          className="pixel-btn px-3 py-1.5 bg-[#B9E4CF] text-xs"
        >
          {installing ? 'Verificando e instalando...' : 'Confirmar y actualizar'}
        </button>
        <button
          type="button"
          disabled={installing}
          onClick={() => postponeAvailableUpdate()}
          className="pixel-btn px-3 py-1.5 bg-white text-xs"
        >
          Posponer
        </button>
      </div>
    </div>
  );
};
