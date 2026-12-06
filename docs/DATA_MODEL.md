# Little Habits — Modelo de Datos (IndexedDB / Dexie.js)

Base de datos local: `little-habits-db` (versión actual de esquema: `2`).

## Tablas

| Tabla | Clave primaria | Índices | Propósito |
|---|---|---|---|
| `habits` | `id` | `categoryId, status, trackingType, startDate` | Definición de hábitos |
| `schedules` | `id` | `habitId, type` | Frecuencias y días de descanso |
| `categories` | `id` | `name, isDefault` | Categorías iniciales y personalizadas |
| `metricDefinitions` | `id` | `habitId, order` | Definición de métricas, unidades y dirección deseada |
| `entries` | `id` | `habitId, date, [habitId+date], status` | Registros diarios, estado de cumplimiento y notas |
| `metricValues` | `id` | `entryId, habitId, metricId, date, [habitId+date], [metricId+date]` | Valores numéricos por métrica |
| `pets` | `id` | `speciesId` | Mascota activa, nombre, estado e hitos |
| `petEvents` | `id` | `petId, createdAt` | Bitácora de reacciones y eventos |
| `reminders` | `id` | `habitId, enabled` | Recordatorios opcionales por hábito |
| `settings` | `id` | — | Preferencias locales, versión instalada y posposición de updates |

## Migraciones y preservación de datos

- **v1 → v2**: añade el índice compuesto `[metricId+date]` en `metricValues` para acelerar las gráficas de evolución y normaliza `settings` de forma no destructiva.
- Antes de activar cualquier actualización de software, `createLocalPreMigrationSnapshot()` registra un marcador local sin enviar información fuera del dispositivo.
- El usuario es informado de que IndexedDB no sustituye un respaldo externo: borrar datos del navegador o desinstalar la PWA elimina los registros locales.
