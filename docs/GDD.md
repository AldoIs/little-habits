# Little Habits
## Game Design Document & Software Requirements Specification

**Versión:** 1.1  
**Fecha:** 6 de diciembre de 2026  
**Estado:** Aprobado para desarrollo  
**Plataforma objetivo:** PWA móvil, offline-first  
**Modelo de datos:** Local, sin cuentas ni backend  
**Licencia prevista:** MIT

---

# 1. Visión del producto

Little Habits es una aplicación personal de seguimiento de hábitos que combina herramientas de registro, medición y visualización del progreso con una mascota virtual animada.

Su objetivo es ayudar al usuario a desarrollar hábitos, documentar sus avances y reconocer patrones mediante una experiencia visual agradable, amigable y motivadora.

La aplicación combina:

- Habit tracker.
- Diario personal.
- Sistema de mediciones.
- Analítica de progreso.
- Mascota virtual estilo Tamagotchi.
- Experiencia gamificada no competitiva.

## 1.1 Filosofía

Little Habits no busca maximizar la productividad ni imponer obligaciones. Su propósito es ayudar al usuario a observar sus comportamientos, identificar tendencias y reconocer avances.

La mascota es una compañera, nunca un mecanismo de castigo.

## 1.2 Público objetivo

Inicialmente:
- Una persona usuaria principal.
- Uso personal.
- Teléfono móvil.
- Sin cuentas.
- Sin servicios externos para almacenar información.

La arquitectura puede permitir perfiles futuros, pero no se implementará administración multiusuario en esta versión.

# 2. Principios fundamentales

1. **Local-first:** los datos personales permanecen en el dispositivo.
2. **Offline-first:** las funcionalidades principales funcionan sin Internet.
3. **Privacy-first:** no se envía información personal a servicios externos.
4. **User-controlled:** las actualizaciones requieren autorización.
5. **Flexible tracking:** los hábitos admiten diferentes sistemas de medición.
6. **Visual feedback:** el progreso debe ser fácil de interpretar.
7. **Non-punitive gamification:** no castigar los incumplimientos.
8. **Extensibility:** incorporar mascotas y funcionalidades sin reconstruir el sistema.

# 3. Alcance funcional

| ID | Módulo | Responsabilidad |
|---|---|---|
| MOD-01 | Dashboard | Resumen de actividad |
| MOD-02 | Habit Manager | Administración de hábitos |
| MOD-03 | Schedule Engine | Frecuencias y descansos |
| MOD-04 | Tracking Engine | Registros y mediciones |
| MOD-05 | Notes | Notas personales |
| MOD-06 | Analytics | Gráficas y estadísticas |
| MOD-07 | Calendar | Historial |
| MOD-08 | Pet Engine | Mascota virtual |
| MOD-09 | Animation Engine | Animaciones pixel art |
| MOD-10 | Reminder Manager | Recordatorios |
| MOD-11 | Update Manager | Actualización del software |
| MOD-12 | Settings | Preferencias |

## 3.1 Funcionalidades excluidas de la primera versión

- Cuentas de usuario.
- Inicio de sesión.
- Backend de aplicación.
- API de datos personales.
- Sincronización.
- Almacenamiento en nube.
- Copias automáticas remotas.
- Funcionalidades sociales.
- Rankings.
- Tienda virtual.
- Microtransacciones.

# 4. Dirección visual

## 4.1 Identidad artística

Pixel Art como identidad visual principal.

Características:
- Pixel art de 16 o 32 bits.
- Personajes con spritesheets.
- Fondos coloridos.
- Animaciones.
- Interfaz móvil inspirada en juegos pixel art.
- Tipografía legible.
- Colores pastel y alegres.

La legibilidad tiene prioridad sobre la fidelidad estética.

## 4.2 Paleta inicial

| Color | Hexadecimal | Uso |
|---|---|---|
| Rosa | `#F6C8D7` | Acentos |
| Amarillo | `#F9D99A` | Celebraciones |
| Menta | `#B9E4CF` | Progreso |
| Azul | `#BFD8F5` | Información |
| Lavanda | `#D9C8F2` | Elementos secundarios |
| Crema | `#FFF1D6` | Fondos |

Utilizar contrastes adecuados para textos y controles.

# 5. Sistema de hábitos

## 5.1 Creación y administración

Cada hábito debe admitir:

