# Roadmap: de prototipo JavaScript a Python + Django

## Objetivo final

Una aplicación financiera privada, mobile-first y compartida por dos usuarios, donde ambos puedan consultar los datos del otro desde sus propios dispositivos.

## Orden recomendado de aprendizaje y construcción

| Orden | Aprender | Construir |
|---|---|---|
| 1 | Python básico, funciones, listas, diccionarios | Ejercicios de cálculos financieros |
| 2 | Módulos, excepciones, POO, fechas | Lógica de movimientos y balances |
| 3 | SQL, claves primarias/foráneas, relaciones | Esquema de base de datos |
| 4 | HTTP, JSON, Git y entornos virtuales | Proyecto Django inicial |
| 5 | Django: modelos, vistas, URLs, formularios, admin | CRUD de movimientos |
| 6 | Autenticación y autorización | Dos cuentas y espacio compartido |
| 7 | Django REST Framework | API consumida por el frontend |
| 8 | Pruebas automatizadas | Pruebas de cálculos y permisos |
| 9 | openpyxl y generación de PDF | Exportaciones |
| 10 | Despliegue, PostgreSQL, variables de entorno | Aplicación publicada |
| 11 | OAuth y Google Drive API | Exportaciones y backups en Drive |

## Hitos funcionales

### Hito A — Finanzas individuales
Ingresos, gastos fijos, gastos ocasionales, objetivos, aportes e historial.

### Hito B — Finanzas compartidas
Registro de dos usuarios, invitación al espacio, permisos de lectura compartida y edición controlada.

### Hito C — Sincronización
Ambos celulares consultan la misma base de datos. Los cambios aparecen al actualizar o consultar nuevamente.

### Hito D — Informes
Exportación por mes, rango de fechas, usuario y espacio.

### Hito E — Respaldo
Copias de seguridad, restauración y, opcionalmente, Google Drive.

## Reglas que no deben perderse

1. Un aporte pertenece a un objetivo y se suma al acumulado histórico.
2. Cambiar el mes seleccionado no modifica registros anteriores.
3. Un gasto pendiente sigue siendo un gasto registrado, pero se distingue de uno pagado.
4. Los datos de cada espacio deben filtrarse y protegerse en el servidor.
5. El frontend nunca decide por sí solo si un usuario tiene permiso.
6. No incluir secretos, claves ni credenciales en el repositorio público.

## Stack final sugerido

- Python 3
- Django
- Django REST Framework
- PostgreSQL
- HTML/CSS/JavaScript para conservar la interfaz
- openpyxl para Excel
- Google Drive API (OAuth) para integración opcional
- GitHub para versionado; el backend se desplegará en un servicio que ejecute Python.
