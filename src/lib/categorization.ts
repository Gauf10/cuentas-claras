interface ReglaCategoria {
  patron: RegExp;
  categoria: string;
}

export const REGLAS_CATEGORIZACION: ReglaCategoria[] = [
  // Alimentación
  { patron: /supermercado/i, categoria: 'Alimentación' },
  { patron: /carrefour/i, categoria: 'Alimentación' },
  { patron: /coto/i, categoria: 'Alimentación' },
  { patron: /dia\b/i, categoria: 'Alimentación' },
  { patron: /almacen/i, categoria: 'Alimentación' },
  { patron: /delivery/i, categoria: 'Alimentación' },
  { patron: /comida/i, categoria: 'Alimentación' },
  { patron: /verduleria/i, categoria: 'Alimentación' },
  { patron: /carniceria/i, categoria: 'Alimentación' },
  { patron: /panaderia/i, categoria: 'Alimentación' },
  { patron: /fiambreria/i, categoria: 'Alimentación' },
  { patron: /jumbo/i, categoria: 'Alimentación' },
  { patron: /disco/i, categoria: 'Alimentación' },
  { patron: /changomas/i, categoria: 'Alimentación' },
  { patron: /vea/i, categoria: 'Alimentación' },
  { patron: /libertad/i, categoria: 'Alimentación' },

  // Ocio
  { patron: /restaurant/i, categoria: 'Ocio' },
  { patron: /restaurante/i, categoria: 'Ocio' },
  { patron: /cine/i, categoria: 'Ocio' },
  { patron: /teatro/i, categoria: 'Ocio' },
  { patron: /recital/i, categoria: 'Ocio' },
  { patron: /bar\b/i, categoria: 'Ocio' },
  { patron: /pub/i, categoria: 'Ocio' },
  { patron: /entretenimiento/i, categoria: 'Ocio' },
  { patron: /salida/i, categoria: 'Ocio' },
  { patron: /bowling/i, categoria: 'Ocio' },
  { patron: /paintball/i, categoria: 'Ocio' },
  { patron: /escape/i, categoria: 'Ocio' },
  { patron: /heladeria/i, categoria: 'Ocio' },
  { patron: /cafe/i, categoria: 'Ocio' },
  { patron: /cafeteria/i, categoria: 'Ocio' },
  { patron: /mcdonald/i, categoria: 'Ocio' },
  { patron: /burger/i, categoria: 'Ocio' },
  { patron: /starbucks/i, categoria: 'Ocio' },

  // Educación
  { patron: /colegio/i, categoria: 'Educación' },
  { patron: /universidad/i, categoria: 'Educación' },
  { patron: /curso/i, categoria: 'Educación' },
  { patron: /libro/i, categoria: 'Educación' },
  { patron: /educacion/i, categoria: 'Educación' },
  { patron: /escuela/i, categoria: 'Educación' },
  { patron: /matricula/i, categoria: 'Educación' },
  { patron: /cuota\s*escolar/i, categoria: 'Educación' },
  { patron: /utiles/i, categoria: 'Educación' },

  // Salud
  { patron: /farmacia/i, categoria: 'Salud' },
  { patron: /hospital/i, categoria: 'Salud' },
  { patron: /medico/i, categoria: 'Salud' },
  { patron: /médico/i, categoria: 'Salud' },
  { patron: /dentista/i, categoria: 'Salud' },
  { patron: /odontolog/i, categoria: 'Salud' },
  { patron: /laboratorio/i, categoria: 'Salud' },
  { patron: /estudio/i, categoria: 'Salud' },
  { patron: /obra\s*social/i, categoria: 'Salud' },
  { patron: /prepaid/i, categoria: 'Salud' },
  { patron: /clinica/i, categoria: 'Salud' },
  { patron: /sanatorio/i, categoria: 'Salud' },
  { patron: /medicamento/i, categoria: 'Salud' },
  { patron: /drogueria/i, categoria: 'Salud' },

  // Servicios
  { patron: /luz/i, categoria: 'Servicios' },
  { patron: /gas/i, categoria: 'Servicios' },
  { patron: /internet/i, categoria: 'Servicios' },
  { patron: /spotify/i, categoria: 'Servicios' },
  { patron: /netflix/i, categoria: 'Servicios' },
  { patron: /telefon/i, categoria: 'Servicios' },
  { patron: /seguro/i, categoria: 'Servicios' },
  { patron: /suscripcion/i, categoria: 'Servicios' },
  { patron: /impuesto/i, categoria: 'Servicios' },
  { patron: /cable/i, categoria: 'Servicios' },
  { patron: /edeno\s*copel/i, categoria: 'Servicios' },
  { patron: /edenor/i, categoria: 'Servicios' },
  { patron: /telecom/i, categoria: 'Servicios' },
  { patron: /personal/i, categoria: 'Servicios' },
  { patron: /movistar/i, categoria: 'Servicios' },
  { patron: /claro/i, categoria: 'Servicios' },

  // Hogar
  { patron: /limpieza/i, categoria: 'Hogar' },
  { patron: /casa/i, categoria: 'Hogar' },
  { patron: /hogar/i, categoria: 'Hogar' },
  { patron: /mantenimiento/i, categoria: 'Hogar' },
  { patron: /electricista/i, categoria: 'Hogar' },
  { patron: /plomero/i, categoria: 'Hogar' },
  { patron: /mueble/i, categoria: 'Hogar' },
  { patron: /decoracion/i, categoria: 'Hogar' },
  { patron: /jardin/i, categoria: 'Hogar' },
  { patron: /casa\s*rus/i, categoria: 'Hogar' },
  { patron: /easy/i, categoria: 'Hogar' },
  { patron: /sodimac/i, categoria: 'Hogar' },

  // Viajes
  { patron: /avion/i, categoria: 'Viajes' },
  { patron: /aerolinea/i, categoria: 'Viajes' },
  { patron: /hotel/i, categoria: 'Viajes' },
  { patron: /booking/i, categoria: 'Viajes' },
  { patron: /viaje/i, categoria: 'Viajes' },
  { patron: /airbnb/i, categoria: 'Viajes' },
  { patron: /alaula/i, categoria: 'Viajes' },
  { patron: /pasaje/i, categoria: 'Viajes' },
  { patron: /nautilus/i, categoria: 'Viajes' },

  // Talleres
  { patron: /taller/i, categoria: 'Talleres' },
  { patron: /clase/i, categoria: 'Talleres' },
  { patron: /actividad/i, categoria: 'Talleres' },
];

export function categorizarPorDescripcion(descripcion: string): string {
  const desc = descripcion.toLowerCase();
  for (const regla of REGLAS_CATEGORIZACION) {
    if (regla.patron.test(desc)) {
      return regla.categoria;
    }
  }
  return 'Otros';
}
