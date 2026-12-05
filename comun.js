/*
  Utilidades compartidas por todas las páginas de StarBlox.
  Se carga después de productos.js y antes del script de cada página.
*/

// ===== Atajos para buscar elementos =====
const $ = (selector, raiz = document) => raiz.querySelector(selector);
const $$ = (selector, raiz = document) => [...raiz.querySelectorAll(selector)];

// ===== Textos y productos =====
function escapar(texto) {
  const reemplazos = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(texto).replace(/[&<>"']/g, (caracter) => reemplazos[caracter]);
}

function formatearPrecio(cantidad) {
  return "$" + cantidad + " MXN";
}

function buscarProducto(slug) {
  return PRODUCTOS.find((producto) => producto.slug === slug);
}

// ===== Guardado de información en el navegador (localStorage) =====
function guardarDato(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch (error) {
    // Si el navegador bloquea el almacenamiento, la página sigue funcionando sin guardar.
  }
}

function leerDato(clave, valorPorDefecto) {
  try {
    const texto = localStorage.getItem(clave);
    return texto ? JSON.parse(texto) : valorPorDefecto;
  } catch (error) {
    return valorPorDefecto;
  }
}

// ===== Aparición suave al hacer scroll =====
document.documentElement.classList.add("js");

const prefiereMenosMovimiento = Boolean(
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
);

function crearObservadorDeAparicion() {
  if (!("IntersectionObserver" in window) || prefiereMenosMovimiento) return null;

  return new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add("vis");
        observadorDeAparicion.unobserve(entrada.target);
      });
    },
    { threshold: 0.12 },
  );
}

const observadorDeAparicion = crearObservadorDeAparicion();

function activarAparicion(raiz = document) {
  $$(".rv:not(.vis)", raiz).forEach((elemento) => {
    if (observadorDeAparicion) observadorDeAparicion.observe(elemento);
    else elemento.classList.add("vis");
  });
}

// ===== Avisos breves =====
let temporizadorDeAviso;

function mostrarAviso(mensaje) {
  const aviso = $("#aviso");
  if (!aviso) return;

  aviso.textContent = mensaje;
  clearTimeout(temporizadorDeAviso);
  temporizadorDeAviso = setTimeout(() => {
    aviso.textContent = "";
  }, 3500);
}

// ===== Pedido (se comparte entre el menú y Tu Reserva) =====
function agregarAlPedido(slug) {
  const producto = buscarProducto(slug);
  if (!producto || !producto.disp) return;

  const pedido = leerDato("starblox.pedido", {});
  pedido[slug] = (pedido[slug] || 0) + 1;
  guardarDato("starblox.pedido", pedido);
  mostrarAviso("Agregado: " + producto.nombre + ". Revisa tu pedido en Tu Reserva.");
}

// ===== Maridaje de momento =====
const MOMENTOS = {
  mananaTranquila: "Combina con una mañana tranquila",
  conversacionLarga: "Perfecto para acompañar una conversación larga",
  recienHorneado: "El compañero ideal para algo recién horneado",
  pausaFresca: "Una pausa fresca para la tarde de calor",
  dulcePlan: "Un dulce plan para cerrar el día",
};

function slugContiene(producto, palabras) {
  return palabras.some((palabra) => producto.slug.includes(palabra));
}

function momentoDelProducto(producto) {
  if (producto.cat === "F" || slugContiene(producto, ["ensalada"])) {
    return MOMENTOS.pausaFresca;
  }

  if (producto.cat === "P") {
    if (slugContiene(producto, ["croissant", "bagel", "avena"])) return MOMENTOS.mananaTranquila;
    if (slugContiene(producto, ["panini", "baguette"])) return MOMENTOS.conversacionLarga;
    return MOMENTOS.dulcePlan;
  }

  if (slugContiene(producto, ["espresso", "americano"])) return MOMENTOS.recienHorneado;
  if (producto.dulzor >= 5) return MOMENTOS.dulcePlan;
  if (producto.cuerpo >= 4) return MOMENTOS.conversacionLarga;
  return MOMENTOS.mananaTranquila;
}

// ===== Favoritos («Me antojó») =====
const TEXTO_ANTOJO = "Me antojó";
const TEXTO_ANTOJO_GUARDADO = "Guardado";

function obtenerAntojos() {
  return leerDato("starblox.antojos", []);
}

function botonAntojo(producto) {
  const guardado = obtenerAntojos().includes(producto.slug);
  const icono = guardado ? "♥" : "♡";
  const texto = guardado ? TEXTO_ANTOJO_GUARDADO : TEXTO_ANTOJO;

  return `<button type="button" class="antojo" data-fav="${producto.slug}" aria-pressed="${guardado}">
    <span class="antojo-icono" aria-hidden="true">${icono}</span> <span class="antojo-texto">${texto}</span>
  </button>`;
}

