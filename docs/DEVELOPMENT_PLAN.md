# Little Habits — Plan de Desarrollo

## Iteraciones completadas

1. **Inicialización y Tooling**: Vite + React 19 + TypeScript + Tailwind CSS v4 + Dexie.js + Recharts + Workbox PWA + Vitest + Playwright + Licencia MIT.
2. **Dominio y Aplicación**: fechas locales, hábitos booleanos/numéricos/multimétrica, frecuencias flexibles y descansos, motor de cumplimiento separado de mediciones, motor de analítica independiente, motor de mascotas extensible y Update Manager.
3. **Infraestructura**: esquema IndexedDB v1→v2 con migración no destructiva, almacenamiento persistente, Service Worker con activación controlada, recordatorios opcionales y verificación Ed25519/SHA-256.
4. **Assets Pixel Art**: generación de spritesheets PNG reales (7 estados × 4 frames) para Chinchilla, Cuyito y Abeja, e iconos PWA 192/512.
5. **Presentación**: Onboarding, Dashboard, Gestión de Hábitos, Calendario histórico con correcciones, Estadísticas con Recharts, Mascota y Ajustes/Actualizaciones.
6. **Pruebas y CI/CD**: pruebas unitarias, de integración (Dexie + migraciones + Ed25519) y E2E (Playwright incluyendo modo offline), workflows de CI y Release en GitHub Actions.
