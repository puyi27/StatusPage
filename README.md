# 🌌 PulseHub Telemetry — Global Status Page

PulseHub es una plataforma premium de monitoreo y telemetría en tiempo real diseñada para supervisar el estado, la disponibilidad y el rendimiento (latencia) de servicios y APIs distribuidas. Cuenta con una interfaz moderna con micro-animaciones fluidas, modos oscuro/claro integrados y sincronización automática.

---

## ✨ Características Principales

* 📡 **Monitoreo en Tiempo Real**: Sincronización automática de estado y latencia de todos los nodos cada 30 segundos con opción de recarga manual instántanea.
* 📊 **Métricas Globales de Sistema**: Panel visual inteligente con indicadores de porcentaje de confiabilidad del sistema, nodos operativos actuales y latencia promedio total.
* 🎨 **Interfaz Ultra Premium**: Diseño moderno con efectos de glassmorphism, gradientes vibrantes y transiciones fluidas optimizadas tanto en modo oscuro como en modo claro.
* 🛠️ **CRUD de Nodos de Telemetría**: Interfaz interactiva completa para agregar nuevos monitores, editar parámetros existentes, descargar registros detallados y eliminar (purgar) nodos del sistema.
* 💾 **Persistencia Robusta**: Integración completa con PostgreSQL (Neon DB) gestionado a través de **Drizzle ORM** para una arquitectura de base de datos eficiente y veloz.
* 📑 **Exportación de Datos**: Descarga los datos históricos y registros de telemetría de tus nodos directamente a formato JSON.

---

## 🛠️ Stack Tecnológico

* **Framework**: [Next.js 16 (App Router)](https://nextjs.org/)
* **Lenguaje**: [TypeScript](https://www.typescriptlang.org/)
* **Estilos**: [TailwindCSS v4](https://tailwindcss.com/) & [Framer Motion](https://www.framer.com/motion/) (para animaciones fluidas)
* **Iconos y Notificaciones**: [Lucide React](https://lucide.dev/) & [React Hot Toast](https://react-hot-toast.com/)
* **Base de Datos**: [PostgreSQL (Neon DB)](https://neon.tech/)
* **ORM**: [Drizzle ORM](https://orm.drizzle.team/) & [Drizzle Kit](https://orm.drizzle.team/kit-docs/overview)

---

## 🚀 Comenzando

### Requisitos Previos

Asegúrate de tener instalado [Node.js](https://nodejs.org/) (versión 18 o superior) y una instancia activa de PostgreSQL (como Neon).

### 1. Clonar el repositorio y entrar al proyecto

```bash
cd mi-status-page
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar Variables de Entorno (`.env`)

Crea un archivo `.env` en la raíz de la carpeta `mi-status-page` con tus credenciales:

```env
DATABASE_URL="tu-url-de-conexion-a-postgres-de-neon"
SEARCH_API="tu-clave-api-de-busqueda"
```

### 4. Ejecutar Migraciones de Base de Datos

Sincroniza el esquema de tu base de datos con Drizzle ORM:

```bash
# Generar migraciones
npx drizzle-kit generate

# Empujar cambios a la base de datos
npx drizzle-kit push
```

### 5. Iniciar Servidor de Desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador para interactuar con tu panel de telemetría.

---

## 🌎 Despliegue

La forma más rápida y recomendada de desplegar tu panel de telemetría es usar **Vercel**:

1. Sube tu código a GitHub.
2. Importa el proyecto `StatusPage` en Vercel, seleccionando `mi-status-page` como directorio raíz.
3. Configura tus variables de entorno (`DATABASE_URL` y `SEARCH_API`) en los ajustes de Vercel.
4. ¡Listo! Vercel desplegará y actualizará tu producción con cada `git push`.

