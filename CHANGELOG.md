# Changelog

Todos los cambios relevantes de NowNotes (antes «Apunta») se documentan aquí. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [versionado semántico](https://semver.org/lang/es/).

## [2.2.1] - 2026-12-23

Incluye también todos los cambios de 2.2.0, que no se publicó por separado: importar dos veces ya no duplica y siempre se conservan las 7 copias diarias ([detalle](https://github.com/ComarcaDev/nownotes/blob/main/CHANGELOG.md)).

### Corregido
- **«Reunión a las 8 de la mañana» se guarda a las 8:00.** Antes ganaba «de la mañana» y quedaba a las 9:00. También entiende «a las 8 de la noche» y «esta noche a las 9».
- **El título ya no pierde letras** al escribir la fecha seguida de una coma: «llamar a Pepe por la mañana, comprar pan» quedaba como «llamar a Pepe prar pan».
- **Marcar como hecha una tarea que se repite, después de que suene su aviso, ya no se salta una repetición**, tampoco si la pospusiste.
- **Un aviso que se repite ya no suena dos veces** si tenías la nota abierta en el editor cuando sonó y luego seguiste escribiendo.
- La copia diaria se escribe con un nombre provisional: si se corta la luz a medias, no queda una copia rota dada por buena.
- **Buscar «50%» o «mi_archivo» encuentra justo eso**: `%` y `_` se buscan como texto (antes funcionaban como comodines y aparecían resultados de más).
- **Actualizar es más seguro**: cada paso de actualización de la base de datos se guarda entero o no se guarda. Si la app se cerraba justo en ese momento, el siguiente arranque podía fallar con «duplicate column».
- **Guardar una tarea con sus etiquetas, disparar los avisos, restaurar de la papelera, borrar una lista y reordenar** se guardan de una vez (todo o nada).
- **Exportar** escribe primero en un archivo temporal y luego lo renombra: si falla a medias, la copia que ya tenías en esa ruta queda intacta.
- **Importar** acepta archivos guardados con BOM (p. ej. desde el Bloc de notas) y rechaza archivos de más de 200 MB con un mensaje claro.

### Seguridad
- La app solo lee del disco, por su cuenta, la imagen de fondo guardada (hasta 15 MB) y el sonido propio elegido en Ajustes (hasta 50 MB). Antes ese comando aceptaba cualquier ruta.

### Interno
- Dependabot avisa cada semana de parches y versiones menores (Cargo, npm y GitHub Actions). Las versiones mayores, `rusqlite`/`libsqlite3-sys` y las menores de Tauri se revisan a mano.

## [2.2.0] - 2026-12-17

### Corregido
- **Importar el mismo archivo dos veces ya no duplica las notas y tareas.** Los elementos que ya existen (también en la papelera) o que vienen repetidos se omiten, y el mensaje indica cuántos se importaron y cuántos ya estaban.
- **Las copias «antes de restaurar» ya no ocupan el sitio de las diarias**: se conservan siempre las 7 copias diarias y, aparte, las 3 últimas «antes de restaurar».
- **Datos de una versión más nueva:** NowNotes no abre ni restaura una base de datos o copia creada por una versión posterior, ni importa una exportación de un formato más nuevo. Lo explica con un mensaje claro y no modifica nada (antes podía arrancar con un esquema que no conocía).

### Seguridad
- Dependencias actualizadas: `serde_json` 1.0.157 y `url` 2.5.9 (avisos RUSTSEC-2026-0649, -0650, -0659 y -0592) y, solo para desarrollo, `vitest` 4.1.12 (avisos de `tinypool` y `@vitest/mocker`).

### Interno
- La Release se compila y publica en GitHub Actions al subir la etiqueta de la versión (`release.yml`), con `SHA256SUMS.txt`.
- CI: acciones actualizadas y las ejecuciones de `main` ya no se cancelan.

## [2.1.2] - 2026-11-19

### Cambiado
- El proyecto pasa a la cuenta de GitHub **ComarcaDev** (antes «hujeanpaes»). La comprobación de versiones nuevas, los enlaces y los créditos usan el nombre nuevo. Tus datos y la instalación no cambian.

## [2.1.1] - 2026-11-19

### Añadido
- **Restablecer cada opción**: en Ajustes, las opciones que no tienen su valor original muestran un pequeño ↺ junto a su nombre (apariencia, sonido, volumen, notificación, opciones generales y cada atajo).
- **Restablecer por sección**: Apariencia, Recordatorios, General y Atajos tienen su botón, que solo aparece si hay algo cambiado.
- **Restablecer todo** al final de Ajustes, con un aviso de confirmación (Sí / No). No afecta a tareas, notas, listas ni copias.
- Todos los restablecimientos muestran **«Deshacer»** para volver a como estaba.

### Cambiado
- Restablecer la apariencia ya no borra la imagen de fondo guardada (solo vuelve a Mica), para poder deshacerlo. Para quitarla sigue estando el botón de la papelera.

## [2.1.0] - 2026-11-19

### Añadido
- **Color e icono para cada lista**: clic en el punto de la lista (o clic derecho sobre ella) abre una paleta de 12 colores más uno personalizado, y 25 iconos según la actividad (trabajo, oficina, estudio, cocina, compras, viaje, salud…), con buscador. El icono aparece en la barra lateral, el menú «Mover a» y las filas.
- **Apariencia personalizable** (Ajustes → Apariencia), con vista previa en vivo:
  - Tema oscuro, claro o del sistema.
  - Color de acento (10 colores o uno propio); el texto sobre el acento se ajusta solo para leerse bien.
  - Tono de paneles y tarjetas: neutro, frío, cálido o del acento.
  - Fondo Mica, de color (con aviso si contrasta poco con el texto) o **imagen propia**: se adapta a la ventana en ambos modos, con enfoque, atenuado, desenfoque y opacidad de los paneles. Se recomienda 1920 × 1080 o mayor; avisa si la imagen es pequeña.
  - «Restablecer» vuelve a la apariencia original.

## [2.0.2] - 2026-11-19

### Corregido
- **El contador de «Hoy» incluye las notas de hoy**: ahora coincide con lo que muestra la vista (antes solo contaba tareas). Al pasar el ratón se ve el desglose, por ejemplo «1 tarea · 1 nota».
- El tooltip de la bandeja también lo indica: «1 tarea y 1 nota para hoy».

## [2.0.1] - 2026-11-19

### Cambiado
- **Logo**: vuelve el diseño anterior (tarjeta con ✓), ahora con un discreto punto ámbar «ahora» en la esquina.

### Corregido
- Los errores al guardar ya no pasan desapercibidos: se muestra un aviso.
- Guardados rápidos seguidos en el editor ya no pueden pisarse entre sí.
- «Vaciar completadas» decía que se borraban; en realidad pasan a la papelera.
- Cancelar «Archivo propio…» en Ajustes deja el sonido que había.
- Los mensajes de Ajustes se limpian al hacer otra acción.
- `Esc` en el menú de recordatorio ya no cierra también el editor.
- Si la base de datos no se puede abrir al arrancar, se muestra un mensaje en lugar de cerrarse sin avisar.

### Mejorado
- Registro de errores en `nownotes.log` (carpeta de datos, con rotación).
- Accesibilidad: etiquetas en botones de icono y campos, menús con roles, diálogo de Ajustes modal con el foco dentro.
- Seguridad: permisos separados para las ventanas emergentes y CSP más estricta.
- Limpieza interna: código duplicado unificado, iconos y archivos sin uso eliminados, más tests.

## [2.0.0] - 2026-11-19

### Cambiado
- **Nuevo nombre: NowNotes** (antes «Apunta»), con logo «NN». El nombre funciona igual en español e inglés, de cara a la versión multilingüe.
- La app se instala como «NowNotes» (identificador nuevo). Los datos de «Apunta» se trasladan solos al abrirla, también el inicio con Windows.
- El orden de Tareas, Notas y Listas respeta el orden manual (los elementos nuevos aparecen arriba).

### Añadido
- **Fechas en lenguaje natural** (español e inglés) en la barra de creación y en la captura rápida: «mañana 18:00», «el lunes a las 9», «en 2 horas», «25/12», «tomorrow at 3pm»… Un chip muestra lo detectado y se puede descartar.
- **Atajos configurables** en Ajustes: los globales (captura rápida y el nuevo **mostrar/ocultar**, `Ctrl+Alt+A`) y los de la app. Avisa de conflictos internos y de combinaciones que ya usa Windows u otra aplicación.
- **Casillas clicables**: las listas `- [ ]` de una nota se marcan con un clic en la vista previa o en la tarjeta.
- **Arrastrar para reordenar** en Tareas, Notas y Listas, con el asa ⋮⋮.
- **Copias de seguridad automáticas** diarias (se guardan las últimas 7), con restauración y «Abrir carpeta» en Ajustes. Antes de restaurar se guarda una copia del estado actual.
- **Bandeja**: el tooltip muestra las tareas pendientes de hoy y el menú incluye «Nueva nota o tarea».
- **Aviso de versiones nuevas** (una vez al día, consultando GitHub; se puede desactivar).

### Mejorado
- Carga diferida de Ajustes, menú contextual y papelera: menos JavaScript al arrancar.
- Nuevos tests: migración de datos, orden manual, copias de seguridad y analizador de fechas (Vitest, también en CI).

## [1.2.0] - 2026-11-18

### Añadido
- **Tarea o nota en «Hoy»**: la barra de creación de Hoy tiene un selector Tarea/Nota (solo iconos en modo compacto, con `Tab` para alternar). Tarea viene por defecto y, si eliges Nota, se recuerda también tras reiniciar.
- **«Notas de hoy»**: la vista Hoy muestra, debajo de las tareas, las notas creadas hoy.
- **Buscador en modo compacto**: un icono de lupa (o `Ctrl+F`) cambia las pestañas por un campo de búsqueda; `Esc` lo cierra.

### Cambiado
- En modo compacto y ventana estrecha, solo la pestaña activa muestra su nombre; las demás muestran icono y contador.
- En modo compacto, crear una nota ya no abre el editor, para que la captura siga siendo rápida.

## [1.1.0] - 2026-11-18

### Añadido
- **Papelera**: lo que eliminas se guarda 10 días, con opciones para restaurar o eliminar para siempre y «Vaciar papelera». Pasado ese plazo se borra solo. «Deshacer» recupera el mismo elemento.
- **Anclar la ventana** encima de todas las demás (`Ctrl+P`), en modo completo y en modo mínimo.
- **Modo mínimo** (`Ctrl+M`): ventana compacta tipo widget con pestañas Hoy, Tareas y Notas, creación rápida y editor a pantalla completa. Cada modo recuerda su tamaño.
- **Tema claro y oscuro** con un solo icono de sol o luna (`Ctrl+Mayús+L`).
- La app recuerda al reiniciar el modo, el tamaño, el anclado y el tema.

### Cambiado
- El tema oscuro pasa a ser el predeterminado y el selector de tema sale de Ajustes.
- «Vaciar completadas» mueve los elementos a la papelera en lugar de borrarlos.
- La base de datos se migra automáticamente (esquema v2) sin perder datos.

### Corregido
- Con poca altura de ventana, el título del editor podía quedar oculto.

## [1.0.0] - 2026-11-18

Primera versión estable.

### Notas y tareas
- **Tareas**: se marcan como hechas, tienen fecha y recordatorio, y aparecen en *Hoy* y *Próximas*.
- **Notas**: texto con formato Markdown ligero (negrita, cursiva, listas, casillas, enlaces), mostradas como tarjetas.
- Vistas Hoy (con sección de vencidas), Próximas (agrupadas por día), Tareas, Notas y Completadas (con «Vaciar completadas»).
- Listas con color y etiquetas. Búsqueda en títulos y contenido.
- Fijar arriba, mover entre listas y convertir entre nota y tarea.

### Captura rápida
- Atajo global configurable (por defecto `Ctrl+Alt+N`) que abre una ventanita flotante desde cualquier programa.
- Barra de creación con botón «Añadir ↵» y chips de fecha y recordatorio.

### Recordatorios
- Aviso con fecha y hora, con notificación de Windows y ventana de aviso con sonido.
- Repetición diaria, días laborables, semanal, mensual y anual.
- Posponer 5 min, 1 h o hasta mañana. Los avisos perdidos con el PC apagado se muestran al arrancar.
- Sonidos incluidos o un archivo propio, con volumen ajustable.

### Experiencia
- Diseño estilo Windows 11 con efecto Mica y tema claro u oscuro según el sistema o elegido a mano.
- «Deshacer» al completar o eliminar, menú contextual, acciones al pasar el ratón y atajos de teclado.
- Barra lateral adaptable al ancho de la ventana.
- Se queda en la bandeja del sistema al cerrar y puede iniciarse con Windows.
- Exportar e importar los datos en JSON.

### Distribución
- Instalador NSIS para el usuario actual (sin permisos de administrador) y versión portable en .zip, que guarda los datos junto al ejecutable.

[2.2.1]: https://github.com/ComarcaDev/nownotes/releases/tag/v2.2.1
[2.2.0]: https://github.com/ComarcaDev/nownotes/releases/tag/v2.2.0
[2.1.2]: https://github.com/ComarcaDev/nownotes/releases/tag/v2.1.2
[2.1.1]: https://github.com/ComarcaDev/nownotes/releases/tag/v2.1.1
[2.1.0]: https://github.com/ComarcaDev/nownotes/releases/tag/v2.1.0
[2.0.2]: https://github.com/ComarcaDev/nownotes/releases/tag/v2.0.2
[2.0.1]: https://github.com/ComarcaDev/nownotes/releases/tag/v2.0.1
[2.0.0]: https://github.com/ComarcaDev/nownotes/releases/tag/v2.0.0
[1.2.0]: https://github.com/ComarcaDev/nownotes/releases/tag/v1.2.0
[1.1.0]: https://github.com/ComarcaDev/nownotes/releases/tag/v1.1.0
[1.0.0]: https://github.com/ComarcaDev/nownotes/releases/tag/v1.0.0
