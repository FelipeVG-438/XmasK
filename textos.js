/* =========================================================
   TEXTOS Y CONFIGURACIÓN DEL JUEGO
   ---------------------------------------------------------
   Aquí puedes revisar y cambiar fácilmente TODOS los textos,
   diálogos, preguntas, opciones, pistas y mensajes del juego
   sin tener que tocar la lógica de game.js.

   Solo edita el texto entre comillas ('...') y guarda el archivo.
   ========================================================= */
'use strict';

window.CONFIG = {
  herName: 'Karen',                    // Nombre de ella (aparece en la portada y saludos)
  fromName: 'Felipe',                  // Tu firma en la portada
  photo: 'assets/nosotros.jpg',        // Ruta de la foto para el Polaroid final
  music: 'assets/musica.mp3',          // Ruta de la música de fondo (loop suave)
  musicVolume: 0.22,                   // Volumen de la música (0.0 a 1.0)
  storageKey: 'navidad-nyc-progreso-v1'
};

/* ---------------------------------------------------------
   RUTAS DE TODOS LOS DIBUJOS (carpeta dibujos/)
   Puedes editar cualquier archivo .svg en Figma, Inkscape,
   Illustrator o un editor de texto, o cambiar aquí la ruta
   por una imagen .png / .jpg tuya.
   Abre "visor-dibujos.html" para verlos todos juntos.
   --------------------------------------------------------- */
window.DIBUJOS = {
  // Personajes
  snoopy:              'dibujos/snoopy.svg',
  snoopyCabeza:        'dibujos/snoopy-cabeza.svg',
  snoopyBufanda:       'dibujos/snoopy-bufanda.svg',
  emilio:              'dibujos/emilio.svg',
  candy:               'dibujos/candy.svg',
  candyCara:           'dibujos/candy-cara.svg',

  // Guiños
  spidermanColgado:    'dibujos/spiderman-colgado.svg',
  spidermanBalanceo:   'dibujos/spiderman-balanceo.svg',
  velociraptor:        'dibujos/velociraptor.svg',
  velociraptorVentana: 'dibujos/velociraptor-ventana.svg',
  grogu:               'dibujos/grogu.svg',
  estrellaMuerte:      'dibujos/estrella-muerte.svg',

  // Objetos navideños
  grinch:              'dibujos/grinch.svg',
  arbol:               'dibujos/arbol.svg',
  jengibre:            'dibujos/jengibre.svg',
  taxi:                'dibujos/taxi.svg',
  cafe:                'dibujos/cafe.svg',
  fotoPlaceholder:     'dibujos/foto-placeholder.svg',

  // Fachadas de las 3 estaciones
  estacionPasteleria:  'dibujos/estacion-pasteleria.svg',
  estacionRockefeller: 'dibujos/estacion-rockefeller.svg',
  estacionCentralPerk: 'dibujos/estacion-centralperk.svg',

  // Iconos de la pastelería
  iconoForma:          'dibujos/icono-forma.svg',
  iconoPisos:          'dibujos/icono-pisos.svg',
  iconoHorno:          'dibujos/icono-horno.svg',
  iconoBetun:          'dibujos/icono-betun.svg',
  iconoDecorar:        'dibujos/icono-decorar.svg',
  iconoDetalle:        'dibujos/icono-detalle.svg',
  iconoEntrega:        'dibujos/icono-entrega.svg',
  iconoReiniciar:      'dibujos/icono-reiniciar.svg',
  iconoEstrella:       'dibujos/icono-estrella.svg'
};