- Identificador único.
- Nombre.
- Descripción opcional.
- Categoría.
- Icono o representación visual.
- Color.
- Tipo de seguimiento.
- Frecuencia.
- Fecha de inicio.
- Fecha de finalización opcional.
- Objetivo.
- Estado.
- Fechas de creación y modificación.

Estados:
- Active.
- Paused.
- Archived.

Archivar o pausar un hábito no elimina su historial.

## 5.2 Categorías iniciales

- Salud.
- Bienestar.
- Lectura.
- Aprendizaje.
- Ejercicio.
- Alimentación.
- Finanzas.
- Espiritualidad.
- Hogar.
- Personal.

Permitir categorías personalizadas.

## 5.3 Frecuencias

El motor de frecuencias debe soportar:

| Tipo | Ejemplo |
|---|---|
| Daily | Todos los días |
| SpecificDays | Lunes, miércoles y viernes |
| WeeklyTarget | Tres veces por semana |
| MonthlyTarget | Cuatro veces por mes |
| Interval | Cada dos días |
| Custom | Configuración avanzada |

Permitir días de descanso.

Un objetivo semanal de tres actividades no requiere días fijos: puede cumplirse cualquier tres días de esa semana.

La frecuencia determina las oportunidades de cumplimiento. Los días de descanso no cuentan como incumplimiento.

# 6. Tipos de seguimiento

## 6.1 Boolean

Actividades que se cumplen o no:
- Leer antes de dormir.
- Hacer ejercicio.
- Ordenar la habitación.
- Realizar una actividad.

Registro:
- Fecha.
- Estado.
- Hora opcional.
- Nota opcional.

## 6.2 Numeric

Mediciones individuales:
- Páginas.
- Kilómetros.
- Minutos.
- Litros.
- Peso.
- Dinero.

Configuración de métrica:
- Nombre.
- Unidad.
- Tipo de dato.
- Objetivo.
- Dirección deseada.
- Rango permitido opcional.

Direcciones:
- Increase.
- Decrease.
- Maintain.
- Minimum.
- None.

No asumir que un valor mayor siempre representa progreso.

## 6.3 Multi-metric

Un hábito puede contener múltiples métricas registradas en una sola entrada.

Ejemplo: cuidado personal:
- Peso (kg).
- Cintura (cm).
- Cadera (cm).
- Brazo (cm).

Ejemplo: lectura:
- Páginas.
- Tiempo de lectura (minutos).
- Capítulos terminados.

Cada métrica tendrá objetivos y visualizaciones independientes.

## 6.4 Notas

Cada registro admite texto libre. Las notas pertenecen al registro, no solamente al hábito.

Ejemplo:

**Hábito:** Leer un libro.  
**Registro:** 25 páginas.  
**Nota:** Hoy avancé bastante en el capítulo 3. Me gustó mucho la explicación del autor.

Las notas deben conservarse en el historial y ser consultables por fecha.

# 7. Motor de cumplimiento

Estados:

| Estado | Descripción |
|---|---|
| Completed | Objetivo alcanzado |
| Partial | Actividad realizada, objetivo no alcanzado |
| Missed | Oportunidad vencida sin cumplimiento |
| Skipped | Omitido voluntariamente |
| Unrecorded | Sin registro |
| Rest | Descanso programado |

Diferenciar actividad realizada de objetivo alcanzado.

Ejemplo:
- Objetivo: 20 páginas.
- Resultado: 12 páginas.
- Estado: Partial.
- Progreso: 60%.

Un día sin registrar no debe confundirse automáticamente con un día incumplido. Los registros históricos podrán corregirse.

# 8. Analytics Engine

## 8.1 Evolución de mediciones

Mostrar evolución de métricas mediante:
- Gráficas de línea.
- Gráficas de barras.
- Objetivos.
- Promedios.
- Comparaciones de periodos.

Filtros:
- Diario.
- Semanal.
- Mensual.
- Rango personalizado.

## 8.2 Cumplimiento

Mostrar:
- Porcentaje de cumplimiento.
- Actividades realizadas.
- Actividades parciales.
- Días incumplidos.
- Rachas.
- Tendencia histórica.

El denominador se calcula utilizando únicamente oportunidades programadas. Los días de descanso no cuentan como incumplimiento.

## 8.3 Panel de resumen

Cada hábito tendrá una vista individual con:
- Objetivo.
- Último registro.
- Progreso.
- Porcentaje de cumplimiento.
- Evolución de mediciones.
- Historial.
- Notas.
- Mejor racha.

También habrá un resumen general.

