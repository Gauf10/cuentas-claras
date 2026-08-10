const APP_CONFIG = {
  APP_NAME: "Cuentas Claras",
  APP_SUBTITLE: "Gastos Familiares",
  VERSION: "1.0.0",
  GOOGLE_CLIENT_ID: import.meta.env.VITE_GOOGLE_CLIENT_ID || "",
  ALLOWED_EMAILS: import.meta.env.VITE_ALLOWED_EMAILS || "",
  APP_PASSWORD: import.meta.env.VITE_APP_PASSWORD || "",
};

export default APP_CONFIG;
