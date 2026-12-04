// Configuración pública de la web. Estas claves PUEDEN estar en el navegador:
// la clave "anon" de Supabase solo deja leer el catálogo y apuntarse a avisos.
// Si supabaseUrl está vacío, la web muestra las piezas de ejemplo (modo demostración).
window.MHOGAR = {
  supabaseUrl: "https://iulutffswraaargezrdl.supabase.co",  // Supabase → Project URL
  supabaseAnonKey: "sb_publishable_19BaJAqsnMYMfFlm61W0MA_YuJnGxCB",  // Supabase → Project Settings → API Keys → Publishable key (sb_publishable_…) o la anon antigua
  whatsapp: "34600000000",  // número con prefijo de país, sin espacios ni +
  shipCost: 25,             // € de envío a domicilio (igual que SHIP_COST_CENTS / 100)
  shipFreeFrom: 80,         // € a partir de los que el envío es gratis (igual que SHIP_FREE_FROM_CENTS / 100)
  // Sección de dos imágenes del inicio. Las fotos van en public/img/inicio/.
  // Sin fotos, se ven dibujos de ejemplo.
  portada: {
    izquierda: {            // foto fija (varios tamaños: el navegador baja el que necesita)
      src: "img/inicio/izquierda-1600.jpg",
      srcset: "img/inicio/izquierda-800.jpg 800w, img/inicio/izquierda-1200.jpg 1200w, img/inicio/izquierda-1600.jpg 1600w, img/inicio/izquierda-2400.jpg 2400w"
    },
    derecha: [              // fotos que van cambiando, en este orden
      { src: "img/inicio/derecha-1-1600.jpg", srcset: "img/inicio/derecha-1-800.jpg 800w, img/inicio/derecha-1-1200.jpg 1200w, img/inicio/derecha-1-1600.jpg 1600w, img/inicio/derecha-1-2400.jpg 2400w" },
      { src: "img/inicio/derecha-2-1600.jpg", srcset: "img/inicio/derecha-2-800.jpg 800w, img/inicio/derecha-2-1200.jpg 1200w, img/inicio/derecha-2-1600.jpg 1600w, img/inicio/derecha-2-2400.jpg 2400w" },
      { src: "img/inicio/derecha-3-1600.jpg", srcset: "img/inicio/derecha-3-800.jpg 800w, img/inicio/derecha-3-1200.jpg 1200w, img/inicio/derecha-3-1600.jpg 1600w, img/inicio/derecha-3-2400.jpg 2400w" }
    ],
    segundos: 5             // tiempo que se ve cada foto
  },
  // Sección Marcas: tarjetas en este orden. El logo va en public/img/marcas/.
  // El nombre tiene que coincidir con el campo "Marca" de las piezas para poder filtrar.
  // Ejemplo: { nombre: "Thonet", logo: "img/marcas/thonet.png", filosofia: "Dos o tres frases." },
  marcas: [
  ]
};