No mezclar métricas con unidades incompatibles en una misma gráfica.

# 9. Pet Engine

## 9.1 Selección inicial

Mascotas disponibles:
1. Chinchilla.
2. Cuyito / guinea pig.
3. Abeja.

El usuario elige la especie y puede asignarle un nombre. El motor debe admitir nuevas especies mediante configuración y assets, sin modificar el motor de hábitos.

## 9.2 Estados emocionales

- Happy.
- Neutral.
- Curious.
- Sleepy.
- Sad.

## 9.3 Animaciones

- Idle: respiración y parpadeo.
- Happy: saltitos.
- Sad: movimiento lento.
- Sleep: ojos cerrados.
- Celebrate: celebración.
- Curious: movimiento de cabeza.
- Interaction: reacción al tocarla.

Utilizar spritesheets reales. No sustituir las mascotas por emojis o imágenes estáticas como implementación final.

## 9.4 Sistema emocional

La mascota reacciona al progreso general considerando:
- Cumplimiento reciente.
- Constancia.
- Descansos programados.
- Recuperación después de periodos de inactividad.

No provocar tristeza extrema por un registro aislado. No implementar muerte, pérdida irreversible ni penalizaciones.

## 9.5 Progresión

Hitos:
- Primer día.
- Primera semana.
- Primer mes.
- Primer objetivo.
- Diez actividades completadas.
- Recuperación después de una pausa.

Las recompensas serán principalmente visuales. La progresión no dependerá exclusivamente de rachas perfectas.

# 10. Dashboard y navegación

Navegación inferior:
1. Home.
2. Hábitos.
3. Calendario.
4. Estadísticas.
5. Mascota.

Dashboard:
- Saludo y fecha.
- Mascota animada.
- Estado emocional.
- Hábitos del día.
- Acceso rápido a registrar.
- Resumen semanal.

Registrar un hábito debe requerir el mínimo número de interacciones posible.

# 11. Calendario

Visualización mensual con indicadores de:
- Cumplimiento.
- Cumplimiento parcial.
- Incumplimiento.
- Descanso.
- Sin registro.

Permitir consultar notas y editar registros históricos.

# 12. Recordatorios

Los recordatorios son opcionales y configurables por hábito.

Propiedades:
- Enabled.
- Time.
- Days.
- Message.

La solución PWA debe contemplar las limitaciones de ejecución de notificaciones cuando el navegador está cerrado.

Si se requiere fiabilidad en segundo plano, integrar Capacitor y notificaciones locales nativas. No utilizar servicios push externos en la primera versión.

# 13. Arquitectura local y privacidad

Este requisito es fundamental.

Little Habits no enviará datos personales a Internet.

## 13.1 Almacenamiento

IndexedDB mediante Dexie.js.

Tablas lógicas:
- habits
- schedules
- categories
- metricDefinitions
- entries
- metricValues
- pets
- petEvents
- reminders
- settings

## 13.2 Privacidad

No enviar:
- Hábitos.
- Mediciones.
- Notas.
- Fechas de registros.
- Información personal.
- Estado de la mascota.

No utilizar Google Analytics, Firebase Analytics, telemetría ni herramientas de tracking.

El actualizador únicamente consultará metadatos de versiones y descargará artefactos del software. No tendrá acceso a los datos personales.

## 13.3 Persistencia

Solicitar almacenamiento persistente mediante la API del navegador cuando esté disponible.

Informar al usuario que borrar los datos del navegador o desinstalar la aplicación puede ocasionar pérdida de información si no existe un respaldo.

No asumir que IndexedDB es una copia de seguridad.

## 13.4 Exportación e importación futura

Funcionalidad prevista para una iteración posterior, no requisito de la primera entrega.

Formato: JSON.

Exportar:
- Hábitos.
- Frecuencias.
- Métricas.
- Registros.
- Notas.
- Mascota.
- Configuración compatible.

Importar:
- Validar estructura.
- Validar versión.
- Validar relaciones.
- Evitar duplicados.
- Permitir restauración.
- Mostrar resumen antes de aplicar.

El usuario será responsable de conservar el archivo. No implementar carga automática a la nube.

# 14. Update Manager

Módulo obligatorio.

## 14.1 Objetivo

Detectar nuevas versiones publicadas en un repositorio público de GitHub y permitir al usuario instalarlas voluntariamente.

El repositorio será público. No se necesitan tokens de GitHub en el cliente.

