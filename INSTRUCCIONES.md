# App «Apoyos»: cómo publicarla e instalarla en el iPhone

## Antes de empezar: cómo funciona

La app no se descarga de la App Store. Funciona así:

1. **En el ordenador** subes la carpeta de la app a GitHub (es gratis). GitHub le da una dirección web.
2. **En el iPhone** abres esa dirección en Safari y la añades a la pantalla de inicio. Desde ese momento se comporta como una app más.

Solo hay que hacerlo **una vez**. Tardarás unos 15 minutos.

En todo el texto, donde ponga **TU-USUARIO** escribe tu nombre de usuario de GitHub (el que usas para entrar).

---

## Parte 1. Subir la app a GitHub (en el ordenador)

Usa el Mac, con Safari o Chrome. Las pantallas de GitHub están en inglés; te indico el texto exacto de cada botón.

### Paso 1. Entra en GitHub
- Abre este enlace: **https://github.com/login**
- Escribe tu usuario (o correo) y tu contraseña y pulsa **Sign in**.

### Paso 2. Crea un «repositorio» (una carpeta en GitHub)
- Abre este enlace: **https://github.com/new**
- En **Repository name** escribe exactamente: `apoyos` (en minúsculas, sin espacios ni tildes).
- En **Description** no hace falta poner nada.
- Comprueba que está marcado **Public**. Tiene que ser público para que la publicación sea gratis. Tus registros **no** se publican: solo la «app vacía».
- **No** marques «Add a README file» ni cambies nada más.
- Baja y pulsa el botón verde **Create repository**.

