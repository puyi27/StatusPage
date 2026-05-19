# PulseHub - Uptime Telemetry Hub API Reference

Bienvenido a la especificación técnica de la API de **PulseHub Global Telemetry Hub**. Este documento sirve como guía técnica y de arquitectura para desarrolladores e ingenieros de DevOps encargados de integrar, mantener o consumir los servicios de telemetría de red.

La API está construida sobre **Next.js (App Router)** y utiliza **Drizzle ORM** para interactuar con una base de datos PostgreSQL enriquecida con **TimescaleDB** para almacenar de forma eficiente las series temporales de métricas de red.

---

## 🏛️ Resumen de la Arquitectura

El sistema de telemetría consta de cuatro pilares de software:
1. **Motor de Reglas y Chequeos Centralizado (`lib/monitor.ts`)**: Encargado de realizar las peticiones HTTP externas, medir latencias reales con precisión de microsegundos (`performance.now()`) y aplicar validaciones avanzadas sobre las respuestas.
2. **Capa de Validación Rigurosa (`lib/validation.ts`)**: Validador interno sin dependencias que bloquea datos inválidos o incompletos a nivel de API (evitando errores silenciosos de base de datos).
3. **Ingesta de Series Temporales (Base de Datos)**: Tablas optimizadas para registrar el historial de logs (`service_logs`) con soporte para vistas agregadas en Tiempo Real (`latency_buckets_1m`) gestionadas por TimescaleDB.
4. **Proxy de Pruebas y Simuladores**: APIs de diagnóstico para omitir restricciones CORS del navegador y simular cargas del sistema o inestabilidades de red (`/api/test-api`).

---

## 📋 Catálogo de Endpoints

### 1. Gestión de Nodos de Servicio (`/api/services`)

Controlador CRUD principal para registrar y configurar los nodos HTTP monitoreados de la infraestructura.

#### A. Obtener todos los servicios
*   **Método**: `GET`
*   **Descripción**: Retorna la lista de todos los servicios registrados. Para cada servicio, inyecta un sub-arreglo `logs` con las **últimas 50 mediciones históricas** ordenadas cronológicamente. Esto permite al dashboard renderizar minicharts de tendencia de latencia (*sparklines*) de forma instantánea.
*   **Códigos de Estado**:
    *   `200 OK`: Éxito.
    *   `500 Internal Server Error`: Fallo de conexión o consulta de base de datos.
*   **Ejemplo de Respuesta**:
    ```json
    [
      {
        "id": 1,
        "name": "Payments Gateway API",
        "url": "https://api.fae.tech/v1/payments/health",
        "isUp": true,
        "lastChecked": "2026-05-18T09:15:30.000Z",
        "headers": {
          "Authorization": "Bearer token_secret"
        },
        "validationRules": [
          { "type": "status_200" }
        ],
        "logs": [
          {
            "serviceId": 1,
            "isUp": true,
            "latencyMs": 142,
            "statusCode": 200,
            "errorMessage": null,
            "checkedAt": "2026-05-18T09:10:00.000Z"
          }
        ]
      }
    ]
    ```

#### B. Registrar un nuevo servicio
*   **Método**: `POST`
*   **Descripción**: Registra una nueva URL para ser monitoreada. El payload de entrada se valida estrictamente frente a un esquema que verifica la unicidad de las claves de cabeceras, sintaxis de reglas de validación y formato absoluto de la URL (debe iniciar con `http://` o `https://`).
*   **Payload del Request**:
    ```json
    {
      "name": "Payments Gateway API",
      "url": "https://api.fae.tech/v1/payments/health",
      "headers": {
        "Accept": "application/json"
      },
      "validationRules": [
        { "type": "status_200" },
        { "type": "json_not_empty", "path": "data" }
      ]
    }
    ```
*   **Códigos de Estado**:
    *   `201 Created`: Nodo creado y guardado con éxito.
    *   `400 Bad Request`: Payload malformado o fallas en campos de validación.
    *   `500 Internal Server Error`: Excepción de escritura en base de datos.
