import {
  protegerAdmin,
  guardarSesion,
  nombreValido,
  emailValido,
  passwordValido,
  normalizarEmail,
  buscarUsuario,
  obtenerUsuarios,
  guardarUsuario,
  hashearPassword,
} from "../shared/auth.js";
import {
  actualizarUsuario,
  eliminarUsuario,
  contarAdmins,
} from "../shared/usuarios.js";

const form = document.getElementById("formUsuario");
const nombre = document.getElementById("nombre");
const apellido = document.getElementById("apellido");
const email = document.getElementById("email");
const password = document.getElementById("password");
const rol = document.getElementById("rol");
const tituloForm = document.getElementById("titulo-form");
const btnGuardar = document.getElementById("btn-guardar");
const btnCancelar = document.getElementById("btn-cancelar");
const mensajeExito = document.getElementById("mensaje-exito");
const tabla = document.getElementById("tabla-usuarios");
const total = document.getElementById("total-usuarios");

const campos = [nombre, apellido, email, password, rol];

const sesion = protegerAdmin();
let emailEditando = null;

if (sesion) {
  renderizarTabla();
}

// ---------- Utilidades ----------

function mostrarError(id, mensaje) {
  document.getElementById(`error-${id}`).textContent = mensaje;
}

function limpiarErrores() {
  campos.forEach((c) => mostrarError(c.id, ""));
  mensajeExito.textContent = "";
}

function crearBoton(texto, clases, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = texto;
  btn.className = `px-3 py-1 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${clases}`;
  btn.addEventListener("click", onClick);
  return btn;
}

function crearAvatar(u) {
  const contenedor = document.createElement("div");
  contenedor.className =
    "w-10 h-10 mx-auto rounded-full overflow-hidden bg-blue-600 flex items-center justify-center";

  if (u.foto) {
    const img = document.createElement("img");
    img.src = u.foto;
    img.alt = `Foto de ${u.nombre}`;
    img.className = "w-full h-full object-cover";
    contenedor.appendChild(img);
  } else {
    const iniciales = document.createElement("span");
    iniciales.className = "text-sm font-bold text-white";
    iniciales.textContent = (
      u.nombre.charAt(0) + u.apellido.charAt(0)
    ).toUpperCase();
    contenedor.appendChild(iniciales);
  }

  return contenedor;
}

// ---------- Tabla ----------

function renderizarTabla() {
  const usuarios = obtenerUsuarios();
  total.textContent = `Total: ${usuarios.length}`;
  tabla.replaceChildren();

  usuarios.forEach((u) => {
    const fila = document.createElement("tr");
    fila.className = "border-t border-slate-200 dark:border-slate-700";

    const esYo = u.email === sesion.email;

    const tdFoto = document.createElement("td");
    tdFoto.className = "py-3 px-3 align-middle";
    tdFoto.appendChild(crearAvatar(u));
    fila.appendChild(tdFoto);

    const textos = [u.nombre, u.apellido, esYo ? `${u.email} (tú)` : u.email, u.rol];

    textos.forEach((texto) => {
      const td = document.createElement("td");
      td.className = "py-3 px-3 align-middle";
      td.textContent = texto;
      fila.appendChild(td);
    });

    const tdAcciones = document.createElement("td");
    tdAcciones.className = "py-3 px-3 align-middle";

    const contenedorBotones = document.createElement("div");
    contenedorBotones.className = "flex justify-center gap-2";

    contenedorBotones.appendChild(
      crearBoton(
        "Editar",
        "bg-blue-600 hover:bg-blue-700 text-white",
        () => iniciarEdicion(u.email),
      ),
    );

    const btnEliminar = crearBoton(
      "Eliminar",
      "border border-red-500 text-red-600 hover:bg-red-600 hover:text-white dark:border-red-400 dark:text-red-400 dark:hover:bg-red-500 dark:hover:text-white",
      () => borrarUsuario(u.email),
    );
    if (esYo) {
      btnEliminar.disabled = true;
      btnEliminar.title = "No puedes eliminar tu propia cuenta";
      btnEliminar.classList.add("opacity-40", "cursor-not-allowed");
    }
    contenedorBotones.appendChild(btnEliminar);

    tdAcciones.appendChild(contenedorBotones);
    fila.appendChild(tdAcciones);
    tabla.appendChild(fila);
  });
}

