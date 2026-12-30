export interface MaquetadoDemo {
  slug: string;
  url: string;
  businessName: string;
  vertical: string;
  location: string;
  styleName: string;
  headline: string;
  summary: string;
  image: string;
  imageAlt: string;
  highlights: string[];
  palette: string[];
}

export const maquetados: MaquetadoDemo[] = [
  {
    slug: 'estetica',
    url: '/Proyectos/maquetados/estetica/',
    businessName: 'Coqueta y Café',
    vertical: 'Estética & Studio Boutique',
    location: 'Roma Norte, CDMX',
    styleName: 'Editorial cálido (arena y terracota)',
    headline: 'Catálogo de servicios y agendado guiado por WhatsApp',
    summary:
      'Rediseño completo de la plantilla inicial con precios claros en MXN, detalle de duración por servicio y selector de fecha y turno listo para confirmar.',
    image: '/assets/demos/estetica-hero.jpg',
    imageAlt: 'Interior cálido de estética boutique con estaciones de madera y luz natural',
    highlights: ['Catálogo con precios MXN', 'Selector de cita por servicio', 'Resumen directo a WhatsApp'],
    palette: ['#F5F2EE', '#30272D', '#CE8B70'],
  },
  {
    slug: 'barberia',
    url: '/Proyectos/maquetados/barberia/',
    businessName: 'Navaja & Oficio',
    vertical: 'Barbería Clásica & Grooming',
    location: 'Narvarte, CDMX',
    styleName: 'Oscuro de taller y contraste cobalto',
    headline: 'Reserva por barbero, servicio y horario en menos de 30 segundos',
    summary:
      'Estética nocturna sobria con tarifas transparentes, selección de barbero disponible y horario en un clic pensado para uso desde el celular.',
    image: '/assets/demos/barberia-hero.jpg',
    imageAlt: 'Interior de barbería clásica en tonos oscuros con sillón de piel e iluminación cálida',
    highlights: ['Selección de barbero', 'Tarifario monoespaciado', 'Reserva en un toque'],
    palette: ['#0D0E12', '#F3F0E9', '#2440F0'],
  },
  {
    slug: 'consultorio',
    url: '/Proyectos/maquetados/consultorio/',
    businessName: 'Clínica Alba',
    vertical: 'Consultorio Dental & Médico',
    location: 'Del Valle, CDMX',
    styleName: 'Médico sereno (azul marea y niebla)',
    headline: 'Presencia clínica que genera confianza y filtra primeras consultas',
    summary:
      'Especialidades médicas, guía clara para primera visita, preguntas frecuentes y pre-registro de consulta por especialidad sin saturar al paciente.',
    image: '/assets/demos/consultorio-hero.jpg',
    imageAlt: 'Consultorio dental contemporáneo con pared azul grisáceo y escritorio de nogal',
    highlights: ['Directorio por especialidad', 'Guía de primera visita', 'Solicitud de valoración'],
    palette: ['#0B2340', '#E4ECF2', '#FFB46A'],
  },
  {
    slug: 'cafeteria',
    url: '/Proyectos/maquetados/cafeteria/',
    businessName: 'Comal y Tueste',
    vertical: 'Cafetería & Menú Digital QR',
    location: 'Coyoacán, CDMX',
    styleName: 'Gastronómico vibrante (crema y espresso)',
    headline: 'Menú QR ultrarrápido con filtro por categoría y armado de pedido',
    summary:
      'Pensado para abrir al instante al escanear un código QR en mesa: pestañas por horario, etiquetas sin TACC/vegano y resumen rápido para ordenar.',
    image: '/assets/demos/cafeteria-hero.jpg',
    imageAlt: 'Mesa de cafetería mexicana con café de especialidad, pan artesanal y chilaquiles',
    highlights: ['Filtro instantáneo por categoría', 'Armado rápido de orden', 'Optimizado para QR móvil'],
    palette: ['#FFE6C7', '#2A0E07', '#FF8A3D'],
  },
  {
    slug: 'taller',
    url: '/Proyectos/maquetados/taller/',
    businessName: 'Taller Norte',
    vertical: 'Servicio Automotriz & Diagnóstico',
    location: 'Naucalpan / Norte CDMX',
    styleName: 'Técnico industrial (pino oscuro y avena)',
    headline: 'Cotizador por servicio y recepción ordenada de unidades',
    summary:
      'Transparencia técnica para talleres especializados: estimador interactivo de mantenimiento por kilometraje y captura de placa/modelo en segundos.',
    image: '/assets/demos/taller-hero.jpg',
    imageAlt: 'Taller automotriz limpio con escáner digital junto a motor moderno',
    highlights: ['Estimador de mantenimiento', 'Checklist por kilometraje', 'Ficha rápida para taller'],
    palette: ['#195747', '#F5F2E8', '#9F422C'],
  },
];
