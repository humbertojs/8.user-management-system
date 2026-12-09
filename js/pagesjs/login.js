import {
  buscarUsuario,
  emailValido,
  passwordValido,
  hashearPassword,
  guardarSesion
} from "../shared/auth.js";

const form = document.getElementById("formLogin");
const correo = document.getElementById("email");
const password = document.getElementById("password");
const errorLogin = document.getElementById("error-login");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorLogin.textContent = "";

  const usuario = buscarUsuario(correo.value);
  const passwordHasheada = await hashearPassword(password.value);

  if (!emailValido(correo.value) || !passwordValido(password.value)) {
    errorLogin.textContent = "Correo o contraseña incorrectos";
    return;
  }

  if (!usuario || usuario.password !== passwordHasheada) {
    errorLogin.textContent = "Correo o contraseña incorrectos";
    return;
  }

  guardarSesion(usuario);
  console.log("cookie después de guardar:", document.cookie);
  window.location.href = "./dashboard.html";
});