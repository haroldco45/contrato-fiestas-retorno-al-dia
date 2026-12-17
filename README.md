# Contrato Fiestas del Retorno al Día · CPS-463-2026

App ciudadana (PWA) de **Vibras Positivas HM** para hacer control ciudadano al contrato CPS-463-2026 de la Alcaldía de Caucasia (Fiestas del Retorno 2026, $1.047.391.920, contratación directa).

- Datos en vivo de SECOP II (datos abiertos) al abrir la app.
- Robot de GitHub Actions cada 30 minutos (`robot/actualizar.mjs`): SECOP y noticias. Sus commits llevan `[skip netlify]`.
- La app lee los datos del robot desde raw.githubusercontent.com, con respaldo a `/data`.
- Derecho de petición para enviar de una vez a todas las entidades.

https://contrato-fiestas-retorno-al-dia.netlify.app
