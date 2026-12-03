// ====== CONFIGURACIÓN ======
const COLUMNAS = 10;
const FILAS = 20;
const TAM = 30; // tamaño de cada cuadrito en píxeles

const lienzo = document.getElementById("tablero");
const ctx = lienzo.getContext("2d");
const lienzoSig = document.getElementById("siguiente");
const ctxSig = lienzoSig.getContext("2d");

// Colores de cada tipo de pieza (el índice 0 es "vacío")
const COLORES = [null, "#00f0f0", "#f0f000", "#a000f0", "#00f000", "#f00000", "#0000f0", "#f0a000"];

// Las 7 formas de las piezas. El número indica el color.
const PIEZAS = [
  [[1, 1, 1, 1]],          // I (palo)
  [[2, 2], [2, 2]],        // O (cuadrado)
  [[0, 3, 0], [3, 3, 3]],  // T
  [[0, 4, 4], [4, 4, 0]],  // S
  [[5, 5, 0], [0, 5, 5]],  // Z
  [[6, 0, 0], [6, 6, 6]],  // J
  [[0, 0, 7], [7, 7, 7]],  // L
];

// ====== ESTADO DEL JUEGO ======
let tablero;        // matriz de FILAS x COLUMNAS
let pieza;          // pieza que está cayendo
let siguiente;      // próxima pieza
let puntos, lineas, nivel;
let jugando = false;
let pausado = false;
let ultimoTiempo = 0;
let contadorCaida = 0;

// Crea un tablero vacío (lleno de ceros)
function crearTablero() {
  return Array.from({ length: FILAS }, () => Array(COLUMNAS).fill(0));
}

// Elige una pieza al azar
function piezaAlAzar() {
  const forma = PIEZAS[Math.floor(Math.random() * PIEZAS.length)];
  return {
    forma: forma.map(fila => [...fila]), // copia para no modificar la original
    x: Math.floor(COLUMNAS / 2) - Math.ceil(forma[0].length / 2),
    y: 0,
  };
}

// ¿La pieza choca con algo en la posición (x, y)?
function choca(forma, x, y) {
  for (let f = 0; f < forma.length; f++) {
    for (let c = 0; c < forma[f].length; c++) {
      if (forma[f][c] === 0) continue;
      const nx = x + c;
      const ny = y + f;
      if (nx < 0 || nx >= COLUMNAS || ny >= FILAS) return true; // fuera del tablero
      if (ny >= 0 && tablero[ny][nx] !== 0) return true;        // otro bloque
    }
  }
  return false;
}

// Gira la forma 90° en sentido horario
function girar(forma) {
  return forma[0].map((_, c) => forma.map(fila => fila[c]).reverse());
}

// Pega la pieza en el tablero cuando ya no puede bajar
function fijarPieza() {
  pieza.forma.forEach((fila, f) => {
    fila.forEach((valor, c) => {
      if (valor !== 0) tablero[pieza.y + f][pieza.x + c] = valor;
    });
  });
}

// Busca filas completas y las borra
function borrarLineas() {
  let borradas = 0;
  for (let f = FILAS - 1; f >= 0; f--) {
    if (tablero[f].every(v => v !== 0)) {
      tablero.splice(f, 1);                    // quita la fila llena
      tablero.unshift(Array(COLUMNAS).fill(0)); // agrega una vacía arriba
      borradas++;
      f++; // revisar la misma fila otra vez
    }
  }
  if (borradas > 0) {
    const tabla = [0, 100, 300, 500, 800]; // más líneas a la vez = más puntos
    puntos += tabla[borradas] * nivel;
    lineas += borradas;
    nivel = Math.floor(lineas / 10) + 1;   // sube de nivel cada 10 líneas
    actualizarTextos();
  }
}

// Saca la siguiente pieza
function nuevaPieza() {
  pieza = siguiente;
  siguiente = piezaAlAzar();
  dibujarSiguiente();
  if (choca(pieza.forma, pieza.x, pieza.y)) {
    finDelJuego();
  }
}

// Baja la pieza una fila
function bajar() {
  if (!choca(pieza.forma, pieza.x, pieza.y + 1)) {
    pieza.y++;
  } else {
    fijarPieza();
    borrarLineas();
    nuevaPieza();
  }
  contadorCaida = 0;
}

// ====== DIBUJO ======
function dibujarCuadro(context, x, y, color) {
  context.fillStyle = color;
  context.fillRect(x * TAM, y * TAM, TAM, TAM);
  context.strokeStyle = "rgba(0,0,0,0.5)";
  context.lineWidth = 2;
  context.strokeRect(x * TAM, y * TAM, TAM, TAM);
}

