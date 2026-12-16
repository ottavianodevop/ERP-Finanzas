# Finanzas personales

Prototipo mobile-first para registrar ingresos, gastos fijos, gastos ocasionales y objetivos de ahorro.

## Ejecutar

1. Descargá o cloná el repositorio.
2. Abrí `index.html` en un navegador moderno.
3. Para publicarlo, subí los archivos a un repositorio GitHub y activá **Settings → Pages → Deploy from a branch → main / root**.

No requiere un servidor para la versión prototipo. La exportación `.xlsx` usa SheetJS desde CDN; si no hay conexión, se ofrece una alternativa CSV compatible con Excel.

## Estructura del repositorio

```text
/
├── index.html
├── README.md
├── data/
│   └── estructura.json
└── assets/
    ├── css/
    │   └── styles.css
    └── js/
        └── app.js
```

`data/estructura.json` documenta la estructura de los datos y sirve como referencia para copias de seguridad e integración futura con un backend. El navegador no escribe directamente en ese archivo: los registros actuales se guardan en `localStorage` y se pueden exportar/restaurar desde la aplicación.

## Funcionalidades

- Selector de mes.
- Resumen de ingresos, gastos, aportes y balance.
- Registro, edición y eliminación de ingresos y gastos fijos/ocasionales.
- Objetivos de ahorro con motivo, meta y fecha objetivo.
- Aportes acumulativos a objetivos, conservados entre meses.
- Historial mensual.
- Exportación Excel y generación de PDF mediante imprimir → Guardar como PDF.
- Copia de seguridad y restauración JSON.
- Diseño adaptable a celular y escritorio.

## Limitación importante

Los datos se guardan en `localStorage` del navegador. No se sincronizan entre dispositivos ni entre dos personas. GitHub Pages aloja archivos estáticos y no proporciona una base de datos ni autenticación. No cargues información financiera sensible ni uses este prototipo como única copia de tus registros.

## Roadmap de migración a Python + Django

### Etapa 1 — Fundamentos y diseño de datos
- Aprender Python: tipos, estructuras, funciones, módulos, excepciones, archivos y POO.
- Aprender SQL y modelado relacional.
- Definir entidades: Usuario, Grupo/espacio compartido, Categoría, Movimiento, ObjetivoAhorro y Aporte.
- Definir reglas: movimientos pertenecen a un usuario y espacio; aportes se acumulan; los meses se calculan a partir de la fecha.

### Etapa 2 — Backend Django
- Crear proyecto Django y aplicaciones `accounts`, `finance` y `reports`.
- Configurar PostgreSQL (SQLite solo para desarrollo inicial).
- Crear modelos, migraciones, validaciones y administración Django.
- Implementar autenticación, perfiles y recuperación de contraseña.
- Implementar permisos: cada integrante puede consultar el espacio compartido; definir por separado quién puede crear, editar o borrar registros.

### Etapa 3 — API
- Incorporar Django REST Framework.
- Endpoints para ingresos, gastos fijos, gastos ocasionales, objetivos y aportes.
- Filtros por usuario, espacio, categoría y período.
- Validaciones de importes, fechas y pertenencia de cada registro.
- Pruebas automáticas de permisos y cálculos.

### Etapa 4 — Frontend conectado
- Reemplazar el almacenamiento local como fuente principal por la API.
- Mantener el diseño mobile-first y los componentes visuales.
- Manejar sesión, errores, estados de carga y sincronización.
- Si se desea, conservar caché local limitada; el servidor será la fuente de verdad.

### Etapa 5 — Informes y Google Drive
- Generar Excel desde el servidor con `openpyxl`.
- Generar PDF con una plantilla HTML y conversión controlada.
- Integrar Google Drive API mediante OAuth, con consentimiento de cada usuario.
- Guardar exportaciones y copias de respaldo en una carpeta compartida.
- No guardar tokens ni credenciales en el frontend ni en GitHub.

### Etapa 6 — Publicación y mantenimiento
- Desplegar Django en un hosting con HTTPS y PostgreSQL.
- Configurar variables de entorno, secretos, copias de seguridad y logs.
- Configurar dominio, CORS/CSRF y política de cookies.
- Probar restauración de backups, permisos y acceso desde ambos celulares.

## Modelo de datos sugerido

- `User`: cuenta individual.
- `FinanceSpace`: espacio financiero compartido.
- `Membership`: usuario, espacio y rol.
- `Category`: categoría de gastos.
- `Transaction`: tipo (`income`, `fixed`, `casual`), concepto, categoría, importe, fecha y estado.
- `SavingsGoal`: nombre, motivo, meta y fecha objetivo.
- `SavingsContribution`: objetivo, importe y fecha.

## Decisión de arquitectura

GitHub Pages sirve para el prototipo estático, no para sincronizar datos privados entre personas. La sincronización real empieza cuando exista un backend con base de datos y autenticación. El código JavaScript actual sirve como prototipo de interacción y especificación funcional; la lógica de negocio deberá validarse y reimplementarse en Django, no confiarse al navegador.
