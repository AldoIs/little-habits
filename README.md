# Little Habits

**Pequeños pasos, grandes cambios.**

Little Habits es una PWA personal de seguimiento de hábitos, **local-first** y **offline-first**, con estética Pixel Art pastel y una mascota virtual animada (Chinchilla, Cuyito o Abeja).

## Características principales

- **100% local y privada**: todos tus hábitos, mediciones, notas y mascota viven en IndexedDB en tu dispositivo. Sin cuentas, backend ni telemetría.
- **Seguimiento flexible**: hábitos booleanos, numéricos (aumentar, reducir, mantener, mínimo o sin meta) y multimétrica.
- **Frecuencias y descansos**: diario, días específicos, metas semanales/mensuales flexibles, intervalos y días de descanso que no penalizan rachas.
- **Analítica separada**: estadísticas de cumplimiento sobre oportunidades programadas y gráficas de evolución de mediciones por unidad.
- **Mascotas con spritesheets reales**: Chinchilla, Cuyito y Abeja con animaciones pixel art, estados emocionales no punitivos e hitos.
- **Actualizaciones verificadas**: Update Manager con firma Ed25519, hash SHA-256 y activación confirmada por el usuario.

## Desarrollo local

```bash
npm install
npm run generate:assets   # Regenerar spritesheets PNG e iconos PWA
npm run dev               # Servidor de desarrollo
npm run typecheck         # Verificación de tipos TypeScript
npm test                  # Pruebas unitarias y de integración (Vitest)
npm run build             # Build de producción + Service Worker PWA
npm run test:e2e          # Pruebas End-to-End (Playwright)
```

## Documentación

- [Especificación del producto (GDD)](./docs/GDD.md)
- [Arquitectura](./docs/ARCHITECTURE.md)
- [Modelo de datos](./docs/DATA_MODEL.md)
- [Sistema de actualizaciones](./docs/UPDATE_SYSTEM.md)
- [Plan de desarrollo](./docs/DEVELOPMENT_PLAN.md)
- [Changelog](./CHANGELOG.md)

## Licencia

[MIT](./LICENSE)
