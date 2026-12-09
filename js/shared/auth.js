const CLAVE_USUARIOS = "miapp_usuarios";

// ---------- Datos ----------

export function obtenerUsuarios() {
  return JSON.parse(localStorage.getItem(CLAVE_USUARIOS)) || [];
}

export function guardarUsuarios(usuarios) {
  localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuarios));
}

export function guardarUsuario(usuario) {
  const usuarios = obtenerUsuarios();
  usuarios.push(usuario);
  guardarUsuarios(usuarios);
}

export function buscarUsuario(email) {
  const emailLimpio = normalizarEmail(email);
  return obtenerUsuarios().find((u) => u.email === emailLimpio);
}

// ---------- Validaciones ----------

const regexNombre = /^\p{L}+(?:[ '-]\p{L}+)*$/u;
const regexEmail = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
const regexPassword = /^\S{8,64}$/;

export function nombreValido(texto) {
  const limpio = texto.trim();
  return limpio.length >= 2 && limpio.length <= 20 && regexNombre.test(limpio);
}

export function emailValido(email) {
  return regexEmail.test(email.trim());
}

export function normalizarEmail(email) {
  return email.trim().toLowerCase();
}

export function passwordValido(password) {
  return regexPassword.test(password);
}

export async function hashearPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- Sesión con Cookies ----------

const CLAVE_SESION = "miapp_sesion";

export function guardarSesion(usuario, dias = 1) {
  const sesion = {
    email: usuario.email,
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    rol: usuario.rol || "user",
  };

  const valorCodificado = encodeURIComponent(JSON.stringify(sesion));
  const maxAge = dias * 24 * 60 * 60;
  document.cookie = `${CLAVE_SESION}=${valorCodificado}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function obtenerSesion() {
  const cookies = document.cookie.split("; ");
  const cookieSesion = cookies.find((c) => c.startsWith(`${CLAVE_SESION}=`));
  if (!cookieSesion) return null;

  const valor = cookieSesion.split("=").slice(1).join("=");
  try {
    return JSON.parse(decodeURIComponent(valor));
  } catch {
    return null;
  }
}

export function cerrarSesion() {
  document.cookie = `${CLAVE_SESION}=; path=/; max-age=0; SameSite=Lax`;
}

export function actualizarRolSesion(nuevoRol) {
  const sesion = obtenerSesion();
  if (!sesion) return null;

  const usuarios = obtenerUsuarios();
  const usuario = usuarios.find((u) => u.email === sesion.email);
  if (usuario) {
    usuario.rol = nuevoRol;
    guardarUsuarios(usuarios);
  }

  sesion.rol = nuevoRol;
  guardarSesion(sesion);
  return sesion;
}

// ---------- Guards ----------

export function protegerPagina() {
  const sesion = obtenerSesion();
  if (!sesion || !buscarUsuario(sesion.email)) {
    cerrarSesion();
    window.location.href = "./login.html";
    return null;
  }
  return sesion;
}

export function protegerAdmin() {
  const sesion = protegerPagina();
  if (!sesion) return null;

  const usuario = buscarUsuario(sesion.email);
  if (usuario.rol !== "admin") {
    window.location.href = "./dashboard.html";
    return null;
  }
  return sesion;
}