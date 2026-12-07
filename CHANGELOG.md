# Changelog

## [1.2.4] - 2026-12-06

### Added
- Nueva mascota jugable: **Lapicito** flotante con ojitos que parpadean (`public/sprites/pencil/spritesheet.png`).

## [1.2.3] - 2026-12-06

### Added
- Nueva mascota jugable: **Dinosaurio cuello largo azul** con spritesheet pixel art completo (`public/sprites/dino/spritesheet.png`).

## [1.2.2] - 2026-12-06

### Fixed
- Corregido el contraste de fondos `bg-gray-100`, métricas, recordatorios, bitácora y fichas pastel en el tema **Índigo / Morado** en todas las pantallas y modales.

## [1.2.1] - 2026-12-06

### Fixed
- Incluido `little-habits-build.zip` en el artefacto de GitHub Pages (`dist/`) para evitar error 404 y CORS al verificar SHA-256 desde el Update Manager.
- Mejorado el contraste del texto en el banner de actualización para el tema Índigo/Morado.

## [1.1.2] - 2026-12-06

### Fixed
- Mejorado el contraste y legibilidad de las celdas e historial del **Calendario** en el tema **Índigo / Morado (Serio)**.

## [1.1.1] - 2026-12-06

### Fixed
- Corregida la invocación de `window.fetch` en `UpdateManager` (`Illegal invocation` en navegadores móviles/Chromium) al comprobar actualizaciones.

## [1.1.0] - 2026-12-06

### Added
- Nueva mascota jugable: **Lagartija verde** con spritesheet pixel art completo.
- Sistema de alimentación y variedad de bocadillos (`Fresa dulce`, `Hojita fresca`, `Gota de miel`, `Semillita`) con reacciones por especie al ganar piezas registrando hábitos.
- Accesorios pixel art detallados (corazón, moño y estrella dorada) y separación de vista de interacción vs modal **Editar mascota**.
- Selector de tema visual (**Pastel Alegre** / **Índigo-Morado Serio**) y soporte bilingüe (**Español / English**).
- Buscador y línea de tiempo cronológica de **Notas** en Calendario.
- Respaldo manual JSON (exportar/importar), botón de restablecer datos locales y optimización de chunks (`manualChunks` + `React.lazy`).

## [1.0.0] - 2026-12-06

### Added
- Aplicación PWA completa mobile-first y offline-first con identidad visual Pixel Art pastel.
- Seguimiento de hábitos booleanos, numéricos (con dirección deseada configurable) y multimétrica.
- Motor de frecuencias flexibles (diario, días específicos, meta semanal, meta mensual, intervalo) y días de descanso.
- Calendario mensual con indicadores de estado, notas por registro y correcciones históricas.
- Analítica independiente de cumplimiento y evolución de mediciones con Recharts.
- Mascotas virtuales animadas con spritesheets reales (Chinchilla, Cuyito, Abeja), estados emocionales no punitivos e hitos.
- Base de datos local IndexedDB con Dexie.js, migración v1→v2 y solicitud de almacenamiento persistente.
- Recordatorios opcionales por hábito con documentación de limitaciones PWA.
- Update Manager integrado con verificación Ed25519, SHA-256, posposición y activación controlada del Service Worker.
- Suite de pruebas unitarias, integración (Vitest) y E2E (Playwright), más workflows de GitHub Actions.
