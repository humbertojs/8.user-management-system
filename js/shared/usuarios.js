import { obtenerUsuarios, guardarUsuarios, normalizarEmail } from "./auth.js";

export function actualizarUsuario(emailOriginal, datos) {
  const usuarios = obtenerUsuarios();
  const indice = usuarios.findIndex((u) => u.email === emailOriginal);
  if (indice === -1) return null;

  usuarios[indice] = { ...usuarios[indice], ...datos };
  if (datos.email) usuarios[indice].email = normalizarEmail(datos.email);

  guardarUsuarios(usuarios);
  return usuarios[indice];
}

export function eliminarUsuario(email) {
  const usuarios = obtenerUsuarios();
  const restantes = usuarios.filter((u) => u.email !== email);
  if (restantes.length === usuarios.length) return false;

  guardarUsuarios(restantes);
  return true;
}

export function contarAdmins() {
  return obtenerUsuarios().filter((u) => u.rol === "admin").length;
}