function dibujar() {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);

  // bloques ya fijados
  tablero.forEach((fila, f) => {
    fila.forEach((valor, c) => {
      if (valor !== 0) dibujarCuadro(ctx, c, f, COLORES[valor]);
    });
  });

  // sombra: dónde caerá la pieza
  let sombraY = pieza.y;
  while (!choca(pieza.forma, pieza.x, sombraY + 1)) sombraY++;
  ctx.globalAlpha = 0.25;
  pieza.forma.forEach((fila, f) => {
    fila.forEach((valor, c) => {
      if (valor !== 0) dibujarCuadro(ctx, pieza.x + c, sombraY + f, COLORES[valor]);
    });
  });
  ctx.globalAlpha = 1;

  // pieza actual
  pieza.forma.forEach((fila, f) => {
    fila.forEach((valor, c) => {
      if (valor !== 0) dibujarCuadro(ctx, pieza.x + c, pieza.y + f, COLORES[valor]);
    });
  });

  if (pausado) mensaje("PAUSA");
}

function dibujarSiguiente() {
  ctxSig.fillStyle = "#000";
  ctxSig.fillRect(0, 0, lienzoSig.width, lienzoSig.height);
  const forma = siguiente.forma;
  const offX = (4 - forma[0].length) / 2;
  const offY = (4 - forma.length) / 2;
  forma.forEach((fila, f) => {
    fila.forEach((valor, c) => {
      if (valor !== 0) dibujarCuadro(ctxSig, c + offX, f + offY, COLORES[valor]);
    });
  });
}

function mensaje(texto) {
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(0, lienzo.height / 2 - 40, lienzo.width, 80);
  ctx.fillStyle = "#f9c74f";
  ctx.font = "bold 32px Arial";
  ctx.textAlign = "center";
  ctx.fillText(texto, lienzo.width / 2, lienzo.height / 2 + 12);
}

function actualizarTextos() {
  document.getElementById("puntos").textContent = puntos;
  document.getElementById("lineas").textContent = lineas;
  document.getElementById("nivel").textContent = nivel;
}

// ====== BUCLE PRINCIPAL ======
function bucle(tiempo = 0) {
  if (!jugando) return;
  const delta = tiempo - ultimoTiempo;
  ultimoTiempo = tiempo;

  if (!pausado) {
    contadorCaida += delta;
    const velocidad = Math.max(100, 800 - (nivel - 1) * 70); // más rápido cada nivel
    if (contadorCaida > velocidad) bajar();
  }

  if (jugando) {
    dibujar();
    requestAnimationFrame(bucle);
  }
}

function iniciar() {
  tablero = crearTablero();
  puntos = 0;
  lineas = 0;
  nivel = 1;
  pausado = false;
  jugando = true;
  siguiente = piezaAlAzar();
  nuevaPieza();
  actualizarTextos();
  document.getElementById("boton").textContent = "Reiniciar";
  ultimoTiempo = performance.now();
  requestAnimationFrame(bucle);
}

function finDelJuego() {
  jugando = false;
  dibujar();
  mensaje("FIN DEL JUEGO");
  document.getElementById("boton").textContent = "Jugar otra vez";
}

// ====== CONTROLES ======
document.addEventListener("keydown", (e) => {
  if (!jugando) return;

  if (e.key === "p" || e.key === "P") {
    pausado = !pausado;
    return;
  }
  if (pausado) return;

  switch (e.key) {
    case "ArrowLeft":
      if (!choca(pieza.forma, pieza.x - 1, pieza.y)) pieza.x--;
      break;
    case "ArrowRight":
      if (!choca(pieza.forma, pieza.x + 1, pieza.y)) pieza.x++;
      break;
    case "ArrowDown":
      bajar();
      puntos += 1;
      actualizarTextos();
      break;
    case "ArrowUp": {
      const girada = girar(pieza.forma);
      // intenta girar; si choca, prueba moverla un poco a los lados
      for (const empuje of [0, -1, 1, -2, 2]) {
        if (!choca(girada, pieza.x + empuje, pieza.y)) {
          pieza.forma = girada;
          pieza.x += empuje;
          break;
        }
      }
      break;
    }
    case " ":
      while (!choca(pieza.forma, pieza.x, pieza.y + 1)) {
        pieza.y++;
        puntos += 2;
      }
      bajar();
      actualizarTextos();
      break;
    default:
      return;
  }
  e.preventDefault(); // evita que la página se mueva con las flechas
});

document.getElementById("boton").addEventListener("click", (e) => {
  e.target.blur(); // para que Espacio no vuelva a "presionar" el botón
  iniciar();
});
