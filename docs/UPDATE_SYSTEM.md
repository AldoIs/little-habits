# Little Habits — Sistema de Actualizaciones

## Principios

1. **Repositorio público sin tokens en el cliente**: el cliente consulta `update-manifest.json` sin autenticación.
2. **Autenticidad e integridad**:
   - Firma digital **Ed25519** verificada con la clave pública integrada en `src/infrastructure/updates/publicKey.ts`.
   - Verificación **SHA-256** de artefactos descargados.
   - Validación de `product` (`little-habits`), `version` (SemVer), `tag` (`vX.Y.Z`), `commit` SHA, `minSupportedVersion` y `databaseSchema`.
3. **Confirmación obligatoria del usuario**:
   - La comprobación al iniciar no bloquea el Dashboard.
   - El usuario puede posponer una versión; no se vuelve a insistir por la misma versión pospuesta.
   - El Service Worker se registra con `skipWaiting: false` y solo se activa tras confirmación explícita.
4. **Preservación de datos**: las actualizaciones mantienen IndexedDB intacta y ejecutan migraciones seguras.

## Limitaciones reales de PWA

- Una PWA en navegador no instala archivos `.zip` arbitrarios como un paquete nativo (APK). En su lugar, la actualización verificada descarga y valida el artefacto/recursos y coordina la caché versionada del Service Worker de Workbox.
- El rollback automático completo a una versión previa de caché no está garantizado por todos los navegadores una vez activado un nuevo Service Worker; si la descarga o verificación falla antes de la activación, la versión activa se conserva intacta.

## Configuración de firma en GitHub Actions

1. Genera un par de claves Ed25519 fuera del repositorio.
2. Guarda la clave privada hexadecimal en el secreto de GitHub Actions `LITTLE_HABITS_SIGNING_PRIVATE_KEY`.
3. Coloca la clave pública hexadecimal correspondiente en `VITE_UPDATE_PUBLIC_KEY_HEX` (o en `src/infrastructure/updates/publicKey.ts`).
4. Al hacer push de un tag `v*.*.*`, `.github/workflows/release.yml` compila la PWA, empaqueta `little-habits-build.zip`, firma `update-manifest.json` con `scripts/sign-manifest.mjs`, despliega a GitHub Pages y publica el GitHub Release.