### Paso 3. Sube los archivos de la app
- En la página que aparece, busca la frase «…or create a new file or **uploading an existing file**» y pulsa en **uploading an existing file**.
  (También puedes ir directamente a: **https://github.com/TU-USUARIO/apoyos/upload/main**)
- Abre el **Finder** y entra en: **Escritorio → CREACIONES CLAUDE → registro-apoyos**.
- Selecciona **todo** lo que hay dentro (pulsa ⌘ + A). Son estos 9 elementos:
  `index.html`, `app.js`, `lector.js`, `styles.css`, `manifest.json`, `sw.js`, `INSTRUCCIONES.md` y las carpetas `icons` y `lector`.
- Arrástralos con el ratón hasta el recuadro de la web que dice **Drag files here to add them to your repository**.
- Espera a que aparezca la lista de archivos debajo del recuadro. Comprueba que aparecen también los 4 iconos con la palabra `icons/` delante.
  - Si la carpeta `icons` no se ha subido, arrastra **solo la carpeta `icons`** otra vez al mismo recuadro.
- Baja hasta el final y pulsa el botón verde **Commit changes**.
- Espera unos segundos. Verás la lista de archivos de tu repositorio.

### Paso 4. Actívalo como página web (GitHub Pages)
- Abre este enlace: **https://github.com/TU-USUARIO/apoyos/settings/pages**
  (o, en tu repositorio, pulsa la pestaña **Settings** de arriba y luego **Pages** en el menú de la izquierda).
- En el apartado **Build and deployment**:
  - En **Source**, deja **Deploy from a branch**.
  - En **Branch**, pulsa donde pone **None** y elige **main**. Al lado debe quedar **/ (root)**.
  - Pulsa **Save**.
- Espera **2 o 3 minutos** y recarga la página (⌘ + R). Arriba aparecerá un recuadro con el texto **Your site is live at** y tu dirección:

  **https://TU-USUARIO.github.io/apoyos/**

- Pulsa **Visit site** para comprobarlo: debe abrirse la app con la fecha de hoy.
  - Si sale un error 404, espera otros 2 minutos y vuelve a probar. La primera vez tarda un poco.

**Apunta esa dirección**, o mándatela por correo o WhatsApp, para abrirla luego en el iPhone.

---

## Parte 2. Instalarla en el iPhone

### Paso 5. Abre la dirección en Safari
- En el iPhone, abre **Safari** (la brújula azul). **Tiene que ser Safari**: desde Chrome o desde la vista previa de WhatsApp no se puede instalar.
- Escribe en la barra de arriba **TU-USUARIO.github.io/apoyos** y pulsa **Ir**.
  - Si te la has enviado por WhatsApp o correo, mantén el dedo sobre el enlace y elige **Abrir en Safari**.

### Paso 6. Añádela a la pantalla de inicio
- Pulsa el botón **Compartir**: el cuadrado con una flecha hacia arriba, abajo en el centro o arriba a la derecha (según tu modelo, a veces está dentro del botón «···»).
- Desliza el menú hacia arriba y pulsa **Añadir a pantalla de inicio**.
  - Si no aparece, baja del todo, pulsa **Editar acciones** y añádela con el botón verde ＋.
- Si ves la opción **Abrir como app web**, déjala activada.
- Deja el nombre **Apoyos** y pulsa **Añadir** (arriba a la derecha).
- En tu pantalla de inicio aparecerá el **icono del libro**.

### Paso 7. Ábrela y compruébala
- Abre la app **desde el icono del libro**, no desde Safari. Es importante: los datos que guardas desde el icono son los de la app.
- Para comprobar que funciona sin internet: con la app abierta, sal de ella; activa el **modo avión**; vuelve a abrirla desde el icono. Debe abrirse igual. Luego quita el modo avión.

¡Listo! Ya puedes pasar a la Parte 3.

### Si algo no sale
- **«No encuentro Añadir a pantalla de inicio»**: comprueba que estás en Safari y no en otra app.
- **La página sale en blanco o con error 404**: espera unos minutos tras el Paso 4 y recarga.
- **No aparece el icono del libro sino una captura de la página**: borra el icono, recarga la página en Safari y vuelve a hacer el Paso 6.
- **Te has equivocado al subir algún archivo**: en el repositorio, pulsa **Add file → Upload files** y vuelve a arrastrar los archivos. Se sustituyen solos.

## Parte 3. Configurarla (la primera vez)

Al abrir la app por primera vez aparecen 3 pasos:

1. **Curso y centro.** Elige el curso escolar. El centro y tu nombre son opcionales: solo salen en la cabecera del informe.
2. **Tu horario de apoyos.** Elige cómo ponerlo:
   - **Con una foto o imagen:** haz una foto al horario o elige una de tu galería.
   - **Con un archivo:** PDF, Word (.docx) o Excel (.xlsx).
   - **A mano:** pon los días, la hora, el grupo y lo que trabajas habitualmente. Si das el mismo apoyo varios días a la misma hora, marca todos los días a la vez.
3. **Calendario del curso.** Escribe los trimestres, el día desde el que cuentas los apoyos y los festivos. En el curso 2026-2027, quien trabaje en la provincia de Granada puede cargarlo con un botón (calendario oficial de Primaria). Las fiestas locales hay que añadirlas a mano.

En cada apoyo puedes poner también las **iniciales del alumnado** que atiendes normalmente y **lo que se trabaja en la sesión**. Al registrar «Sí, como siempre», ambos datos salen ya escritos y puedes cambiarlos solo para ese día. Escribe siempre iniciales, nunca nombres completos.

Todo se puede cambiar después en **Ajustes**.

Si ya usabas la app en otro móvil, pulsa **Ya la usaba: restaurar una copia**.

### Consejos para leer el horario de una foto o un archivo

- El horario debe ser una tabla con los **días arriba** (lunes a viernes) y las **horas a la izquierda**.
- La app marca sola las casillas que ponen **apoyo** o **refuerzo**. Después te enseña todo lo que ha encontrado: marca o desmarca, corrige el grupo o la hora y pulsa **Añadir los marcados**.
- Haz la foto de frente, con buena luz y con la tabla entera. Un horario escrito a mano puede no leerse bien: en ese caso, ponlo a mano.
- El horario se lee en el propio móvil y no se envía a ningún sitio. La primera foto o el primer PDF necesitan internet y tardan un poco más, porque se carga el lector.

## Cada curso escolar: cambiar el horario

1. Haz una **copia de seguridad** (Ajustes → Hacer copia de seguridad).
2. Entra en **Ajustes → Curso escolar → Empezar un curso nuevo**. Cuando el curso termina, la app también te lo ofrece en la pantalla Hoy.
3. Pon el horario nuevo. Puedes empezar de cero o pulsar **Copiar el horario** del curso anterior y cambiar solo lo distinto.
4. Escribe el calendario del curso nuevo.

El curso anterior **no se borra**: en **Ajustes → Curso escolar → Ver el curso…** puedes consultarlo y sacar sus informes. Si te arrepientes a mitad de la configuración, pulsa **Cancelar y volver al curso…**.

Si el horario cambia **a mitad de curso**, no hace falta un curso nuevo: en Ajustes, quita la sesión antigua y añade la nueva. Lo ya registrado se conserva.

## Compartirla con otros docentes

- En **Ajustes → Compartir la app → Enviar el enlace de la app**, elige WhatsApp, correo, etc.
- Quien lo recibe ve en la primera pantalla cómo instalarla en su móvil y cómo configurarla.
- Cada persona tiene sus datos solo en su móvil. Nadie ve los de los demás.

## Uso diario

- Toca la tarjeta del apoyo → elige la respuesta (viene marcada «Sí, como siempre») → **Guardar**. Son dos toques.
- Si faltas o hay una actividad para todo el centro: **Marcar todo el día**.
- El número amarillo de arriba te dice cuántos apoyos te quedan **pendientes** de días anteriores.
- A final de trimestre: pestaña **Resumen** → elige trimestre → **Copiar texto** y pégalo en la hoja «Seguimiento de apoyos».
- **No hace falta guardar antes de salir.** Todo lo que guardas queda en el móvil al instante. Si cierras la app, la bloqueas o cambias de app con un apoyo a medio rellenar, se guarda solo. Si te faltaba algo obligatorio (por ejemplo, qué actividad se hizo), la próxima vez que la abras te aparecerá tal como lo dejaste para que lo termines.
- Si cierras un formulario con la ✕ después de cambiar algo, la app te pregunta si quieres guardar.

## Informe en PDF

1. Pestaña **Resumen** → elige un grupo si solo quieres ese; con «Todos» salen todos.
2. Pulsa **📄 Informe en PDF**.
3. Elige el **periodo**: un trimestre, todo el curso o **Elegir fechas**, y pon las fechas **Desde** y **Hasta**. El informe cambia al momento.
4. Pulsa **Exportar en PDF**. El móvil abre el menú de compartir: elige **Guardar en Archivos**, **Mail**, **AirDrop** o **Imprimir**.

El PDF incluye: tabla resumen de todos los grupos (programadas, realizadas, sustituciones, faltas, otras actividades, sin registrar), el porcentaje de sesiones realizadas, los días sin clase o sin apoyos del periodo y, para cada grupo en su propia página, el horario, todas las sesiones una a una con su resultado y detalle, y la lista de contenidos trabajados. El nombre del centro (y el tuyo, si quieres) se cambia en **Ajustes → Datos para el informe**.

## Copia de seguridad (importante)

- En **Ajustes → Hacer copia de seguridad**, el iPhone te dejará guardar un archivo `.json`: elige **Guardar en Archivos** (mejor en iCloud Drive) o envíatelo por correo.
- La app te avisa si llevas más de 30 días sin hacer copia.
- Si cambias de móvil: instala la app en el nuevo y usa **Ajustes → Restaurar una copia**.
- **No borres los datos de Safari** («Borrar historial y datos de sitios web») sin haber hecho antes una copia.

## Cómo actualizar la app cuando haya cambios

1. En el ordenador, entra en tu repositorio `apoyos` en GitHub y pulsa **Add file → Upload files** (arriba, a la derecha de la lista de archivos).
2. Arrastra los archivos que hayan cambiado y pulsa **Commit changes**. Si sustituyes un archivo, el nuevo reemplaza al antiguo.
3. Espera 2 minutos. En el iPhone, abre la app **con internet**, ciérrala del todo y vuelve a abrirla. A veces hace falta repetirlo una vez más.
4. En Ajustes, abajo del todo, comprueba el número de versión.

Tus registros **no se borran** al actualizar.

**Si cambia el icono:** el iPhone mantiene el antiguo en las apps ya instaladas. Para ver el nuevo hay que borrar la app y volver a añadirla, y **al borrarla se pierden sus datos**. Haz antes una copia de seguridad y restáurala después. Si no te importa el icono, no hace falta.

## Notificaciones

No están incluidas: en iPhone, una app como esta no puede programar avisos a una hora fija sin un servidor externo, así que no serían fiables. El contador de pendientes cumple esa función al abrir la app.
