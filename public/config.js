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
      { src: "img/inicio/derecha-3-1600.jpg", srcset: "img/inicio/derecha-3-800.jpg 800w, img/inicio/derecha-3-1200.jpg 1200w, img/inicio/derecha-3-1600.jpg 1600w, img/inicio/derecha-3-2400.jpg 2400w" },
      { src: "img/inicio/derecha-4-1600.jpg", srcset: "img/inicio/derecha-4-800.jpg 800w, img/inicio/derecha-4-1200.jpg 1200w, img/inicio/derecha-4-1600.jpg 1600w, img/inicio/derecha-4-2400.jpg 2400w" },
      { src: "img/inicio/derecha-5-1600.jpg", srcset: "img/inicio/derecha-5-800.jpg 800w, img/inicio/derecha-5-1200.jpg 1200w, img/inicio/derecha-5-1600.jpg 1600w, img/inicio/derecha-5-2400.jpg 2400w" },
      { src: "img/inicio/derecha-6-1600.jpg", srcset: "img/inicio/derecha-6-800.jpg 800w, img/inicio/derecha-6-1200.jpg 1200w, img/inicio/derecha-6-1600.jpg 1600w, img/inicio/derecha-6-2400.jpg 2400w" },
      { src: "img/inicio/derecha-7-1600.jpg", srcset: "img/inicio/derecha-7-800.jpg 800w, img/inicio/derecha-7-1200.jpg 1200w, img/inicio/derecha-7-1600.jpg 1600w, img/inicio/derecha-7-2400.jpg 2400w" },
      { src: "img/inicio/derecha-8-1600.jpg", srcset: "img/inicio/derecha-8-800.jpg 800w, img/inicio/derecha-8-1200.jpg 1200w, img/inicio/derecha-8-1600.jpg 1600w, img/inicio/derecha-8-2400.jpg 2400w" }
    ],
    segundos: 5             // tiempo que se ve cada foto
  },
  // Sección Marcas: tarjetas en este orden. El logo va en public/img/marcas/.
  // El nombre tiene que coincidir con el campo "Marca" de las piezas para poder filtrar.
  // Ejemplo: { nombre: "Thonet", logo: "img/marcas/thonet.png", filosofia: "Dos o tres frases.", imagenes: ["img/marcas/thonet-1.jpg", "img/marcas/thonet-2.jpg"] },
  // imagenes: hasta 3 fotos que se ven debajo del texto.
  marcas: [
    { nombre: "Vila Hermanos", logo: "img/marcas/vila-hermanos.svg",
      filosofia: "Perfumistas del hogar desde 1884. Crean fragancias propias para velas decorativas, difusores y sprays de ambiente, elaborados con materias nobles y naturales y con una tradición de calidad que pasa de generación en generación." },
    { nombre: "Cerabella", logo: "https://cerabella.com/wp-content/uploads/2017/04/logo-cerabella.png",
      filosofia: "Velas hechas en Barcelona desde 1862. Lo que empezó como un pequeño obrador de cirios en el Raval sigue, cinco generaciones después, en manos de la misma familia. Su oficio es manual y pausado, y cada vela se cuida en forma, color y perfume." },
    { nombre: "Maison de Vacances", logo: "https://www.maisondevacances.com/wp-content/uploads/2020/01/logo-mdv-150x150.png",
      filosofia: "Decoración, iluminación y ropa de mesa con el espíritu de una casa de vacaciones. Colecciones como Smart & Boho o Gypset mezclan color, textura y un aire bohemio y relajado." },
    { nombre: "Zahati", logo: "https://zahati.com/cdn/shop/files/LOGO_ZAHATI2.svg",
      filosofia: "Sombreros y bolsos hechos a mano en Gata de Gorgos (Alicante) desde 1920. Más de cien años trenzando fibras naturales como la paja de trigo, con materias primas locales y un diseño sostenible que une tradición, arquitectura y naturaleza." },
    { nombre: "Vical", logo: "https://www.vicalhome.com/modules/nux_lateralHeaderMenu/views/img/logo-vical.svg",
      filosofia: "Muebles artesanales nacidos en 1950 entre el mimbre, la madera y la cestería, en l'Olleria (Valencia). Buscan la belleza en lo imperfecto y lo sencillo, y la mitad de lo que crean nace de reutilizar y transformar muebles y maderas que tuvieron otra vida." },
    { nombre: "Pomax", logo: "img/marcas/pomax.png",
      filosofia: "Empresa familiar belga que crea colecciones desde 1993. Creen que una casa cuenta la historia de quienes la habitan, por eso hacen piezas auténticas, no perfectas, con materiales honestos y naturales pensados para durar generaciones." },
    { nombre: "Tine K Home", logo: "https://www.tinekhome.com/static/svg/tinekhome_logo_black.6eb36af44dd9.svg",
      filosofia: "Diseño danés fundado en 1999 por Tine Kjeldsen y Jacob Fossum. Piezas naturales y hechas a mano en talleres artesanos, de líneas limpias y colecciones atemporales donde mandan el color y el material, muchas veces reciclado o recuperado." },
    { nombre: "Costa Nova", logo: "https://es.costanova.com/cdn/shop/files/logo-costanova_1.svg",
      filosofia: "Vajilla de gres fino hecha en Portugal, en la tradición cerámica europea. Celebran la vida alrededor de la mesa con piezas elegantes pensadas para pasar de generación en generación, y con su Ecogres® aprovechan excedentes cerámicos para ser más sostenibles." }
  ]
};