*   **Respuesta de Error de Validación (400)**:
    ```json
    {
      "error": "Validation Failed",
      "details": [
        {
          "field": "url",
          "message": "Service URL must be a valid absolute URL (e.g. https://api.example.com)"
        }
      ]
    }
    ```

#### C. Actualizar un servicio
*   **Método**: `PUT`
*   **Descripción**: Modifica la configuración de un nodo. Requiere que se envíe la propiedad `id` numérica dentro del cuerpo del mensaje.
*   **Payload del Request**:
    ```json
    {
      "id": 1,
      "name": "Payments Gateway API (Updated)",
      "url": "https://api.fae.tech/v2/payments/health",
      "headers": {},
      "validationRules": []
    }
    ```
*   **Códigos de Estado**:
    *   `200 OK`: Configuración actualizada.
    *   `400 Bad Request`: ID faltante o error de validación en campos modificados.
    *   `404 Not Found`: No existe ningún nodo con el ID provisto.
    *   `500 Internal Server Error`: Fallo de actualización de registro.

#### D. Eliminar un servicio
*   **Método**: `DELETE`
*   **Parámetros de Consulta**: `?id={number}`
*   **Descripción**: Elimina permanentemente el servicio de la base de datos. La base de datos tiene una relación con eliminación en cascada (`onDelete: 'cascade'`) sobre los logs históricos, por lo que toda la telemetría asociada se purga automáticamente para evitar fugas de almacenamiento.
*   **Códigos de Estado**:
    *   `200 OK`: Nodo y telemetría purgados con éxito.
    *   `400 Bad Request`: Parámetro `id` faltante o inválido.
    *   `404 Not Found`: Nodo de servicio no encontrado.

---

### 2. Ingesta de Telemetría Externa (`/api/logs`)

Este endpoint público permite a agentes externos de monitoreo (daemons locales en bash, cronjobs remotos, microservicios lambda) reportar mediciones de red directamente a la base de datos central.

*   **Método**: `POST`
*   **Descripción**: Ingiere un paquete de logs de telemetría y actualiza el estado maestro del nodo. Si el estado es `isUp = false`, el controlador inicia un **proceso asíncrono de alerta de caída** disparando notificaciones estilizadas a los webhooks de Discord integrados (configurados mediante la variable de entorno `DISCORD_WEBHOOK_URL`).
*   **Payload del Request**:
    ```json
    {
      "serviceId": 1,
      "isUp": false,
      "statusCode": 503,
      "errorMessage": "Service Unavailable - Overloaded",
      "latencyMs": 420,
      "responsePayload": {
        "status": "error",
        "reason": "Database connection exhaustion"
      }
    }
    ```
*   **Códigos de Estado**:
    *   `200 OK`: Registro guardado e ingestión completada.
    *   `400 Bad Request`: Fallo de tipo de datos de log o parámetros críticos ausentes.
    *   `404 Not Found`: El `serviceId` reportado no existe en el catálogo.

---

### 3. Ejecución de Tareas de Sondeo (`/api/cron` y `/api/cron/check`)

Endpoints optimizados para orquestar y programar chequeos en segundo plano.

#### A. Sondeo Global Asíncrono (`/api/cron`)
*   **Método**: `GET`
*   **Descripción**: Barre la totalidad de los servicios registrados en la base de datos y ejecuta **sondeos paralelos simultáneos** (`Promise.all`) utilizando el motor de reglas central. Ideal para activarse cada 1 o 5 minutos mediante Vercel Cron.

#### B. Sondeo Flexible de Canales (`/api/cron/check`)
*   **Método**: `GET`
*   **Parámetros de Consulta**: `?id={number}` (Opcional)
*   **Descripción**:
    *   **Si se proporciona `?id=X`**: Ejecuta de inmediato un chequeo bajo demanda de ese nodo individual y retorna los resultados detallados del diagnóstico en caliente.
    *   **Si se omite el parámetro**: Realiza un barrido de sondeo global a todos los nodos y devuelve un informe estructurado del estado del clúster.

---

### 4. Diagnóstico Activo de Nodos Individuales

