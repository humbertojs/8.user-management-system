import {
  protegerPagina,
  guardarSesion,
  nombreValido,
  emailValido,
  passwordValido,
  normalizarEmail,
  buscarUsuario,
  hashearPassword,
} from "../shared/auth.js";
import { actualizarUsuario } from "../shared/usuarios.js";

// ---------- Elementos ----------

const vista = document.getElementById("vista");
const form = document.getElementById("formPerfil");
const btnEditar = document.getElementById("btn-editar");
const btnCancelar = document.getElementById("btn-cancelar");

const verNombre = document.getElementById("ver-nombre");
const verApellido = document.getElementById("ver-apellido");
const verEmail = document.getElementById("ver-email");
const verRol = document.getElementById("ver-rol");

const nombre = document.getElementById("nombre");
const apellido = document.getElementById("apellido");
const email = document.getElementById("email");
const password = document.getElementById("password");

const avatarImg = document.getElementById("avatar-img");
const avatarIniciales = document.getElementById("avatar-iniciales");
const accionesFoto = document.getElementById("acciones-foto");
const inputFoto = document.getElementById("foto");
const btnQuitarFoto = document.getElementById("btn-quitar-foto");
const errorFoto = document.getElementById("error-foto");
const mensajeExito = document.getElementById("mensaje-exito");

const campos = [nombre, apellido, email, password];

const TAMAÑO_FOTO = 256; 
const MAX_ARCHIVO = 5 * 1024 * 1024;

const sesion = protegerPagina();
let usuario = null;

let fotoPendiente = null;

if (sesion) {
  usuario = buscarUsuario(sesion.email);
  pintarVista();
}

// ---------- Mostrar datos ----------

function pintarAvatar(foto) {
  if (foto) {
    avatarImg.src = foto;
    avatarImg.classList.remove("hidden");
    avatarIniciales.classList.add("hidden");
  } else {
    avatarImg.removeAttribute("src");
    avatarImg.classList.add("hidden");
    avatarIniciales.classList.remove("hidden");
    avatarIniciales.textContent = (
      usuario.nombre.charAt(0) + usuario.apellido.charAt(0)
    ).toUpperCase();
  }
}

function pintarVista() {
  verNombre.textContent = usuario.nombre;
  verApellido.textContent = usuario.apellido;
  verEmail.textContent = usuario.email;
  verRol.textContent = usuario.rol;
  pintarAvatar(usuario.foto);
}

// ---------- Errores ----------

function mostrarError(id, mensaje) {
  document.getElementById(`error-${id}`).textContent = mensaje;
}

function limpiarErrores() {
  campos.forEach((c) => mostrarError(c.id, ""));
  errorFoto.textContent = "";
}

// ---------- Cambiar entre vista y edición ----------

function entrarEdicion() {
  limpiarErrores();
  mensajeExito.textContent = "";
  fotoPendiente = null;

  nombre.value = usuario.nombre;
  apellido.value = usuario.apellido;
  email.value = usuario.email;
  password.value = "";

  vista.classList.add("hidden");
  form.classList.remove("hidden");
  accionesFoto.classList.remove("hidden");
}

function salirEdicion() {
  limpiarErrores();
  fotoPendiente = null;
  inputFoto.value = "";

  form.classList.add("hidden");
  accionesFoto.classList.add("hidden");
  vista.classList.remove("hidden");
  pintarVista();
}

btnEditar.addEventListener("click", entrarEdicion);
btnCancelar.addEventListener("click", salirEdicion);

// ---------- Foto de perfil ----------

function procesarImagen(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();

    lector.onerror = () => reject(new Error("No se pudo leer el archivo"));
    lector.onload = () => {
      const img = new Image();

      img.onerror = () => reject(new Error("El archivo no es una imagen válida"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = TAMAÑO_FOTO;
        canvas.height = TAMAÑO_FOTO;

        const lado = Math.min(img.width, img.height);
        const origenX = (img.width - lado) / 2;
        const origenY = (img.height - lado) / 2;

        canvas
          .getContext("2d")
          .drawImage(img, origenX, origenY, lado, lado, 0, 0, TAMAÑO_FOTO, TAMAÑO_FOTO);

        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };

      img.src = lector.result;
    };

    lector.readAsDataURL(archivo);
  });
}

inputFoto.addEventListener("change", async () => {
  errorFoto.textContent = "";
  const archivo = inputFoto.files[0];
  if (!archivo) return;

  const tiposPermitidos = ["image/png", "image/jpeg", "image/webp"];
  if (!tiposPermitidos.includes(archivo.type)) {
    errorFoto.textContent = "Solo se permiten imágenes PNG, JPG o WEBP";
    inputFoto.value = "";
    return;
  }

  if (archivo.size > MAX_ARCHIVO) {
    errorFoto.textContent = "La imagen no puede pesar más de 5 MB";
    inputFoto.value = "";
    return;
  }

  try {
    fotoPendiente = await procesarImagen(archivo);
    pintarAvatar(fotoPendiente); 
  } catch (error) {
    errorFoto.textContent = error.message;
  }

  inputFoto.value = "";
});

btnQuitarFoto.addEventListener("click", () => {
  fotoPendiente = "";
  pintarAvatar("");
});

// ---------- Guardar ----------

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sesion) return;
  limpiarErrores();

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
  } else if (nuevoEmail !== sesion.email && buscarUsuario(nuevoEmail)) {
    mostrarError("email", "Este correo ya está registrado");
    hayErrores = true;
  }

  if (password.value && !passwordValido(password.value)) {
    mostrarError("password", "Entre 8 y 64 caracteres y sin espacios");
    hayErrores = true;
  }

  if (hayErrores) return;

  const datos = {
    nombre: nombre.value.trim(),
    apellido: apellido.value.trim(),
    email: nuevoEmail,
  };

  if (password.value) {
    datos.password = await hashearPassword(password.value);
  }

  if (fotoPendiente !== null) {
    datos.foto = fotoPendiente;
  }

  let actualizado;
  try {
    actualizado = actualizarUsuario(sesion.email, datos);
  } catch (error) {
    
    errorFoto.textContent = "No se pudo guardar: el almacenamiento está lleno";
    return;
  }
  if (!actualizado) return;

  guardarSesion(actualizado); 
  sesion.email = actualizado.email;
  usuario = actualizado;

  salirEdicion();
  mensajeExito.textContent = "Datos actualizados correctamente";
});