function actualizarBotonAntojo(boton, guardado) {
  boton.setAttribute("aria-pressed", String(guardado));
  $(".antojo-icono", boton).textContent = guardado ? "♥" : "♡";
  $(".antojo-texto", boton).textContent = guardado ? TEXTO_ANTOJO_GUARDADO : TEXTO_ANTOJO;
}

function alternarAntojo(slug) {
  const antojos = obtenerAntojos();
  const yaEstabaGuardado = antojos.includes(slug);

  if (yaEstabaGuardado) {
    guardarDato(
      "starblox.antojos",
      antojos.filter((guardado) => guardado !== slug),
    );
  } else {
    guardarDato("starblox.antojos", [...antojos, slug]);
  }

  // El mismo producto puede verse en varias partes (tarjeta, ficha, Mis antojos).
  $$('[data-fav="' + slug + '"]').forEach((boton) =>
    actualizarBotonAntojo(boton, !yaEstabaGuardado),
  );
  document.dispatchEvent(new Event("antojos"));
  mostrarAviso(yaEstabaGuardado ? "Quitado de tus antojos." : "Guardado en Mis antojos.");
}

// ===== Tarjeta de producto =====
function fotoDeProducto(producto) {
  return `<div class="foto">
    <img src="${producto.img}" alt="${escapar(producto.nombre)}" loading="lazy"
      onerror="this.parentNode.classList.add('sinfoto'); this.remove()">
    <span aria-hidden="true">${escapar(producto.nombre[0])}</span>
  </div>`;
}

function accionesDeTarjeta(producto, soloVerFicha) {
  if (soloVerFicha) {
    return `<a class="btn mini suave" href="menu.html#${producto.slug}">Ver ficha</a>
      ${botonAntojo(producto)}`;
  }

  const bloqueado = producto.disp ? "" : " disabled";
  const botonAgregar = `<button type="button" class="btn mini" data-add="${producto.slug}"${bloqueado}>
    Agregar al pedido</button>`;
  const comparar =
    producto.cat === "P"
      ? ""
      : `<label class="comparar"><input type="checkbox" data-cmp="${producto.slug}"> Comparar</label>`;

  return botonAgregar + botonAntojo(producto) + comparar;
}

function tarjetaDeProducto(producto, soloVerFicha = false) {
  const claseAgotado = producto.disp ? "" : " off";
  const avisoAgotado = producto.disp ? "" : "<em>Agotado</em>";

  return `<article class="tarjeta${claseAgotado}">
    ${fotoDeProducto(producto)}
    <div class="cuerpo">
      <h3><button type="button" data-ver="${producto.slug}">${escapar(producto.nombre)}</button></h3>
      <p class="notas">${escapar(producto.notas)}</p>
      <p class="momento">${momentoDelProducto(producto)}</p>
      <p class="pie"><b>${formatearPrecio(producto.precio)}</b>${avisoAgotado}</p>
      <div class="acc">${accionesDeTarjeta(producto, soloVerFicha)}</div>
    </div>
  </article>`;
}

// ===== Saludo de bienvenida (una vez por sesión) =====
function mostrarSaludoDeBienvenida() {
  try {
    if (sessionStorage.getItem("starblox.saludo")) return;
    sessionStorage.setItem("starblox.saludo", "1");
  } catch (error) {
    // Sin sessionStorage el saludo aparece en cada visita; no afecta nada más.
  }

  const saludo = document.createElement("div");
  saludo.id = "saludo";
  saludo.className = "saludo";
  saludo.setAttribute("role", "dialog");
  saludo.setAttribute("aria-label", "Bienvenida");
  saludo.innerHTML = `
    <button type="button" class="x" aria-label="Cerrar saludo">×</button>
    <p>Bienvenido a StarBlox. ¿Qué te trae hoy?</p>
    <a class="btn mini" href="reserva.html#pedido">Voy por mi café</a>
    <a class="btn mini suave" href="menu.html#descubre">Quiero descubrir algo</a>`;

  $(".x", saludo).addEventListener("click", () => saludo.remove());
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") saludo.remove();
  });
  document.body.appendChild(saludo);
}

// ===== Eventos compartidos: agregar al pedido y guardar favoritos =====
document.addEventListener("click", (evento) => {
  const botonAgregar = evento.target.closest("[data-add]");
  if (botonAgregar) agregarAlPedido(botonAgregar.dataset.add);

  const botonFavorito = evento.target.closest("[data-fav]");
  if (botonFavorito) alternarAntojo(botonFavorito.dataset.fav);
});

activarAparicion();
mostrarSaludoDeBienvenida();
