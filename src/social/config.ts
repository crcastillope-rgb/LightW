declare const __SERVER__: ServerConfig;
export interface ServerConfig { url: string; key: string }
/** Servidor de la comunidad: sale de `servidor/publico.json` al construir. La llave pública solo sirve con las reglas de
    `servidor/esquema.sql`, así que puede estar en el repositorio. Sin ese archivo, la pestaña Comunidad no aparece. */
export const SERVER: ServerConfig = typeof __SERVER__ === 'undefined' ? { url: '', key: '' } : __SERVER__;
/** Las cuentas no llevan correo: por dentro se arma una dirección que no recibe mensajes. */
export const MAIL = 'lightw.crcastillope-rgb.github.io';