window.TEXTOS = {
  /* -------------------------------------------------------
     1. PORTADA (PANTALLA INICIAL)
     ------------------------------------------------------- */
  intro: {
    tituloHTML: 'Navidad en<br>Nueva York',
    dedicatoria: 'Para {herName} ❤️',
    subtitulo: 'Un tour navideño hecho para ti 🎄',
    firma: 'De {fromName}',
    saludoNuevo: '¡Hola, {herName}! Soy Snoopy y Emilio será mi copiloto. Te invitamos a un paseo navideño por Nueva York 🗽',
    saludoRegreso: '¡Qué bueno verte de nuevo, {herName}! Seguimos con nuestro paseo navideño 🐾',
    botonEmpezar: '¡Empezar! 🎄',
    botonContinuar: 'Continuar el tour 🎄',
    botonReiniciar: 'Empezar de nuevo'
  },

  /* -------------------------------------------------------
     2. MAPA DE NUEVA YORK
     ------------------------------------------------------- */
  map: {
    titulo: 'Nueva York en Navidad',
    botonRegalo: 'Ver mi regalo 🎁',
    estaciones: [
      { n: 1, name: 'Pastelería', place: 'West Village' },
      { n: 2, name: 'Rockefeller', place: 'Rockefeller Center' },
      { n: 3, name: 'Central Perk', place: 'La cafetería de Friends' }
    ],
    // Mensajes de Snoopy según cuántas estaciones lleva completadas (0, 1, 2 o 3)
    mensajesPorAvance: [
      '¡Toca la Pastelería para empezar! Hoy hay pasteles navideños por hornear 🍰',
      '¡Qué deliciosos quedaron esos pasteles! Ahora vamos a Rockefeller Center a ver el árbol 🎄',
      '¡Última parada! Central Perk nos espera con un cafecito y unas preguntas sobre nosotros ☕',
      '¡Lo lograste! Completaste todo el paseo y tu regalo ya está listo 🎁'
    ],
    estacionBloqueadaAnterior: '¡Uy! Primero visitemos la estación anterior 🔒',
    estacionBloqueadaLejana: '¡Jeje, aún no! Vamos en orden, una estación a la vez 🔒',
    caminando: '¡Vamos para allá! 🐾'
  },

  /* -------------------------------------------------------
     3. NIVEL 1: PASTELERÍA EN EL WEST VILLAGE
     ------------------------------------------------------- */
  bakery: {
    titulo: 'Pastelería · West Village',
    saludo: '¡Bienvenida a la pastelería! El pastel viaja por la banda: elige cada paso para armar igualito el pedido.',
    etiquetaPedido: 'Pedido #',
    botonReiniciar: 'Empezar de nuevo',
    botonEntregar: '¡Entregar!',
    botonHornear: '¡Hornear!',
    mensajeReinicio: '¡Empecemos de nuevo! Sin prisa, tú puedes.',
    estacionFinalTitulo: '¡Listo para entregar!',
    estacionFinalTexto: 'Revisa que tu pastel se vea igual que el pedido y pulsa ¡Entregar!',
    yaHorneadoTexto: '¡Ya está horneado! Puedes tocar cualquier estación de arriba si quieres cambiar algo.',
    horneando: '¡Horneando… huele a Navidad!',
    horneadoListo: '¡Ding! Pastel horneado y esponjosito.',
    listoParaEntregar: '¡Se ve delicioso! Cuando estés lista, toca “Entregar”.',
    siguientePedido: '¡Llegó otro pedido! Vamos con el pastel #{n}.',
    // Títulos de las estaciones en la banda
    estaciones: {
      shape:    { label: 'Forma',   title: 'Elige la forma del pastel' },
      tiers:    { label: 'Pisos',   title: '¿Cuántos pisos lleva?' },
      baked:    { label: 'Horno',   title: '¡Al horno con él!' },
      frosting: { label: 'Betún',   title: 'Elige el betún' },
      deco:     { label: 'Decorar', title: 'Elige lo que va arriba' },
      detail:   { label: 'Detalle', title: 'El toque navideño final' },
      deliver:  { label: 'Entrega' }
    },
    // Nombres de cada opción
    opciones: {
      shape:    { round: 'Redondo', square: 'Cuadrado', star: 'De estrella' },
      tiers:    { 1: '1 piso', 2: '2 pisos', 3: '3 pisos' },
      frosting: { vanilla: 'Vainilla', chocolate: 'Chocolate', strawberry: 'Fresa' },
      deco:     { berries: 'Fresas', sprinkles: 'Chispas navideñas', ginger: 'Muñeco de jengibre', star: 'Estrella dorada' },
      detail:   { lights: 'Foquitos navideños', ribbon: 'Listón rojo', snow: 'Nieve de azúcar' }
    },
    // Mensajes si entrega un pastel con algún detalle diferente
    popupErrorTitulo: '¡Casi, casi!',
    errores: {
      shape:    'Fíjate en la forma: el pedido es un pastel {valor}.',
      tiers:    'El pedido lleva {valor}.',
      frosting: 'El betún del pedido es de {valor}.',
      deco:     'La decoración que piden es: {valor}.',
      detail:   'El toque final del pedido son: {valor}.'
    },
    // Mensajes de festejo al entregar cada uno de los 3 pasteles
    festejos: [
      '¡Perfecto! Quedó idéntico al pedido.',
      '¡Qué pastel tan bonito! Te quedó increíble.',
      '¡Eres toda una chef pastelera! Quedó espectacular.'
    ],
    // Ventana al terminar los 3 pasteles
    modalTitulo: '¡Pastelería completada!',
    modalTexto: 'Hiciste 3 pasteles navideños perfectos. Se desbloqueó la Estación 2: Rockefeller Center 🎄',
    modalBoton: 'Ir al mapa 🗺️'
  },

  /* -------------------------------------------------------
     4. NIVEL 2: MEMORAMA EN ROCKEFELLER CENTER
     ------------------------------------------------------- */
  memory: {
    titulo: 'Rockefeller Center',
    saludo: '¡El árbol de Rockefeller brilla! Voltea las cartas y encuentra las 9 parejas 🎄',
    etiquetaParejas: 'Parejas:',
    etiquetaSinPrisa: 'Sin prisa 🐾',
    cartas: {
      tree: 'Árbol',
      cake: 'Pastel',
      ginger: 'Jengibre',
      grinch: 'El Grinch',
      snoopy: 'Snoopy',
      wood: 'Emilio',
      candy: 'Candy',
      taxi: 'Taxi',
      coffee: 'Café'
    },
    aciertos: [
      '¡Pareja de {nombre}! 💕',
      '¡Eso es! Encontraste a {nombre} ⭐',
      '¡Qué buena memoria tienes! ✨ ({nombre})',
      '¡Muy bien! Pareja de {nombre} 🎄'
    ],
    fallos: [
      '¡Casi! Esas no son pareja, inténtalo otra vez 😊',
      'Mmm, esas no van juntas. ¡Tú puedes! 🌟',
      '¡Ups! Memoriza dónde quedaron 👀'
    ],
    victoria: '¡Las 9 parejas! Eres una campeona de la memoria 🏆',
    modalTitulo: '¡Memorama completado!',
    modalTexto: 'Encontraste todas las parejas. Se desbloqueó la Estación 3: Central Perk ☕',
    modalBoton: 'Ir al mapa 🗺️'
  },

  /* -------------------------------------------------------
     5. NIVEL 3: QUIZ EN CENTRAL PERK
     ------------------------------------------------------- */
  quiz: {
    titulo: 'Central Perk',
    saludo: '¡Bienvenida a Central Perk! Son 7 preguntas sobre nosotros. No hay castigo si fallas ☕',
    siguientePregunta: 'Pregunta {n}, ¡vamos! ☕',
    ultimaPregunta: '¡Última pregunta! Esta es la más importante 💖',
    notaAhorcado: 'Sin límite de errores: ¡no puedes perder! 😉',
    botonSiguiente: 'Siguiente ➜',
    botonPremio: 'Ver mi premio 🎁',
    popupCorrectoTitulo: '¡Correcto! 🎉',
    popupAhorcadoTitulo: '¡Correcto! 🎬',
    popupFalloTitulo: 'Mmm… 🤔',
    popupLetraFalloTitulo: 'Esa no está…',
    popupTrampaTitulo: '¡Ups! 😏',
    popupSorpresaTitulo: '¡Sorpresa! 🎉',
    mensajeTrampaFinal: '¡Jajaja! Era una trampita 😘',
    mensajeSorpresaFinal: '¡Ninguna es correcta porque son TODAS las anteriores (y me quedé corto)! ❤️',
    // Mensajes aleatorios al acertar (si la pregunta no tiene su propio "ok")
    aciertos: [
      '¡Correcto! Qué bien nos conocemos 🎉',
      '¡Eso es! Sabía que te la sabías ⭐',
      '¡Bingo! Eres increíble 😍',
      '¡Exacto! Qué lista eres 💕'
    ],
    // Mensajes aleatorios al equivocarse
    fallos: [
      'Mmm, esa no era 😅 ¡Prueba con otra!',
      '¡Casi! Inténtalo de nuevo 🌟',
      'Ups, no es esa. ¡Tú puedes! 💪',
      'Esa no, ¡pero sigue, sin presión! 🐾'
    ],
    // Mensajes del ahorcado al acertar o fallar una letra
    ahorcadoAcierto: [
      '¡Esa letra sí está! 🎉',
      '¡Muy bien! Sigue así ⭐',
      '¡Bien ahí! 💕'
    ],
    ahorcadoFallo: [
      '¡Pero no pasa nada! 🌟',
      '¡Prueba otra letra! 🐾',
      'Sin límite de intentos 😉'
    ],
    // Mensajes traviesos de la pregunta 7 (antes de elegir la 4ta opción)
    trampasFinal: [
      'Mmm... intenta otra 😏',
      'Nop, esa tampoco 🤭',
      '¡Casi! Pero no... prueba otra 😜',
      'Ay, qué cerquita... pero sigue intentando 💛'
    ],
    // Las 7 preguntas del quiz (puedes editar texto, opciones, respuestas o pistas)
    // answer: índice de la opción correcta empezando en 0 (0=A, 1=B, 2=C, 3=D)
    preguntas: [
      {
        type: 'mc',
        q: '¿Cuál de estas es mi raza de perro favorita?',
        options: ['Labradores', 'Golden Retriever', 'Chihuahuas', 'Schnauzer'],
        answer: 1
      },
      {
        type: 'hangman',
        q: '¿Cuál fue la primera película que vimos juntos?',
        word: 'KLARA Y EL SOL',
        hint: 'Pista: empieza con K',
        hint2: 'Pista 2: es sobre una robot muy tierna que adora el sol 🤖☀️',
        ok: '¡Correcto! Aunque quién sabe de qué trató, la neta ni supimos qué vimos 😂'
      },
      {
        type: 'mc',
        tag: 'Para fans de Morat 🎸',
        q: '¿Qué fecha especial menciona la canción «Cómo te atreves» en la parte de “y ni siquiera me pensaste un...”?',
        options: ['14 de febrero', '29 de febrero', '24 de diciembre', '1 de enero'],
        answer: 1
      },
      {
        type: 'mc',
        q: '¿Cuál es el tiempo exacto para hacer palomitas sin que se quemen?',
        options: [
          '1 minuto 30 segundos',
          '2 minutos 20 segundos',
          '3 minutos y que sea lo que Dios quiera',
          '5 minutos para que queden crujientes'
        ],
        answer: 1,
        ok: '¡Exacto! Ya aprendimos la lección 🍿🔥'
      },
      {
        type: 'mc',
        q: '¿Qué Snoopy nos salieron cuando fuimos a Burger King?',
        options: [
          'Snoopy Hoguera y Snoopy Reno',
          'Snoopy Hoguera y Cool Snoopy',
          'Snoopy Navideño y Snoopy de Año Nuevo 2027',
          'Snoopy Chef y Snoopy Astronauta'
        ],
        answer: 1
      },
      {
        type: 'mc',
        tag: 'Para fans de Friends ☕',
        q: 'En el episodio de Navidad donde no quedan trajes de Santa, ¿de qué se disfraza Ross para sorprender a Ben?',
        options: ['De reno gigante', 'De duende de Central Perk', 'Del Armadillo Navideño', 'De pingüino'],
        answer: 2
      },
      {
        type: 'final',
        q: '¿Por qué te mereces este regalo?',
        options: [
          'Porque eres muy hermosa',
          'Porque siempre me la paso súper bien contigo',
          'Porque eres súper creativa e inteligente',
          'Porque me encantás'
        ]
      }
    ]
  },

  /* -------------------------------------------------------
     6. PANTALLA FINAL (POSTAL NAVIDEÑA)
     ------------------------------------------------------- */
  final: {
    sello: '¡Feliz Navidad!',
    piePolaroid: 'Nosotros · Navidad 2026 ❤️',
    placeholderFoto: 'Aquí va nuestra foto 📸',
    titulo: '¡Completaste tu tour navideño! 🎄✨',
    mensaje: 'Has desbloqueado tu regalo. Voltea a ver a tu novio para reclamarlo. Te quiero mucho ❤️',
    botonMapa: '🗺️ Volver al mapa',
    botonRepetir: '🔁 Jugar otra vez'
  }
};
