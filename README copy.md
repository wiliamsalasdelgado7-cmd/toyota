---
tags: [urusayhua, supabase, storage, git, netlify, logro-4]
curso: Administración de Servicios Web
logro: 4
sesion: "02/12/2026 — Semana 17"
---

# MiNube — proyecto demo (Storage + Git + Netlify)

Mini app para mostrar en clase: el usuario inicia sesión (**authenticated**), sube una **imagen** (solo PNG, JPG o WEBP; no acepta PDF ni otros archivos) a **Supabase Storage**, se guarda en su carpeta, queda registrada en una tabla y puede verla o eliminarla. Cierra Supabase y deja a los alumnos listos para su proyecto libre.

**Archivos:** `index.html` (pantallas con Bootstrap) · `app.js` (lógica) · `config.js` (URL y clave pública) · `supabase.sql` (tabla, bucket y políticas).

## Qué se aprende (idea central)

- Un archivo **no** va en una tabla: va en **Storage** (en un *bucket*), y en la tabla solo se guarda su **ruta**.
- Storage también usa políticas RLS (sobre `storage.objects`). Aquí solo `authenticated` sube o borra, y solo dentro de su carpeta `id_usuario/…`.
- Bucket **público**: cualquiera con el enlace ve el archivo, pero solo el dueño autenticado puede subir o borrar.

## Guion sugerido (2 h)

| Bloque | Contenido |
|---|---|
| 1. Concepto y demo (20 min) | Mostrar MiNube funcionando: login, subir una imagen, ver en el panel de Storage dónde cayó. |
| 2. Cada alumno configura Supabase (25 min) | Auth → desactivar *Confirm email*. SQL Editor → pegar y ejecutar `supabase.sql`. Copiar URL y clave pública en `config.js`. |
| 3. Probar en local (10 min) | Abrir `index.html`, crear cuenta, subir un archivo, comprobar que aparece en Storage. |
| 4. Git y GitHub (30 min) | Ver más abajo. |
| 5. Netlify (20 min) | Ver más abajo. |
| 6. Prueba final (15 min) | Abrir la URL de Netlify, iniciar sesión y subir de nuevo. |

> Tiempo ajustado. Para ir más rápido, entrega MiNube como plantilla base y que cada alumno cambie solo `config.js`.

## Configurar Supabase (por alumno, en su propio proyecto)

1. **Authentication → Providers → Email:** desactivar *Confirm email* (así tú podrás registrarte al evaluar sin depender de un correo).
2. **SQL Editor:** pegar el contenido de `supabase.sql` → *Run*. El script se puede ejecutar varias veces: siempre empieza borrando la tabla `archivos` y las políticas anteriores y las crea de nuevo. El bucket no se puede borrar con SQL (Supabase lo bloquea), así que el script lo vuelve a configurar (público, 2 MB, solo imágenes). Para vaciarlo: *Storage → archivos →* seleccionar todo → *Delete*.
3. **Project Settings → API:** copiar la URL y la clave pública (*anon* o *publishable*) en `config.js`.
4. En **Storage** debe aparecer el bucket `archivos`.

Nunca subir al repositorio la `service_role` / *secret key*. La clave pública sí puede ir en el front-end porque la seguridad la dan las políticas RLS.

## Git y GitHub (bloque corto)

1. Crear en github.com un repositorio vacío (por ejemplo `minube`).
2. En la carpeta del proyecto:

```bash
git init
git add .
git commit -m "Primera versión de MiNube"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/minube.git
git push -u origin main
```

Si la terminal da problemas, alternativa: en el repositorio de GitHub → *Add file → Upload files* y arrastrar los archivos.

Para que lo entiendan: **commit** = foto del proyecto, **push** = subir esa foto a GitHub.

## Netlify desde Git

1. Netlify → *Add new project → Import an existing project* → GitHub → autorizar y elegir el repositorio.
2. *Build command* vacío y *Publish directory* `.` (es un sitio estático).
3. *Deploy*. Se obtiene una URL `https://algo.netlify.app`.
4. Cada `git push` nuevo vuelve a publicar solo.

(Los nombres de los botones de Netlify pueden variar un poco; seguir la pantalla.)

## Actividad y evaluación (0–20)

**Entrega:** un PDF con el enlace de Netlify de su app **y** un usuario de prueba (o dejar el registro abierto).

**Cómo lo verificas:** abres el enlace, inicias sesión como usuario autenticado, subes una imagen y compruebas que se ve en la lista (la app no debe dejar subir PDF u otros archivos).

| Criterio | Puntos |
|---|---|
| La app está publicada en Netlify y el enlace abre | 5 |
| Inicio de sesión funciona (authenticated) | 5 |
| Sube una imagen y se guarda en Storage (rechaza otros archivos) | 6 |
| Muestra la imagen subida (y la puede eliminar) | 4 |

## Ideas para que cada alumno cambie de tema

Mismo esqueleto, otro tema: galería de mascotas, recetas con foto, inventario con foto del producto, reportes con evidencia (imagen).
