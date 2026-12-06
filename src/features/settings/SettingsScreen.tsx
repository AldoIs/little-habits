import React, { useEffect, useState } from 'react';
import { Bell, Database, Download, RefreshCw, Shield, Upload } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import {
  applyBackupRestore,
  exportDatabaseToJson,
  validateAndPreviewBackup,
  type BackupImportPreview,
} from '@/application/backup/backupService';
import { db } from '@/infrastructure/database/db';
import {
  getStoragePersistenceInfo,
  requestPersistentStorage,
  type StoragePersistenceInfo,
} from '@/infrastructure/database/storagePersistence';
import { PWA_REMINDER_LIMITATIONS } from '@/infrastructure/notifications/reminderManager';

export const SettingsScreen: React.FC = () => {
  const {
    settings,
    repo,
    refreshAll,
    notifications,
    updateCheck,
    checkUpdatesNow,
    prepareAndConfirmUpdate,
    seedDemoData,
  } = useApp();

  const [storageInfo, setStorageInfo] = useState<StoragePersistenceInfo | null>(null);
  const [notifPerm, setNotifPerm] = useState<string>(notifications.getPermission());
  const [updateMsg, setUpdateMsg] = useState<string>('');
  const [importPreview, setImportPreview] = useState<BackupImportPreview | null>(null);
  const [backupMsg, setBackupMsg] = useState<string>('');

  useEffect(() => {
    getStoragePersistenceInfo().then(setStorageInfo);
  }, []);

  const toggleAnimations = async () => {
    await repo.saveSettings({
      ...settings,
      animationsEnabled: !settings.animationsEnabled,
      updatedAt: new Date().toISOString(),
    });
    await refreshAll();
  };

  const handleRequestPersistence = async () => {
    await requestPersistentStorage();
    const info = await getStoragePersistenceInfo();
    setStorageInfo(info);
    await repo.saveSettings({
      ...settings,
      persistentStorageRequested: true,
      updatedAt: new Date().toISOString(),
    });
    await refreshAll();
  };

  const handleRequestNotifications = async () => {
    const res = await notifications.requestPermission();
    setNotifPerm(res);
  };

  const handleCheckUpdates = async () => {
    setUpdateMsg('Comprobando...');
    const res = await checkUpdatesNow(true);
    if (res.status === 'up-to-date') {
      setUpdateMsg('Ya tienes la versión más reciente.');
    } else if (res.status === 'update-available') {
      setUpdateMsg(`Nueva versión v${res.manifest?.version} disponible.`);
    } else {
      setUpdateMsg(res.reason || `Estado: ${res.status}`);
    }
  };

  const handleExportJson = async () => {
    const payload = await exportDatabaseToJson(db);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `little-habits-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('Respaldo JSON descargado.');
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setBackupMsg('');
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setImportPreview(validateAndPreviewBackup(text));
  };

  const handleConfirmImport = async () => {
    if (!importPreview?.valid || !importPreview.payload) return;
    await applyBackupRestore(db, importPreview.payload, 'replace');
    await refreshAll();
    setImportPreview(null);
    setBackupMsg('Respaldo restaurado correctamente.');
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Ajustes y Sistema</h1>

      {/* Animations */}
      <div className="pixel-card p-3 bg-[#FFFDF8] flex items-center justify-between">
        <div>
          <p className="text-sm font-bold">Animaciones de mascota</p>
          <p className="text-xs text-[#5C4D4D]">
            Puedes desactivarlas si prefieres reducir movimiento.
          </p>
        </div>
        <button
          type="button"
          onClick={toggleAnimations}
          className={`pixel-btn px-3 py-1.5 text-xs ${
            settings.animationsEnabled ? 'bg-[#B9E4CF]' : 'bg-white'
          }`}
        >
          {settings.animationsEnabled ? 'Activadas' : 'Desactivadas'}
        </button>
      </div>

      {/* Local Storage & Privacy */}
      <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2">
        <h2 className="text-sm font-extrabold flex items-center gap-1.5">
          <Database className="w-4 h-4" /> Almacenamiento local y privacidad
        </h2>
        <p className="text-xs text-[#5C4D4D]">
          Tus datos se guardan exclusivamente en este dispositivo (IndexedDB). No hay cuentas ni nube.
          Borrar datos del navegador o desinstalar la app puede eliminar tu historial.
        </p>
        <div className="text-xs font-semibold">
          Estado persistente:{' '}
          {storageInfo?.persisted ? 'Concedido por el navegador' : 'Estándar (puede solicitarse)'}
        </div>
        {storageInfo?.supported && !storageInfo.persisted && (
          <button
            type="button"
            onClick={handleRequestPersistence}
            className="pixel-btn px-3 py-1.5 bg-[#BFD8F5] text-xs"
          >
            Solicitar almacenamiento persistente
          </button>
        )}
      </div>

      {/* Reminders */}
      <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2">
        <h2 className="text-sm font-extrabold flex items-center gap-1.5">
          <Bell className="w-4 h-4" /> Recordatorios
        </h2>
        <p className="text-xs text-[#5C4D4D]">{PWA_REMINDER_LIMITATIONS}</p>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold">Permiso actual: {notifPerm}</span>
          {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
            <button
              type="button"
              onClick={handleRequestNotifications}
              className="pixel-btn px-3 py-1.5 bg-[#F9D99A] text-xs"
            >
              Activar notificaciones
            </button>
          )}
        </div>
      </div>

      {/* Update Manager */}
      <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2">
        <h2 className="text-sm font-extrabold flex items-center gap-1.5">
          <Shield className="w-4 h-4" /> Actualizaciones (v{settings.installedVersion})
        </h2>
        <p className="text-xs text-[#5C4D4D]">
          Las actualizaciones se verifican con firma Ed25519 y hash SHA-256, y requieren tu confirmación.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCheckUpdates}
            className="pixel-btn px-3 py-1.5 bg-[#BFD8F5] text-xs flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Buscar actualizaciones
          </button>
          {updateCheck?.status === 'update-available' && (
            <button
              type="button"
              onClick={() => prepareAndConfirmUpdate()}
              className="pixel-btn px-3 py-1.5 bg-[#B9E4CF] text-xs"
            >
              Instalar v{updateCheck.manifest?.version}
            </button>
          )}
        </div>
        {updateMsg && <p className="text-xs font-semibold">{updateMsg}</p>}
      </div>

      {/* Local Backup Export / Import */}
      <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2">
        <h2 className="text-sm font-extrabold">Respaldo manual (JSON)</h2>
        <p className="text-xs text-[#5C4D4D]">
          Exporta o restaura manualmente tus hábitos, mediciones, notas y mascota. Nunca se sube a la nube.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="pixel-btn px-3 py-1.5 bg-[#B9E4CF] text-xs flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> Exportar JSON
          </button>
          <label className="pixel-btn px-3 py-1.5 bg-[#F9D99A] text-xs flex items-center gap-1 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Importar JSON
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        </div>

        {importPreview && !importPreview.valid && (
          <p className="text-xs text-red-700 bg-red-100 border border-red-400 rounded p-2">
            {importPreview.errors.join(' ')}
          </p>
        )}

        {importPreview?.valid && importPreview.summary && (
          <div className="p-2.5 rounded-lg border-2 border-[#2D2424] bg-[#FFF1D6] space-y-2 text-xs">
            <p className="font-bold">Resumen del respaldo a restaurar:</p>
            <p>
              Hábitos: {importPreview.summary.habitsCount} · Registros:{' '}
              {importPreview.summary.entriesCount} · Notas: {importPreview.summary.notesCount} ·
              Mascotas: {importPreview.summary.petsCount}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleConfirmImport}
                className="pixel-btn px-3 py-1 bg-[#B9E4CF] text-xs"
              >
                Confirmar restauración
              </button>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="pixel-btn px-3 py-1 bg-white text-xs"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {backupMsg && <p className="text-xs font-semibold">{backupMsg}</p>}
      </div>

      {/* Demo Data Seeder (for testing/exploration) */}
      <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2">
        <h2 className="text-sm font-extrabold">Modo demostración</h2>
        <p className="text-xs text-[#5C4D4D]">
          Carga hábitos de ejemplo (booleano, numérico y multimétrica) con 10 días de historial local.
        </p>
        <button
          type="button"
          onClick={() => seedDemoData()}
          className="pixel-btn px-3 py-1.5 bg-[#D9C8F2] text-xs"
        >
          Cargar datos de ejemplo
        </button>
      </div>
    </div>
  );
};
