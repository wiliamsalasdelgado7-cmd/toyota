const cfg = window.APP_CONFIG;
const BUCKET = "archivos";
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const TIPOS_PERMITIDOS = ["image/png", "image/jpeg", "image/webp"]; // solo imágenes
const $ = (id) => document.getElementById(id);

function aviso(texto, tipo = "info") {
  $("aviso").innerHTML = "";
  const div = document.createElement("div");
  div.className = `alert alert-${tipo} rounded-4`;
  div.textContent = texto;
  $("aviso").appendChild(div);
}

// Revisa que las credenciales estén puestas (no vacías y no los textos de ejemplo).
const url = ((cfg && cfg.SUPABASE_URL) || "").trim();
const clave = ((cfg && cfg.SUPABASE_KEY) || "").trim();
const faltantes = [];
if (!url || url.includes("TU-PROYECTO")) faltantes.push("la URL del proyecto (SUPABASE_URL)");
if (!clave || clave.includes("TU-CLAVE")) faltantes.push("la API key pública (SUPABASE_KEY)");

if (faltantes.length > 0) {
  aviso(
    "Faltan credenciales de Supabase: " + faltantes.join(" y ") +
    ". Abre el archivo config.js, pégalas desde Project Settings → API y vuelve a cargar la página.",
    "danger"
  );
  throw new Error("config.js sin configurar");
}

// Un solo cliente para toda la app (buena práctica). Se llama "sb" porque "supabase" es la librería.
const sb = supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY);
let usuario = null;

// ---------- Sesión ----------
function pintar(user) {
  usuario = user;
  $("vistaAcceso").classList.toggle("d-none", !!user);
  $("vistaPanel").classList.toggle("d-none", !user);
  $("zonaUsuario").classList.toggle("d-none", !user);
  $("correoUsuario").textContent = user ? user.email : "";
  if (user) cargarArchivos();
}

async function iniciar() {
  const { data } = await sb.auth.getSession();
  pintar(data.session ? data.session.user : null);
  sb.auth.onAuthStateChange((_evento, session) => pintar(session ? session.user : null));
}

$("formAcceso").addEventListener("submit", async (e) => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithPassword({ email: $("correo").value, password: $("clave").value });
  if (error) aviso("No se pudo iniciar sesión: " + error.message, "danger");
  else $("aviso").innerHTML = "";
});

$("btnRegistro").addEventListener("click", async () => {
  const { data, error } = await sb.auth.signUp({ email: $("correo").value, password: $("clave").value });
  if (error) return aviso("No se pudo crear la cuenta: " + error.message, "danger");
  if (!data.session) aviso("Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.", "success");
});

$("btnSalir").addEventListener("click", () => sb.auth.signOut());

// ---------- Storage + tabla ----------
function nombreSeguro(nombre) {
  return nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9._-]/g, "_");
}

$("formSubida").addEventListener("submit", async (e) => {
  e.preventDefault();
  const archivo = $("archivo").files[0];
  if (!archivo) return;
  if (!TIPOS_PERMITIDOS.includes(archivo.type)) return aviso("Solo se permiten imágenes PNG, JPG o WEBP.", "warning");
  if (archivo.size > MAX_BYTES) return aviso("La imagen supera los 2 MB.", "warning");

  $("btnSubir").disabled = true;
  // La carpeta es el id del usuario: así las políticas de Storage saben de quién es cada archivo.
  const ruta = `${usuario.id}/${Date.now()}-${nombreSeguro(archivo.name)}`;

  const { error: errSubida } = await sb.storage.from(BUCKET).upload(ruta, archivo, { contentType: archivo.type });
  if (errSubida) {
    $("btnSubir").disabled = false;
    return aviso("Error al subir el archivo: " + errSubida.message, "danger");
  }

  // Guardamos en la tabla solo los datos del archivo (la ruta), no el archivo en sí.
  const { error: errTabla } = await sb.from("archivos").insert({
    titulo: $("titulo").value.trim(),
    ruta,
    tipo: archivo.type
  });
  if (errTabla) {
    await sb.storage.from(BUCKET).remove([ruta]); // deshacer si falló la tabla
    $("btnSubir").disabled = false;
    return aviso("Error al guardar el registro: " + errTabla.message, "danger");
  }

  $("formSubida").reset();
  $("btnSubir").disabled = false;
  aviso("¡Imagen subida correctamente!", "success");
  cargarArchivos();
});

async function cargarArchivos() {
  const { data, error } = await sb.from("archivos").select("*").order("created_at", { ascending: false });
  if (error) return aviso("No se pudo leer tus archivos: " + error.message, "danger");

  const lista = $("lista");
  lista.innerHTML = "";
  $("vacio").classList.toggle("d-none", data.length > 0);

  data.forEach((fila) => {
    const { data: pub } = sb.storage.from(BUCKET).getPublicUrl(fila.ruta);
    const url = pub.publicUrl;

    const col = document.createElement("div");
    col.className = "col-sm-6 col-lg-4";
    const tarjeta = document.createElement("div");
    tarjeta.className = "card tarjeta h-100";

    const img = document.createElement("img");
    img.className = "miniatura";
    img.src = url;
    img.alt = fila.titulo;
    tarjeta.appendChild(img);

    const cuerpo = document.createElement("div");
    cuerpo.className = "card-body d-flex flex-column gap-2";
    const t = document.createElement("h3");
    t.className = "h6 mb-0";
    t.textContent = fila.titulo; // textContent evita inyectar HTML
    const acciones = document.createElement("div");
    acciones.className = "d-flex gap-2 mt-auto";
    const ver = document.createElement("a");
    ver.className = "btn btn-outline-success btn-sm";
    ver.href = url;
    ver.target = "_blank";
    ver.rel = "noopener";
    ver.textContent = "Abrir";
    const borrar = document.createElement("button");
    borrar.className = "btn btn-outline-danger btn-sm";
    borrar.textContent = "Eliminar";
    borrar.addEventListener("click", () => eliminar(fila));
    acciones.append(ver, borrar);
    cuerpo.append(t, acciones);
    tarjeta.appendChild(cuerpo);
    col.appendChild(tarjeta);
    lista.appendChild(col);
  });
}

async function eliminar(fila) {
  if (!confirm(`¿Eliminar "${fila.titulo}"?`)) return;
  const { error: errArchivo } = await sb.storage.from(BUCKET).remove([fila.ruta]);
  if (errArchivo) return aviso("No se pudo borrar el archivo: " + errArchivo.message, "danger");
  const { error: errFila } = await sb.from("archivos").delete().eq("id", fila.id);
  if (errFila) return aviso("No se pudo borrar el registro: " + errFila.message, "danger");
  cargarArchivos();
}

iniciar();
