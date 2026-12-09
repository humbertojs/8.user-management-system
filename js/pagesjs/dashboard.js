import {
  protegerPagina,
  actualizarRolSesion,
  cerrarSesion,
  buscarUsuario,
} from "../shared/auth.js";

const bienvenidaEl = document.getElementById("bienvenida");
const estadoRolEl = document.getElementById("estado-rol");
const btnCambiarRol = document.getElementById("btn-cambiar-rol");
const btnCerrarSesion = document.getElementById("btn-cerrar-sesion");
const enlaceUsuarios = document.getElementById("enlace-usuarios");
const avatarImg = document.getElementById("avatar-img");
const avatarIniciales = document.getElementById("avatar-iniciales");

const sesion = protegerPagina();

if (sesion) {
  renderizarDashboard(sesion);
}

function pintarAvatar(usuario) {
  if (usuario && usuario.foto) {
    avatarImg.src = usuario.foto;
    avatarImg.classList.remove("hidden");
    avatarIniciales.classList.add("hidden");
  } else {
    avatarImg.removeAttribute("src");
    avatarImg.classList.add("hidden");
    avatarIniciales.classList.remove("hidden");
    avatarIniciales.textContent = usuario
      ? (usuario.nombre.charAt(0) + usuario.apellido.charAt(0)).toUpperCase()
      : "";
  }
}

function renderizarDashboard(datosSesion) {
  const esAdmin = datosSesion.rol === "admin";
  const usuario = buscarUsuario(datosSesion.email); // la foto está en localStorage

  pintarAvatar(usuario);
  bienvenidaEl.textContent = `Bienvenido, ${datosSesion.nombre}`;
  estadoRolEl.textContent = `Rol actual: ${datosSesion.rol}`;
  btnCambiarRol.textContent = esAdmin ? "Cambiar a User" : "Cambiar a Admin";
  enlaceUsuarios.classList.toggle("hidden", !esAdmin);
}

btnCambiarRol.addEventListener("click", () => {
  const actual = protegerPagina();
  if (!actual) return;

  const siguienteRol = actual.rol === "admin" ? "user" : "admin";
  const sesionActualizada = actualizarRolSesion(siguienteRol);
  if (sesionActualizada) {
    renderizarDashboard(sesionActualizada);
  }
});

btnCerrarSesion.addEventListener("click", () => {
  cerrarSesion();
  window.location.href = "./login.html";
});