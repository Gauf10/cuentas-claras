# Login con Google + contraseña — Guía de portabilidad

> Extraído de ECOS. Funciona igual en cualquier proyecto Vite/React.
> Objetivo de este caso: desplegar en **claras.gaufgang.com**.

## 1. Archivos que hay que llevar

| Archivo | Qué es |
|---|---|
| `src/components/LoginScreen.jsx` | Pantalla de login (botón Google + contraseña) |
| `src/config.js` | `APP_CONFIG` (client ID, emails permitidos, nombre) |
| Variables de entorno | Ver sección 3 |

## 2. Configurar Google Cloud Console (una sola vez)

1. Entrá a https://console.cloud.google.com/apis/credentials
2. Creá un proyecto (ej. "Claras") o usá uno existente.
3. **Crear credencial → ID de cliente OAuth → Aplicación web**.
4. En **Orígenes de JavaScript autorizados** agregá:
   - `https://claras.gaufgang.com`
   - `http://localhost:5173` (para desarrollo local)
5. **URIs de redireccionamiento autorizados** agregá:
   - `https://claras.gaufgang.com`
   - `http://localhost:5173`
6. Copiá el **Client ID** (termina en `.apps.googleusercontent.com`).

> Si vas a usar también `ecos.gaufgang.com`, agregá ese origin a la misma credencial
> (o creá una credencial por dominio).

## 3. Variables de entorno (archivo `.env.local`)

```env
VITE_GOOGLE_CLIENT_ID=XXXXX.apps.googleusercontent.com
VITE_ALLOWED_EMAILS=gauf10@gmail.com,yamischindler@gmail.com
VITE_APP_PASSWORD=unaContrasenaSegura
```

> **Nunca** commitees `.env.local` ni `.env` con valores reales.
> En Vercel se cargan en: **Project → Settings → Environment Variables**.

### Emails permitidos

En ECOS el código original solo acepta **un** email (`VITE_ALLOWED_EMAIL`).
Para permitir varios, usá la variable `VITE_ALLOWED_EMAILS` separada por coma y
reemplazá la validación del login por esta:

```js
// antes (ecos actual):
// if (email === APP_CONFIG.ALLOWED_EMAIL) { ... }

// nuevo (multiemail):
const allowed = (import.meta.env.VITE_ALLOWED_EMAILS || 'gauf10@gmail.com')
  .split(',').map(e => e.trim());
if (allowed.includes(email)) {
  localStorage.setItem('ecos_session', 'authenticated');
  localStorage.setItem('ecos_user_email', email);
  localStorage.setItem('ecos_user_name', payload?.name || email);
  onLogin();
} else {
  setError('Acceso denegado. Solo permitido para gauf10@gmail.com y yamischindler@gmail.com');
}
```

## 4. config.js

```js
const APP_CONFIG = {
  APP_NAME: "Claras",
  VERSION: "1.0.0",
  GOOGLE_CLIENT_ID: import.meta.env.VITE_GOOGLE_CLIENT_ID || "",
  ALLOWED_EMAILS: import.meta.env.VITE_ALLOWED_EMAILS || "gauf10@gmail.com,yamischindler@gmail.com",
  APP_PASSWORD: import.meta.env.VITE_APP_PASSWORD || "",
};
export default APP_CONFIG;
```

## 5. Cómo funciona (resumen del flujo)

- **Google**: carga el script `https://accounts.google.com/gsi/client`, inicializa
  `google.accounts.id.initialize` con tu Client ID, decodifica el JWT y valida el email
  contra la lista permitida.
- **Contraseña**: campo de texto que compara contra `VITE_APP_PASSWORD` (fallback si
  Google no está configurado). Si `VITE_APP_PASSWORD` está vacío, no habilites el botón.
- **Sesión**: en `localStorage` (`ecos_session = 'authenticated'`). Otras claves usadas:
  `ecos_user_email`, `ecos_user_name`.

## 6. Deploy en Vercel (claras.gaufgang.com)

1. Creá el proyecto en Vercel apuntando al repo.
2. Dominio: agregá `claras.gaufgang.com` (Project → Settings → Domains).
3. Cargá las 3 variables de entorno del paso 3 en Vercel.
4. Deploy. El login queda listo para `gauf10@gmail.com` y `yamischindler@gmail.com`.

## Checklist rápida

- [ ] Client ID creado en Google Cloud Console
- [ ] Origin `https://claras.gaufgang.com` agregado en la credencial
- [ ] `VITE_GOOGLE_CLIENT_ID` configurado (local y Vercel)
- [ ] `VITE_ALLOWED_EMAILS=gauf10@gmail.com,yamischindler@gmail.com`
- [ ] `VITE_APP_PASSWORD` configurada
- [ ] Validación de email por lista (código de la sección 3)
- [ ] Dominio `claras.gaufgang.com` conectado en Vercel