## 14.2 Versionado

Semantic Versioning:
- MAJOR.
- MINOR.
- PATCH.

Ejemplos:
- v1.0.0: primera versión.
- v1.1.0: nueva mascota.
- v1.2.0: nuevas gráficas.
- v1.2.1: corrección.
- v2.0.0: cambio mayor.

## 14.3 Distribución

- Repositorio público de GitHub.
- GitHub Actions para CI y publicación.
- GitHub Pages para alojar la PWA y, si conviene, el manifiesto público.
- GitHub Releases para historial y artefactos.

El código fuente y los artefactos de distribución serán públicos. No incluir secretos ni datos personales en ellos.

## 14.4 Manifiesto de actualización

Ejemplo conceptual:

```json
{
  "product": "little-habits",
  "version": "1.1.0",
  "tag": "v1.1.0",
  "commit": "a81c92f...",
  "releasedAt": "2026-12-15T10:00:00Z",
  "minSupportedVersion": "1.0.0",
  "databaseSchema": 2,
  "assets": {
    "app": {
      "file": "little-habits-build.zip",
      "sha256": "EXPECTED_SHA256"
    }
  },
  "features": [
    "new-bee-pet",
    "improved-animations"
  ]
}
```

El manifiesto real deberá estar firmado digitalmente.

## 14.5 Validaciones

1. Producto correcto.
2. Versión válida.
3. Tag esperado.
4. Commit SHA asociado.
5. SHA-256 del artefacto.
6. Firma Ed25519.
7. Compatibilidad.
8. Esquema de base de datos.

El hash identifica el contenido, pero no sustituye la verificación de autenticidad. La firma debe verificarse con una clave pública integrada en la aplicación.

La clave privada de firma se guarda exclusivamente en GitHub Actions Secrets. Nunca debe incluirse en el frontend, repositorio público ni artefactos.

## 14.6 Flujo de actualización

1. Abrir aplicación.
2. Consultar manifiesto público.
3. Comparar versión instalada.
4. Si no hay actualización, continuar.
5. Si existe actualización, notificar.
6. Mostrar novedades.
7. Esperar confirmación.
8. Descargar archivos.
9. Verificar firma e integridad.
10. Preparar recursos nuevos en caché.
11. Activar actualización únicamente después de la confirmación.
12. Preservar IndexedDB.
13. Ejecutar migraciones si corresponden.
14. Confirmar versión activa.

La comprobación no debe bloquear el dashboard.

Permitir posponer. No insistir continuamente por la misma versión pospuesta.

## 14.7 PWA update strategy

El Service Worker administrará los recursos cacheados.

El Update Manager coordinará:
- Comprobación.
- Descarga.
- Verificación.
- Confirmación.
- Preparación.
- Activación.

No activar automáticamente un nuevo Service Worker antes de la confirmación.

Mantener la versión anterior disponible mientras se prepara la nueva, dentro de las limitaciones del navegador.

Una PWA no instala un ZIP como un APK: se debe utilizar una estrategia compatible con Service Workers, cachés y activación controlada. Documentar las limitaciones reales del navegador.

## 14.8 Recuperación y seguridad

- No almacenar secretos de GitHub en el frontend.
- No descargar paquetes sin validación.
- No aceptar versiones incompatibles.
- No ejecutar migraciones destructivas.
- Respaldar los datos localmente antes de migraciones que puedan afectar registros.
- No modificar registros personales durante la actualización.
- Cancelar ante cualquier validación fallida.
- Implementar recuperación ante activación fallida cuando sea técnicamente posible.

## 14.9 GitHub Actions

Preparar workflows que:
1. Ejecuten pruebas.
2. Construyan el proyecto.
3. Validan el build.
4. Obtengan tag y commit.
5. Calculen SHA-256.
6. Generen manifiesto.
7. Firmen el manifiesto con un secreto de CI.
8. Publiquen artefactos.
9. Publiquen notas de versión.

# 15. Stack tecnológico

| Tecnología | Uso |
|---|---|
| React 19 | Frontend |
| TypeScript | Tipado |
| Vite | Build |
| Tailwind CSS | Diseño |
| Dexie.js | IndexedDB |
| Recharts | Gráficas |
| PWA / Workbox | Offline |
| Capacitor | Integración nativa futura |
| CSS / Sprite renderer | Animaciones |
| Vitest | Unit tests |
| Playwright | E2E tests |

No se requiere backend en la primera versión.

# 16. Arquitectura por capas

