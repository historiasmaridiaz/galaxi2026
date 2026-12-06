/* =====================================================================
   CONFIGURACIÓN  —  textos, fotos, frases y música
   (el texto de la carta está en js/carta.js)
   ===================================================================== */

window.CONFIG = {
  /* ---------- Pantalla de inicio ---------- */
  etiqueta: "J & K · Una historia entre estrellas",
  titulo: "Para mi <em>amada</em><br>Kathy",
  subtitulo: "Hay recuerdos que se convierten en pequeñas estrellas",
  botonEntrar: "Entrar a nuestra galaxia",
  imagenIntro: "assets/img/snoopy.webp",

  /* ---------- Canciones (se reproducen en este orden, una tras otra) ----------
     La primera suena apenas ella toca la pantalla por primera vez. */
  canciones: [
    { titulo: "Quiéreme Mientras Se Pueda (Remix)", artista: "Manuel Turizo, Jay Wheeler, Miky Woodz", archivo: "assets/audio/01-quiereme-mientras-se-pueda.mp3" },
    { titulo: "Créeme",                              artista: "Karol G, Maluma",                         archivo: "assets/audio/02-creeme.mp3" },
    { titulo: "A Puro Dolor",                        artista: "Son By Four",                             archivo: "assets/audio/03-a-puro-dolor.mp3" },
    { titulo: "A Partir de Hoy",                     artista: "David Bisbal, Sebastián Yatra",           archivo: "assets/audio/04-a-partir-de-hoy.mp3" },
    { titulo: "Duele Más",                           artista: "Grupo Niche",                             archivo: "assets/audio/05-duele-mas.mp3" },
    { titulo: "Melancolía",                          artista: "Mon Laferte",                             archivo: "assets/audio/06-melancolia.mp3" },
    { titulo: "Inolvidable",                         artista: "Reik",                                    archivo: "assets/audio/07-inolvidable.mp3" }
  ],
  volumen: 0.6,

  /* ---------- Video de la carta (guitarra) ----------
     Pon el video en assets/video/guitarra.mp4. Mientras no exista se muestra la portada. */
  videoCarta: "assets/video/guitarra.mp4",
  portadaVideo: "assets/img/guitarra-1.webp",
  textoVideo: "Una canción para ti",

  /* ---------- Mensajes ---------- */
  pista: "Toca las fotos ✦ toca el corazón para leer la carta",

  /* ---------- Frases que giran alrededor de la galaxia ---------- */
  frases: [
    "TE AMO, MI KATHY",
    "J ♥ K",
    "MI PRINCESA",
    "QUIÉREME MIENTRAS SE PUEDA",
    "MI DAMA",
    "TU CABALLERO",
    "22 · 08 · 2026",
    "AMOR A LA ANTIGUA",
    "ERES ÚNICA",
    "MI TODO",
    "BRILLO DE TUS OJOS",
    "NUESTRA HISTORIA"
  ],

  /* ---------- Recuerdos (fotos que flotan) ---------- */
  recuerdos: [
    { tipo: "imagen", archivo: "assets/img/snoopy.webp",     titulo: "Snoopy",                               texto: "Un pequeño detalle que llevó mucho cariño." },
    { tipo: "imagen", archivo: "assets/img/cartelera.webp",  titulo: "22 de agosto",                         texto: "Una pregunta que preparé durante mucho tiempo." },
    { tipo: "imagen", archivo: "assets/img/guitarra-1.webp", titulo: "Canciones para ti",                    texto: "Una forma de expresar lo que sentía." },
    { tipo: "imagen", archivo: "assets/img/guitarra-2.webp", titulo: "Entre acordes",                        texto: "Recuerdos que también tienen melodía." },
    { tipo: "imagen", archivo: "assets/img/mar.webp",        titulo: "J y K",                                texto: "Nuestras iniciales, escritas junto al mar." },
    { tipo: "imagen", archivo: "assets/img/cartas.webp",     titulo: "Letras y dibujos",                     texto: "Horas de lápiz, papel y pensamientos." },
    { tipo: "imagen", archivo: "assets/img/chocolate.webp",  titulo: "Despacio también se llega al corazón", texto: "Una carta, un chocolate y un momento bonito." },
    { tipo: "imagen", archivo: "assets/img/jack-sally.webp", titulo: "Un corazón dibujado",                  texto: "Dos personajes que forman parte de nuestros recuerdos." },
    { tipo: "imagen", archivo: "assets/img/caballero.webp",  titulo: "El caballero y la princesa",           texto: "Un dibujo que guardaba una historia." }
  ],

  /* ---------- Final (ramo de flores) ---------- */
  final: {
    titulo: "Flores que <em>permanecen</em>",
    texto: "Lirios y tulipanes, hechos de luz y cariño, con estrellas alrededor.",
    nota: "Que nunca te falten motivos para sonreír.",
    firma: "Con cariño, Joshee"
  },

  /* ---------- Colores ---------- */
  colores: {
    centro: "#ffe6f4",
    medio: "#ff5fae",
    borde: "#6c2bb3",
    corazon: "#ff6fb5",
    texto: "#ff8ac8",
    corazones3D: "#ff2a6a"
  },

  /* ---------- Rendimiento ---------- */
  particulasGalaxia: 28000,
  brillo: true
};
