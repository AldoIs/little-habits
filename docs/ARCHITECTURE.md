# Little Habits — Arquitectura del Sistema

## Capas y separación de responsabilidades

El proyecto sigue una arquitectura por capas estricta para mantener la lógica de negocio independiente de React, IndexedDB y las APIs del navegador:

1. **Domain (`src/domain/`)**
   - `shared/date.ts`: manejo consistente de fechas locales (`YYYY-MM-DD`) sin desplazamientos de zona horaria.
   - `habits/`: entidades `Habit`, `Category`, `MetricDefinition` y validaciones.
   - `schedules/`: motor de frecuencias (`daily`, `specific_days`, `weekly_target`, `monthly_target`, `interval`, `custom`) y días de descanso.
   - `tracking/`: motor de cumplimiento que separa progreso numérico de objetivo alcanzado (`completed`, `partial`, `missed`, `skipped`, `unrecorded`, `rest`).
   - `pets/`: registro extensible de especies (`chinchilla`, `guinea-pig`, `bee`), estados emocionales no punitivos, contratos de animación y progresión por hitos.
   - `updates/`: comparación SemVer, canonicalización de manifiestos, verificación Ed25519 y SHA-256.

2. **Application (`src/application/`)**
   - `ports/repositories.ts`: contrato `DataRepository`.
   - `habits/habitService.ts`: casos de uso CRUD, pausar/archivar/reactivar y categorías.
   - `tracking/trackingService.ts`: registro booleano, numérico, multimétrica, notas y correcciones históricas.
   - `analytics/analyticsService.ts`: dos dimensiones analíticas independientes (cumplimiento sobre oportunidades programadas vs. evolución de mediciones sin mezclar unidades incompatibles).
   - `pets/petService.ts`: sincronización emocional con progreso, hitos e interacciones.
   - `updates/updateManager.ts`: flujo completo de comprobación, posposición, descarga, verificación criptográfica y activación controlada.

3. **Infrastructure (`src/infrastructure/`)**
   - `database/`: Dexie.js (`LittleHabitsDatabase`), migraciones versionadas, `DexieDataRepository` y solicitud de almacenamiento persistente (`navigator.storage.persist()`).
   - `pwa/`: `WorkboxSwCoordinator` con registro controlado (`registerType: 'prompt'`, `skipWaiting: false`).
   - `updates/`: clave pública Ed25519 integrada y URL pública sin autenticación.
   - `notifications/`: `WebNotificationAdapter` y contrato `NotificationAdapter` compatible con futura integración Capacitor.

4. **Presentation (`src/features/`, `src/components/`, `src/app/`)**
   - Interfaz mobile-first Pixel Art pastel con React 19, Tailwind CSS, Recharts y `SpriteRenderer` sobre spritesheets PNG reales.

## Privacidad y ausencia de backend

- No existen cuentas, backend, Firebase/Supabase ni telemetría.
- Toda la información personal reside localmente en IndexedDB.
- La única comunicación externa opcional es la lectura de metadatos públicos de actualización (`update-manifest.json`).