// ---------- Editar / cancelar ----------

function iniciarEdicion(emailUsuario) {
  const usuario = buscarUsuario(emailUsuario);
  if (!usuario) return;

  limpiarErrores();
  emailEditando = usuario.email;

  nombre.value = usuario.nombre;
  apellido.value = usuario.apellido;
  email.value = usuario.email;
  rol.value = usuario.rol;
  password.value = "";
  password.placeholder = "Déjala vacía para no cambiarla";

  tituloForm.textContent = "Editar usuario";
  btnGuardar.textContent = "Guardar cambios";
  btnCancelar.classList.remove("hidden");
}

function salirDeEdicion() {
  emailEditando = null;
  form.reset();
  password.placeholder = "";
  tituloForm.textContent = "Crear usuario";
  btnGuardar.textContent = "Crear usuario";
  btnCancelar.classList.add("hidden");
}

btnCancelar.addEventListener("click", () => {
  limpiarErrores();
  salirDeEdicion();
});

// ---------- Eliminar ----------

function borrarUsuario(emailUsuario) {
  if (emailUsuario === sesion.email) return;

  const usuario = buscarUsuario(emailUsuario);
  if (!usuario) return;

  if (usuario.rol === "admin" && contarAdmins() <= 1) {
    alert("No puedes eliminar al último administrador.");
    return;
  }

  if (!confirm(`¿Eliminar a ${usuario.nombre} ${usuario.apellido}?`)) return;

  eliminarUsuario(emailUsuario);
  if (emailEditando === emailUsuario) salirDeEdicion();
  renderizarTabla();
}

// ---------- Crear / actualizar ----------

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sesion) return;
  limpiarErrores();

  const editando = emailEditando !== null;
  let hayErrores = false;

  if (!nombreValido(nombre.value)) {
    mostrarError("nombre", "Entre 2 y 20 letras, sin caracteres inválidos");
    hayErrores = true;
  }

  if (!nombreValido(apellido.value)) {
    mostrarError("apellido", "Entre 2 y 20 letras, sin caracteres inválidos");
    hayErrores = true;
  }

  const nuevoEmail = normalizarEmail(email.value);
  if (!emailValido(email.value)) {
    mostrarError("email", "Ingresa un correo válido, por ejemplo nombre@ejemplo.com");
    hayErrores = true;
  } else if (nuevoEmail !== emailEditando && buscarUsuario(nuevoEmail)) {
    mostrarError("email", "Este correo ya está registrado");
    hayErrores = true;
  }

  if (!editando || password.value) {
    if (!passwordValido(password.value)) {
      mostrarError("password", "Entre 8 y 64 caracteres y sin espacios");
      hayErrores = true;
    }
  }

  if (rol.value !== "user" && rol.value !== "admin") {
    mostrarError("rol", "Rol inválido");
    hayErrores = true;
  }

  if (editando && !hayErrores) {
    const original = buscarUsuario(emailEditando);
    if (original.rol === "admin" && rol.value === "user" && contarAdmins() <= 1) {
      mostrarError("rol", "No puedes quitar el rol al último administrador");
      hayErrores = true;
    }
  }

  if (hayErrores) return;

  if (editando) {
    const datos = {
      nombre: nombre.value.trim(),
      apellido: apellido.value.trim(),
      email: nuevoEmail,
      rol: rol.value,
    };
    if (password.value) {
      datos.password = await hashearPassword(password.value);
    }

    const emailAnterior = emailEditando;
    const actualizado = actualizarUsuario(emailAnterior, datos);
    if (!actualizado) return;

    if (emailAnterior === sesion.email) {
      guardarSesion(actualizado);
      sesion.email = actualizado.email;
      if (actualizado.rol !== "admin") {
        window.location.href = "./dashboard.html";
        return;
      }
    }

    mensajeExito.textContent = "Usuario actualizado correctamente";
    salirDeEdicion();
  } else {
    guardarUsuario({
      nombre: nombre.value.trim(),
      apellido: apellido.value.trim(),
      email: nuevoEmail,
      password: await hashearPassword(password.value),
      rol: rol.value,
    });

    mensajeExito.textContent = "Usuario creado correctamente";
    form.reset();
  }

  renderizarTabla();
});