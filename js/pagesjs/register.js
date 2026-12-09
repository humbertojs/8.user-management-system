import {
  buscarUsuario,
  guardarUsuario,
  guardarSesion,
  nombreValido,
  emailValido,
  passwordValido,
  normalizarEmail,
  hashearPassword
} from "../shared/auth.js";

const form = document.getElementById("formRegister");
const nombre = document.getElementById("nombre");
const apellido = document.getElementById("apellido");
const email = document.getElementById("email");
const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirm-password");

const campos = [nombre, apellido, email, password, confirmPassword];

function mostrarError(idCampo, mensaje) {
  document.getElementById(`error-${idCampo}`).textContent = mensaje;
}

function limpiarErrores() {
  campos.forEach((campo) => mostrarError(campo.id, ""));
}

function mensajeErrorNombre(valor) {
  const limpio = valor.trim();
  if (limpio.length < 2) return "Mínimo 2 caracteres";
  if (limpio.length > 20) return "Máximo 20 caracteres";
  if (!nombreValido(limpio)) return "Caracteres inválidos";
  return "";
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  limpiarErrores();

  let hayErrores = false;

  const errorNombre = mensajeErrorNombre(nombre.value);
  if (errorNombre) {
    mostrarError("nombre", errorNombre);
    hayErrores = true;
  }

  const errorApellido = mensajeErrorNombre(apellido.value);
  if (errorApellido) {
    mostrarError("apellido", errorApellido);
    hayErrores = true;
  }

  if (!emailValido(email.value)) {
    mostrarError(
      "email",
      "Ingresa un correo válido, por ejemplo nombre@ejemplo.com",
    );
    hayErrores = true;
  } else if (buscarUsuario(normalizarEmail(email.value))) {
    mostrarError("email", "Este correo ya está registrado");
    hayErrores = true;
  }

  if (!passwordValido(password.value)) {
    mostrarError("password", "Mínimo 8 caracteres");
    hayErrores = true;
  }

  if (!passwordValido(confirmPassword.value)) {
    mostrarError("confirm-password", "Mínimo 8 caracteres y sin espacios");
    hayErrores = true;
  } else if (password.value !== confirmPassword.value) {
    mostrarError("confirm-password", "Las contraseñas no coinciden");
    hayErrores = true;
  }

  if (hayErrores) return;

  const passwordHasheada = await hashearPassword(password.value);

  const nuevoUsuario = {
    nombre: nombre.value.trim(),
    apellido: apellido.value.trim(),
    email: email.value.trim().toLowerCase(),
    password: passwordHasheada,
    rol: "user",
  };

  guardarUsuario(nuevoUsuario);
  guardarSesion(nuevoUsuario);
  window.location.href = "./dashboard.html";
});