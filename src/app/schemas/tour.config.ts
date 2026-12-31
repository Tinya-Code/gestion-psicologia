import type { TourConfig } from '@tinya-code/gas-admin-ui';

export const CLINIC_TOUR: TourConfig = {
  id: 'gestor-clinico-v3',
  autoStart: true,
  showTrigger: true,
  triggerLabel: 'Guía rápida',
  showViewGuideButton: true,
  steps: [
    // ── Onboarding exclusivo para Licenciadas (staff) ─────────────────────
    {
      id: 'staff-welcome',
      roles: ['staff'],
      title: 'Bienvenida a tu espacio clínico',
      body: 'Este espacio muestra únicamente a tus pacientes y sus sesiones. Esta guía rápida te orienta sobre tu flujo de trabajo diario y de los sábados.',
      actionHint: 'En cualquier pantalla podrás abrir «Guía de esta vista» arriba a la derecha.',
    },
    {
      id: 'staff-dashboard',
      target: 'nav:dashboard',
      route: '/dashboard',
      roles: ['staff'],
      title: '1. Tu Resumen',
      body: 'Consulta cuántos pacientes tienes activos, cuántas sesiones están por planificar y si Dirección dejó indicaciones pendientes por revisar.',
      actionHint: 'Haz clic directamente sobre cualquier fila del bloque de indicaciones para abrir la sesión.',
    },
    {
      id: 'staff-patients',
      target: 'nav:patients',
      route: '/patients',
      roles: ['staff'],
      title: '2. Mis Pacientes',
      body: 'Registra a cada paciente con su fecha de nacimiento, terapia, objetivo general y paquete (8, 16 o 24 sesiones, o modalidad individual).',
      actionHint: 'Al guardar el paciente se crean automáticamente sus sesiones base.',
    },
    {
      id: 'staff-create-patient',
      target: 'list:create',
      route: '/patients',
      roles: ['staff'],
      title: '3. Crear ficha con plan automático',
      body: 'Usa el botón «Crear Paciente» para dar de alta una ficha. El sistema calcula la edad/etapa y programa las sesiones según la frecuencia semanal.',
      actionHint: 'Después solo tendrás que completar tema y actividad en cada sesión.',
    },
    {
      id: 'staff-sessions',
      target: 'nav:sessions',
      route: '/sessions',
      roles: ['staff'],
      title: '4. Mis Sesiones',
      body: 'Planifica los sábados en una sola vista: verás el objetivo del paciente arriba, los campos de tema/actividad y el estado de asistencia.',
      actionHint: 'En el menú de tres puntos (⋮) de cada fila tienes Edición rápida y Duplicar sesión.',
    },
    {
      id: 'staff-calendar',
      target: 'nav:sessions:calendario',
      route: '/sessions/calendario',
      roles: ['staff'],
      title: '5. Mi Calendario',
      body: 'Visualiza tus sesiones programadas por mes, semana, día o agenda. Haz clic en una sesión existente para editarla o en «Programar sesión» para añadir una nueva.',
      actionHint: 'Filtra por estado con los chips superiores para detectar pendientes o reprogramaciones.',
    },
    {
      id: 'staff-support',
      target: 'support-trigger',
      roles: ['staff'],
      title: 'Soporte y guías por vista',
      body: 'Si tienes dudas técnicas puedes escribirnos por WhatsApp desde aquí. Repite este recorrido cuando quieras con «Guía rápida».',
      actionHint: 'Recuerda: cada pantalla tiene su propia «Guía de esta vista» detallada.',
    },
    {
      id: 'staff-notifications-install',
      target: 'notifications-trigger',
      roles: ['staff'],
      title: 'Notificaciones y acceso como app',
      body: 'Aquí recibirás alertas cada vez que Dirección deje un feedback u observación en tus sesiones. Abre la campana y pulsa «Activar alertas en este dispositivo».',
      actionHint: 'Para usarla como app en tu celular o PC, elige «Instalar app» o «Agregar a pantalla de inicio» en el menú de tu navegador.',
    },

    // ── Onboarding exclusivo para Directora Clínica / Super Admin ─────────
    {
      id: 'admin-welcome',
      roles: ['admin', 'superadmin'],
      title: 'Bienvenida al panel de Dirección',
      body: 'Tienes visibilidad completa sobre el equipo de licenciadas, todos los pacientes y las sesiones del centro para supervisar y dejar feedback.',
      actionHint: 'Cada pantalla incluye su botón «Guía de esta vista» arriba a la derecha.',
    },
    {
      id: 'admin-dashboard',
      target: 'nav:dashboard',
      route: '/dashboard',
      roles: ['admin', 'superadmin'],
      title: '1. Resumen ejecutivo',
      body: 'Revisa de un vistazo licenciadas activas, pacientes totales, sesiones asistidas, indicaciones emitidas y el avance de planificación por profesional.',
      actionHint: 'Desde la tabla por licenciada puedes saltar directo a sus pacientes filtrados.',
    },
    {
      id: 'admin-patients',
      target: 'nav:patients',
      route: '/patients',
      roles: ['admin', 'superadmin'],
      title: '2. Pacientes del centro',
      body: 'Consulta cualquier ficha clínica filtrando por licenciada, terapia o estado activo. Dentro de cada ficha verás sesiones, evolución, familia, recomendaciones e historial.',
      actionHint: 'Usa «Ver» para abrir la ficha completa y el menú (⋮) para editar o gestionar registros.',
    },
    {
      id: 'admin-sessions',
      target: 'nav:sessions',
      route: '/sessions',
      roles: ['admin', 'superadmin'],
      title: '3. Sesiones y Supervisión',
      body: 'Accede a las sesiones de todas las licenciadas para revisar lo planificado y registrar observación interna y feedback de Dirección.',
      actionHint: 'El feedback queda visible al instante en el resumen y la sesión de la licenciada.',
    },
    {
      id: 'admin-filters',
      target: 'list:filters',
      route: '/sessions',
      roles: ['admin', 'superadmin'],
      title: '4. Filtros de supervisión',
      body: 'Combina licenciada, paciente, fecha exacta, estado de planificación y asistencia para ubicar una sesión en segundos.',
      actionHint: 'Usa «Limpiar filtros» para volver al listado completo.',
    },
    {
      id: 'admin-calendar',
      target: 'nav:sessions:calendario',
      route: '/sessions/calendario',
      roles: ['admin', 'superadmin'],
      title: '5. Calendario de Sesiones',
      body: 'Explora la agenda del centro en modo mes, semana, día o agenda. Al tocar una sesión programada se abre el panel lateral para supervisarla.',
      actionHint: 'Usa «Programar sesión» o el ícono (+) de un día solo cuando necesites crear una nueva.',
    },
    {
      id: 'admin-users',
      target: 'nav:users',
      route: '/users',
      roles: ['admin', 'superadmin'],
      title: '6. Equipo y roles',
      body: 'Alta y administración de licenciadas y correos de Google autorizados. Cada licenciada solo accede a sus propios pacientes.',
      actionHint: 'Desde el menú (⋮) de una licenciada puedes ir directo a «Ver pacientes».',
    },
    {
      id: 'admin-support',
      target: 'support-trigger',
      roles: ['admin', 'superadmin'],
      title: 'Soporte y guías contextuales',
      body: 'Accede a soporte por WhatsApp o repite este recorrido cuando lo necesites con «Guía rápida».',
      actionHint: 'Revisa el último paso para configurar alertas.',
    },
    {
      id: 'admin-notifications-install',
      target: 'notifications-trigger',
      roles: ['admin', 'superadmin'],
      title: 'Notificaciones y acceso como app',
      body: 'La campana centraliza los avisos del centro. Cuando dejes feedback u observaciones en una sesión, la licenciada recibirá la alerta automáticamente.',
      actionHint: 'Puedes instalar el panel como app desde el menú de tu navegador («Instalar app» o «Agregar a pantalla de inicio»).',
    },
  ],
  viewGuides: [
    // ── Resumen / Dashboard ───────────────────────────────────────────────
    {
      id: 'guide-dashboard-staff',
      routes: ['/dashboard'],
      label: 'Guía del resumen',
      roles: ['staff'],
      steps: [
        {
          id: 'ds-1',
          title: 'Tus indicadores clave',
          body: 'Las tarjetas superiores muestran tus pacientes activos, sesiones asistidas y cuántas sesiones siguen «Por planificar».',
          actionHint: 'Tu objetivo habitual de los sábados es dejar «Por planificar» en 0.',
        },
        {
          id: 'ds-2',
          title: 'Indicaciones y observaciones de Dirección',
          body: 'Cuando la Directora Clínica deja feedback u observación en una sesión, aparece aquí en una lista prioritaria junto con un aviso superior.',
          actionHint: 'Haz clic en la fila para revisar la indicación y ajustar tu plan.',
        },
        {
          id: 'ds-3',
          title: 'Accesos rápidos',
          body: 'Usa las tarjetas de la derecha para registrar un nuevo paciente o saltar a Mis pacientes, Mis sesiones y Mi calendario.',
        },
      ],
    },
    {
      id: 'guide-dashboard-admin',
      routes: ['/dashboard'],
      label: 'Guía del resumen',
      roles: ['admin', 'superadmin'],
      steps: [
        {
          id: 'da-1',
          title: 'Métricas del centro',
          body: 'Visualiza el total de licenciadas activas, pacientes, sesiones asistidas e indicaciones de mejora registradas.',
        },
        {
          id: 'da-2',
          title: 'Avance por licenciada',
          body: 'La tabla central resume cuántos pacientes, sesiones sin planificar e indicaciones tiene cada profesional.',
          actionHint: 'Haz clic en cualquier fila para ir directo a su cartera de pacientes filtrada.',
        },
        {
          id: 'da-3',
          title: 'Pacientes recientes',
          body: 'Abre la ficha de cualquier paciente reciente para revisar sesiones, evolución, acuerdos familiares y recomendaciones.',
        },
      ],
    },

    // ── Pacientes (listado) ───────────────────────────────────────────────
    {
      id: 'guide-patients-staff',
      routes: ['/patients'],
      label: 'Guía de pacientes',
      roles: ['staff'],
      steps: [
        {
          id: 'ps-1',
          target: 'list:create',
          title: 'Registrar un paciente',
          body: 'Pulsa «Crear Paciente» para completar datos personales, objetivo general, paquete (8, 12, 16, 24 o individual) y elegir los bloques de 45 min por semana.',
          actionHint: 'Puedes usar «Copiar a semanas siguientes» para replicar rápido el horario saltando fechas ocupadas.',
        },
        {
          id: 'ps-2',
          target: 'list:filters',
          title: 'Buscar y filtrar',
          body: 'Encuentra rápido por nombre, diagnóstico, objetivo, tipo de terapia o estado activo.',
          actionHint: 'Si aplicas filtros verás el botón «Limpiar filtros» a la derecha.',
        },
        {
          id: 'ps-3',
          title: 'Abrir ficha o acciones',
          body: 'Usa «Ver» para entrar a la ficha completa del paciente. En el menú de tres puntos (⋮) encontrarás Edición rápida y Editar.',
        },
      ],
    },
    {
      id: 'guide-patients-admin',
      routes: ['/patients'],
      label: 'Guía de pacientes',
      roles: ['admin', 'superadmin'],
      steps: [
        {
          id: 'pa-1',
          target: 'list:filters',
          title: 'Filtrar por licenciada',
          body: 'Usa el selector «Licenciada» para auditar los pacientes asignados a una profesional puntual o combinarlo con terapia y estado.',
        },
        {
          id: 'pa-2',
          title: 'Columna Licenciada',
          body: 'En la vista de Dirección puedes ver directamente qué licenciada está a cargo de cada ficha.',
        },
        {
          id: 'pa-3',
          title: 'Acciones por fila',
          body: 'Pulsa «Ver» para abrir la ficha clínica completa y usa el menú de tres puntos (⋮) para editar o eliminar registros.',
        },
      ],
    },

    // ── Ficha de Paciente (detalle) ───────────────────────────────────────
    {
      id: 'guide-patient-detail',
      routes: ['/patients/:key'],
      label: 'Guía de la ficha',
      steps: [
        {
          id: 'pd-1',
          title: 'Resumen del paciente',
          body: 'Arriba tienes los datos principales: edad y etapa calculada automáticamente, tipo de terapia, avance del plan y estado.',
        },
        {
          id: 'pd-2',
          title: 'Pestañas clínicas',
          body: 'Debajo de los datos generales encontrarás Paquetes, Sesiones y Plan, Evolución, Familia, Recomendaciones e Historial.',
          actionHint: 'Puedes abrir un paquete para ver sus sesiones aisladas por ciclo.',
        },
        {
          id: 'pd-3',
          title: 'Renovar paquete',
          body: 'Pulsa «Renovar paquete» en la barra de acciones para iniciar el siguiente ciclo (8, 12, 16, 24 sesiones o individual).',
          actionHint: 'Para renovar, el paquete activo no debe tener sesiones Pendientes ni Reprogramadas (márcalas como Asistió o Faltó, o cancela el paquete).',
        },
        {
          id: 'pd-4',
          title: 'Historial automático',
          body: 'La pestaña Historial registra automáticamente los cambios, renovaciones y eventos clínicos relevantes del paciente.',
        },
      ],
    },

    // ── Paquetes ──────────────────────────────────────────────────────────
    {
      id: 'guide-packages',
      routes: ['/packages', '/packages/:key'],
      label: 'Guía de paquetes',
      steps: [
        {
          id: 'pkg-1',
          title: 'Ciclos por paciente',
          body: 'Cada paquete agrupa sus propias sesiones y calcula su avance de forma independiente al historial de paquetes anteriores.',
          actionHint: 'Usa las vistas Activos, Completados y Cancelados para filtrar rápido.',
        },
        {
          id: 'pkg-2',
          title: 'Regla de renovación',
          body: 'Solo puede existir un paquete Activo por paciente. Si necesitas renovar con sesiones pendientes, primero resuelve su asistencia o cambia el estado a Cancelado.',
        },
      ],
    },

    // ── Sesiones (listado) ────────────────────────────────────────────────
    {
      id: 'guide-sessions-staff',
      routes: ['/sessions'],
      label: 'Guía de sesiones',
      roles: ['staff'],
      steps: [
        {
          id: 'ss-1',
          target: 'list:filters',
          title: 'Encuentra qué planificar',
          body: 'Filtra por «Planificación: Por planificar» o por paciente/fecha para concentrarte en tus sesiones pendientes del sábado.',
        },
        {
          id: 'ss-2',
          title: 'Menú de acciones (⋮)',
          body: 'Haz clic en los tres puntos (⋮) de cualquier fila para abrir Edición rápida, Editar la sesión completa o Duplicar sesión.',
          actionHint: '«Duplicar sesión» copia objetivo, tema y actividad en una nueva sesión al final del paquete.',
        },
        {
          id: 'ss-3',
          title: 'Objetivo y feedback visibles',
          body: 'Al editar una sesión verás arriba el objetivo general del paciente y, si Dirección dejó feedback, un recuadro destacado.',
        },
      ],
    },
    {
      id: 'guide-sessions-admin',
      routes: ['/sessions'],
      label: 'Guía de supervisión',
      roles: ['admin', 'superadmin'],
      steps: [
        {
          id: 'sa-1',
          target: 'list:filters',
          title: 'Filtros de supervisión',
          body: 'Selecciona una licenciada para encadenar sus pacientes, o filtra por fecha exacta y estado de planificación/asistencia.',
        },
        {
          id: 'sa-2',
          title: 'Editar para supervisar',
          body: 'Abre el menú de tres puntos (⋮) → «Editar» para ver el plan completo y redactar Observación interna y Feedback de la directora.',
          actionHint: 'La observación interna es privada de Dirección; el feedback sí lo ve la licenciada.',
        },
        {
          id: 'sa-3',
          title: 'Acciones rápidas (⋮)',
          body: 'Desde los tres puntos (⋮) también puedes usar Edición rápida, Duplicar sesión o Eliminar según tus permisos.',
        },
      ],
    },

    // ── Calendario ────────────────────────────────────────────────────────
    {
      id: 'guide-calendar-staff',
      routes: ['/sessions/calendario'],
      label: 'Guía del calendario',
      roles: ['staff'],
      steps: [
        {
          id: 'cs-1',
          target: 'calendar:toolbar',
          title: 'Cambiar período y vista',
          body: 'Navega con las flechas o «Hoy» y alterna entre Día, 3 días, Semana (bloques de 45 min de 08:00 a 14:00), Mes y Agenda.',
        },
        {
          id: 'cs-2',
          title: 'Ver/editar una sesión programada',
          body: 'Haz clic sobre cualquier tarjeta de sesión del calendario para abrirla en el panel lateral («Sesión programada») y editar tema, actividad o asistencia.',
        },
        {
          id: 'cs-3',
          title: 'Programar una nueva sesión',
          body: 'Usa el botón «Programar sesión» o el pequeño signo (+) al pasar el cursor sobre un día solo cuando quieras añadir una sesión adicional.',
          actionHint: 'Las sesiones de un paquete ya se crean automáticamente al registrar al paciente.',
        },
      ],
    },
    {
      id: 'guide-calendar-admin',
      routes: ['/sessions/calendario'],
      label: 'Guía del calendario',
      roles: ['admin', 'superadmin'],
      steps: [
        {
          id: 'ca-1',
          target: 'calendar:toolbar',
          title: 'Vista de agenda del centro',
          body: 'Alterna entre Día, 3 días, Semana (bloques de 45 min de 08:00 a 14:00), Mes y Agenda para revisar la carga de sesiones y reprogramaciones.',
        },
        {
          id: 'ca-2',
          title: 'Supervisar desde el calendario',
          body: 'Haz clic en cualquier sesión programada para abrir el panel lateral («Sesión programada»), revisar el objetivo del paciente y dejar feedback.',
          actionHint: 'Puedes abrir la sesión en pantalla completa desde el pie del panel lateral.',
        },
        {
          id: 'ca-3',
          title: 'Programar vs editar',
          body: 'El botón «Programar sesión» y el (+) de cada día crean una sesión NUEVA; hacer clic en un evento existente edita o supervisa esa sesión.',
        },
      ],
    },

    // ── Equipo / Licenciadas ──────────────────────────────────────────────
    {
      id: 'guide-users-admin',
      routes: ['/users'],
      label: 'Guía de equipo',
      roles: ['admin', 'superadmin'],
      steps: [
        {
          id: 'ua-1',
          target: 'list:create',
          title: 'Dar de alta una licenciada',
          body: 'Registra nombre, especialidad, rol y el correo exacto de Google con el que iniciará sesión.',
        },
        {
          id: 'ua-2',
          title: 'Ir a sus pacientes',
          body: 'En el menú de tres puntos (⋮) de cada licenciada tienes «Ver pacientes» para auditar su lista al instante.',
        },
      ],
    },
  ],
};