**Domain**
- Entidades.
- Contratos.
- Reglas.
- Validaciones.

**Application**
- Casos de uso.
- Registro.
- Cálculo.
- Estadísticas.
- Eventos.

**Infrastructure**
- IndexedDB.
- PWA.
- Actualizaciones.
- Exportación futura.
- Notificaciones.

**Presentation**
- React.
- Componentes.
- Navegación.
- Animaciones.
- Formularios.

El dominio no debe depender de React, IndexedDB ni APIs del navegador.

# 17. Estructura orientativa del proyecto

```text
little-habits/
├── public/
│   ├── sprites/
│   │   ├── chinchilla/
│   │   ├── guinea-pig/
│   │   └── bee/
│   ├── icons/
│   └── manifest.json
├── docs/
│   ├── GDD.md
│   ├── ARCHITECTURE.md
│   └── UPDATE_SYSTEM.md
├── src/
│   ├── app/
│   ├── domain/
│   │   ├── habits/
│   │   ├── schedules/
│   │   ├── metrics/
│   │   ├── tracking/
│   │   └── pets/
│   ├── application/
│   │   ├── habits/
│   │   ├── tracking/
│   │   ├── analytics/
│   │   ├── pets/
│   │   └── updates/
│   ├── infrastructure/
│   │   ├── database/
│   │   ├── pwa/
│   │   ├── updates/
│   │   └── notifications/
│   ├── features/
│   │   ├── dashboard/
│   │   ├── habits/
│   │   ├── calendar/
│   │   ├── analytics/
│   │   ├── pet/
│   │   └── settings/
│   ├── components/
│   ├── hooks/
│   └── styles/
├── tests/
├── .github/
│   └── workflows/
├── package.json
└── README.md
```

La estructura es orientativa. El agente puede ajustarla si documenta las decisiones y mantiene la separación de responsabilidades.

# 18. Requisitos no funcionales

| ID | Requisito | Prioridad |
|---|---|---|
| NF01 | Funcionamiento sin Internet | Crítica |
| NF02 | Persistencia local | Crítica |
| NF03 | Interfaz responsive | Crítica |
| NF04 | Instalación en celular | Alta |
| NF05 | Integridad de datos | Crítica |
| NF06 | Animaciones fluidas | Alta |
| NF07 | Bajo consumo de recursos | Alta |
| NF08 | Accesibilidad y contraste | Alta |
| NF09 | Migraciones de base de datos | Alta |
| NF10 | Compatibilidad Android/iOS | Alta |

# 19. Criterios de aceptación

La aplicación se considerará completa cuando:

- Se puedan crear, editar, pausar y archivar hábitos.
- Se puedan configurar frecuencias y descansos.
- Se puedan registrar actividades booleanas.
- Se puedan registrar cantidades numéricas.
- Se puedan definir múltiples métricas.
- Se puedan adjuntar notas.
- Se pueda consultar y corregir el historial.
- Se puedan consultar gráficas independientes de medición y cumplimiento.
- Se pueda elegir y personalizar una mascota.
- Existan animaciones reales para las especies iniciales.
- La mascota reaccione a eventos del sistema.
- La aplicación funcione offline después de instalarse.
- Los datos permanezcan después de cerrar la aplicación.
- No exista transmisión de información personal.
- Se pueda detectar una nueva versión.
- Se exija confirmación para actualizar.
- Se validen autenticidad e integridad de actualizaciones.
- Se preserven los datos durante actualizaciones.
- Existan pruebas automatizadas para los flujos críticos.

# 20. Decisiones aprobadas

| Decisión | Valor |
|---|---|
| Nombre | Little Habits |
| Estética | Pixel Art |
| Mascotas | Selección del usuario |
| Especies iniciales | Chinchilla, cuyito, abeja |
| Recordatorios | Opcionales |
| Backend | Ninguno |
| Datos personales | Locales |
| Nube | No |
| Repositorio | GitHub público |
| Distribución | GitHub Pages / Releases |
| Actualizador | Integrado |
| Confirmación | Obligatoria |
| Backup JSON | Iteración futura |
| Licencia | MIT |
| Plataforma | PWA |

## Resultado esperado

Una aplicación personal, instalable y autónoma que permita construir hábitos, medir avances y acompañar al usuario mediante una mascota virtual.

Little Habits debe poder evolucionar mediante actualizaciones controladas sin perder información local ni depender de servicios de almacenamiento en la nube.
