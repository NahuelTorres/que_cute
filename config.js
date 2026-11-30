/* =====================================================
   ✏️ CONFIG.JS — TODO lo que cambia del negocio está acá.
   No hace falta tocar app.js ni styles.css para el día a día.
   ===================================================== */
window.CONFIG = {
  negocio: {
    nombre: 'Qué Cute Salta',
    ciudad: 'Salta',
    instagram: 'quecute.salta',
    whatsapp: '5493875112828',      // 549 + código de área + número (sin 0 ni 15)
    whatsappVisible: '387 511 2828'
  },

  // ✏️ Agregar un servicio = agregar un bloque. Se dibuja solo en toda la web.
  servicios: [
    { id: 'semi', icono: '💅', nombre: 'Esmaltado semipermanente', precio: 12000, duracion: 90,  desc: 'Color impecable y brillo que dura semanas.' },
    { id: 'kap',  icono: '🎀', nombre: 'Kapping',                  precio: 15000, duracion: 120, desc: 'Refuerzo para tus uñas naturales.' },
    { id: 'poly', icono: '✨', nombre: 'Esculpidas en polygel',    precio: 20000, duracion: 150, desc: 'Largo y forma a tu gusto.' }
  ],

  agenda: {
    diasAtencion: [1, 2, 3, 4, 5, 6],                  // 0=Dom ... 6=Sáb
    horarios: ['10:00', '12:00', '14:00', '16:00', '18:00'],
    diasAdelante: 27,                                   // 4 semanas
    diasLibres: [],                                     // ['2026-12-25']
    ocupados: []                                        // ['2026-12-05 14:00']  (turnos ya tomados)
  },

  // ✏️ Fotos de tus trabajos: poné los nombres de archivo (subilos al repo) o links. Vacío = sección oculta.
  galeria: [
    // 'fotos/trabajo1.jpg',
  ]
};