#### A. Chequeo bajo demanda en caliente (`/api/services/[id]/ping`)
*   **Método**: `POST`
*   **Descripción**: Fuerza un testeo físico del endpoint en tiempo real desde el panel administrativo del frontend, aplicando de inmediato el motor de reglas y retornando el estado final y latencia del servicio.

#### B. Obtención de métricas consolidadas (`/api/services/[id]/metrics`)
*   **Método**: `GET`
*   **Parámetros de Consulta**: `?range={interval}` (Opcional, Ej: `1 hour`, `24 hours`, `7 days`)
*   **Descripción**: Consulta la base de datos de TimescaleDB y extrae datos agregados agrupados por minuto (bucket, latencia media, latencia mínima, latencia máxima, cantidad de chequeos exitosos y totales). El parámetro `range` está protegido a nivel regex frente a inyecciones SQL y solo acepta intervalos de tiempo PostgreSQL estructurados (`X hours`, `X days`).

---

### 5. Proxy de Peticiones y Sandbox (`/api/ping` y `/api/test-api`)

#### A. Proxy de Red Interno (`/api/ping`)
*   **Método**: `POST`
*   **Descripción**: Proxy universal para realizar peticiones HTTP seguras desde el lado del servidor, eliminando restricciones de política de origen (CORS). Admite cualquier verbo HTTP (`GET`, `POST`, `PUT`, `PATCH`), mapeo de cabeceras, cuerpos JSON e interpolación del token `{{random_word}}` para simulaciones de datos variables.

#### B. API de Pruebas de Inestabilidad (`/api/test-api`)
*   **Método**: `GET`
*   **Descripción**: Simula un nodo real del sistema con un **50% de probabilidad de fallo crítico (Status 500)** y métricas dinámicas mutables (uso de CPU, conexiones concurrentes). Ideal para verificar alertas y animaciones del dashboard.

---

## 🛠️ Motor de Reglas de Validaciones (Motor de Reglas)

Los nodos de servicio pueden configurarse con reglas JSON avanzadas para auditar que el contenido retornado sea semánticamente correcto y no contenga fallos funcionales lógicos internos (aun si el código de estado HTTP es 200).

| Regla (`type`) | Parámetro (`path`) | Descripción | Ejemplo de Falla |
| :--- | :--- | :--- | :--- |
| `status_200` | N/A | Exige que el código HTTP del servidor sea estrictamente **200**. *(No se permiten otros estados 2xx como 201 o 204).* | Retorna HTTP `202` |
| `json_contains_errors` | Opcional (Default: `"errors"`) | Analiza el objeto JSON de respuesta y falla si el campo en la ruta especificada contiene un arreglo con longitud superior a cero. | `{"errors": ["Internal timeout"]}` |
| `json_not_empty` | Opcional (Default: `"data"`) | Analiza el objeto JSON de respuesta y falla si el arreglo de la ruta especificada está vacío. | `{"data": []}` |

### Ejemplo de Configuración de Reglas
```json
[
  {
    "type": "status_200"
  },
  {
    "type": "json_contains_errors",
    "path": "response.error_list"
  },
  {
    "type": "json_not_empty",
    "path": "data.payload.items"
  }
]
```

---

## 🚦 Códigos de Estado y Respuestas de Error Estándar

El controlador de APIs utiliza un formato unificado para respuestas HTTP fallidas para garantizar que los desarrolladores y clientes puedan procesar errores fácilmente.

| Código HTTP | Causa | Estructura de Respuesta |
| :--- | :--- | :--- |
| **`400 Bad Request`** | Cuerpo JSON mal formateado o violación de reglas de esquema en `lib/validation.ts`. | `{ "error": "Validation Failed", "details": [...] }` |
| **`404 Not Found`** | ID de nodo de servicio solicitado no existe en base de datos. | `{ "error": "Service node with ID X not found" }` |
| **`500 Server Error`** | Fallas de comunicación física con PostgreSQL o excepciones internas del motor de Next.js. | `{ "error": "Explicación breve", "details": "Mensaje técnico" }` |
