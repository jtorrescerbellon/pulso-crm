# SFMC Command Center

[SFMC Command Center](https://jtorrescerbellon.github.io/pulso-crm/?v=real3). La aplicación abre con la clave del panel. Solo muestra resultados después de una consulta válida al Worker de Chile. La sesión y las métricas se descartan al recargar. La bitácora se guarda en el navegador del dispositivo.

## Servidor de lectura alternativo en Python

GitHub Pages solo publica archivos estáticos. El archivo api/server.py es código fuente público. No agregar claves, archivos .env ni resultados al repositorio. Alojar ese archivo en un servidor autorizado con HTTPS y límites de solicitudes. Para un uso individual, ejecutar desde api con Python 3.11+ y base de zonas horarias instalada.

    python -m pip install gunicorn
    gunicorn --workers 1 --threads 4 --timeout 45 --bind 127.0.0.1:8000 server:application

Exponer solo GET y OPTIONS de /resumen mediante el proxy HTTPS. Mantener una instancia para compartir caché. Usar secretos del entorno para configurar las siguientes variables.

| Variable | Uso |
|---|---|
| PANEL_ORIGIN | https://jtorrescerbellon.github.io sin barra final. Para producción, preferir un dominio exclusivo de la organización |
| PANEL_KEY | Clave independiente del panel. Generar con python -c "import secrets; print(secrets.token_urlsafe(32))" y guardar en un gestor privado |
| SFMC_SUBDOMAIN | Solo el prefijo antes de .auth.marketingcloudapis.com de la Authentication Base URI |
| SFMC_CLIENT_ID y SFMC_CLIENT_SECRET | Installed Package de tipo Server-to-Server, solo en servidor |
| SFMC_MID | MID de la BU autorizada |
| SFMC_COUNTRY y SFMC_BU | País y nombre de la BU para el modo Send |
| SFMC_DE_KEY | Opcional. External Key de la DE consolidada. Reemplaza la lectura Send |
| CACHE_SECONDS | 1800 por defecto. Se renueva a pedido, sin tareas programadas |

La versión publicada usa el Worker de Chile. Para una instalación independiente, cambia panelEndpoint en app.js y autoriza el origen en el servidor. Nunca ingreses secretos de Salesforce en el navegador.

## Modos de consulta

1. Sin DE, usa OAuth y SOAP Retrieve sobre Send de una BU para los últimos 61 días. Verificar permisos de lectura de tracking y envíos, disponibilidad de campos y cobertura de triggered sends frente a Tracking. Los datos se atribuyen a la fecha del envío. No interpretar ausencia de registros como cero. Comparar un JobID conocido antes de usar para decisiones. Bloqueos, contactos y política requieren la fuente consolidada.
2. Con DE, otorgar lectura de Data Extensions. Preparar en Automation Studio una DE de resúmenes con ventana móvil, por ejemplo 90 días. Usar actualización por clave y conservar fuera del panel el detalle personal. Sin consultas a Snowflake desde la app. Si existe un agregado anterior, reutilizarlo. No mezclar totales globales con filas de detalle.

Usar estos campos exactos en la DE. Las columnas numéricas sin información deben quedar nulas.

- date (Text YYYY-MM-DD), country, bu, channel y job forman la clave. Identificar cada envío con job único dentro de fecha y segmento. Para la fila de contactos usar job vacío o nulo y una clave técnica separada en la DE. name contiene el nombre de la campaña.
- Una fila por campaña con sent, bounce, blocked, opens, clicks y unsub. Bloqueos incluidos en rebotes. Aperturas y clics únicos por envío. Para WhatsApp usar métricas equivalentes solo cuando estén disponibles. Evitar cruzar eventos en bruto que multipliquen conteos.
- Una fila diaria de contactos por segmento principal excluyente con contacts, added, removed, valid, checked y over. Partir de una foto de All Contacts deduplicada por ContactKey y el registro efectivo de altas y eliminaciones. No inferir bajas por variación neta. valid cuenta registros que pasan las reglas acordadas. Para checked contar personas con uno o más emails comerciales desde D-6 hasta D inclusive. Para over contar las que recibieron más de tres, consolidando BU antes de asignar segmento. Excluir transaccionales y otros canales.
- Para incorporar Salesforce CRM, llevar sus indicadores consolidados a esta fuente. No hay sesión de Sales Cloud incluida.

El servidor rechaza duplicados contradictorios y devuelve 502 ante errores de origen. Un 401 indica clave incorrecta y un 403 indica origen o ruta incorrectos. Validar cobertura diaria y zona horaria antes de comparar. Los umbrales de rebotes superiores al 2 % y calidad inferior al 97 % son ejemplos editables en app.js.
