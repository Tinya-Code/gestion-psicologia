# Mapa funcional y técnico --- La Casa de Ana Paula

> Documento elaborado a partir de la inspección de `inddddex.html`.
> Describe la lógica implementada, los datos, formularios, relaciones,
> operaciones y límites reales del prototipo. No es una especificación
> de un backend existente.

## 1. Resumen del sistema

**La Casa de Ana Paula** es un prototipo frontend de gestión
terapéutica. Permite entrar como licenciada o administradora, consultar
pacientes, registrar fichas, planificar sesiones, registrar asistencia y
realizar supervisión.

**Estado técnico real:** toda la información vive en variables
JavaScript en memoria del navegador. No hay API, base de datos,
autenticación real, Google Apps Script ni Google Sheets. Al recargar la
página, los cambios realizados durante la sesión se pierden. Los
pacientes iniciales son datos ficticios incluidos directamente en el
código.

### Qué gestiona

-   Equipo de licenciadas.
-   Pacientes y asignación de cada paciente a una licenciada.
-   Datos personales, terapia, diagnóstico/motivo, paquete, frecuencia,
    fecha de inicio y objetivo general.
-   Sesiones, objetivos, temas, actividades, fechas y estados de
    asistencia.
-   Observaciones y feedback de supervisión.
-   Evolución, participación familiar, recomendaciones, renovación y
    bitácora.
-   Estado activo/inactivo del paciente.

## 2. Mapa de vistas y navegación

``` mermaid
flowchart TD
    A[Inicio] --> B{Tipo de acceso}
    B --> C[Licenciadas]
    B --> D[Administradora]
    C --> E[Selector de licenciada]
    E --> F[Panel de licenciada]
    D --> G[Panel de administradora]
    F --> H[Resumen]
    F --> I[Mis pacientes]
    F --> J[Registrar paciente]
    G --> K[Resumen general]
    G --> L[Licenciadas]
    G --> M[Todos los pacientes]
    G --> N[Supervisión]
    I --> O[Ficha del paciente]
    M --> O
    L --> M
    J --> O
    O --> P[Plan]
    O --> Q[Asistencia]
    O --> R[Planificar sesión]
    O --> S[Evolución]
    O --> T[Familia]
    O --> U[Recomendación]
    O --> V[Renovación]
    O --> W[Historial]
    N --> X[Observación y feedback por sesión]
```

### 2.1 Inicio y selección de perfil

-   **Inicio:** ofrece dos entradas: Licenciadas y Administradora.
-   **Selector de licenciada:** presenta los nombres del arreglo
    `staff`.
-   **Sesión de interfaz:** `activeUser` y `activeRole` determinan quién
    está usando el prototipo y qué menú se presenta.
-   **Salir:** vuelve al inicio y limpia el usuario y rol activos.

No existe inicio de sesión con contraseña, cuentas verificadas ni
control de acceso seguro. Elegir un nombre solo cambia el estado visual
de la aplicación.

### 2.2 Vistas de licenciada

  -----------------------------------------------------------------------
  Vista                               Función
  ----------------------------------- -----------------------------------
  Resumen (`dashboard`)               Indicadores propios, pacientes
                                      recientes y recordatorio de
                                      completar tema y actividad.

  Mis pacientes (`patients`)          Lista de pacientes cuyo `owner`
                                      coincide con la licenciada activa.
                                      Incluye filtro
                                      activo/inactivo/todos.

  Registrar paciente (`new`)          Formulario dividido en tres pasos.

  Ficha (`patient`)                   Detalle y módulos de trabajo del
                                      paciente.
  -----------------------------------------------------------------------

### 2.3 Vistas de administradora

  -----------------------------------------------------------------------
  Vista                               Función
  ----------------------------------- -----------------------------------
  Resumen general                     Totales del equipo, pacientes,
                                      sesiones asistidas y tabla por
                                      licenciada.

  Licenciadas (`staff`)               Equipo y cantidad de pacientes
                                      asignados; permite abrir los
                                      pacientes de una licenciada.

  Todos los pacientes (`patients`)    Lista global con filtro por
                                      licenciada.

  Supervisión (`supervision`)         Filtra sesiones por licenciada y
                                      paciente; permite guardar
                                      observaciones y feedback.
  -----------------------------------------------------------------------

La administradora ve los datos globales porque `mine()` devuelve todos
los pacientes cuando `activeRole === "admin"` y el filtro administrativo
está en "Todas".

## 3. Modelo de datos actual

No hay tablas SQL implementadas. El siguiente es el modelo lógico que
representa el objeto JavaScript `patients` y sus arreglos relacionados.

``` mermaid
erDiagram
    LICENCIADA ||--o{ PACIENTE : tiene_asignados
    PACIENTE ||--o{ SESION : contiene
    PACIENTE ||--o{ EVOLUCION : registra
    PACIENTE ||--o{ REGISTRO_FAMILIAR : registra
    PACIENTE ||--o{ RECOMENDACION : recibe
    PACIENTE ||--o{ EVENTO_HISTORIAL : genera
    SESION ||--o| SUPERVISION : recibe

    LICENCIADA {
      string nombre
    }
    PACIENTE {
      int id
      string owner
      string name
      date birth
      string therapy
      string diagnosis
      int package
      int frequency
      date start
      string goal
      boolean active
    }
    SESION {
      int n
      date date
      string objective
      string topic
      string activity
      string status
      string observation
      string feedback
    }
    EVOLUCION {
      date d
      string who
      string t
    }
    REGISTRO_FAMILIAR {
      date d
      string who
      string t
    }
    RECOMENDACION {
      date d
      string who
      string t
    }
    EVENTO_HISTORIAL {
      date d
      string who
      string t
    }
    SUPERVISION {
      string observation
      string feedback
    }
```

### 3.1 Entidades y campos

#### Licenciada

En el código no es una entidad/tabla completa: es un arreglo de nombres.

-   `staff`: `["Karen", "Valeria", "Zulema", "Ana Sofía", "Yandira"]`.
-   La relación con paciente se hace mediante `patients.owner`, que
    guarda el nombre de la licenciada.
-   No hay `staffId`, correo, credenciales, estado ni datos de perfil.

#### Paciente

Cada elemento de `patients` contiene:

  ------------------------------------------------------------------------
  Campo                   Tipo lógico             Uso
  ----------------------- ----------------------- ------------------------
  `id`                    entero                  Identificador del
                                                  paciente.

  `owner`                 texto                   Nombre de la licenciada
                                                  responsable.

  `name`                  texto                   Nombre completo.

  `birth`                 fecha                   Fecha de nacimiento; se
                                                  usa para calcular edad y
                                                  grupo etario.

  `therapy`               texto                   Tipo de terapia.

  `diagnosis`             texto                   Diagnóstico o motivo de
                                                  consulta.

  `package`               entero                  Cantidad de sesiones
                                                  contratadas; `0`
                                                  representa modalidad
                                                  individual.

  `frequency`             entero                  Veces por semana.

  `start`                 fecha                   Fecha de inicio.

  `goal`                  texto                   Objetivo general del
                                                  paciente.

  `active`                booleano                Estado activo/inactivo;
                                                  se agrega al inicializar
                                                  el bloque de
                                                  extensiones.

  `sessions`              arreglo                 Sesiones del paciente.

  `evolution`             arreglo                 Registros de avance.

  `family`                arreglo                 Registros de
                                                  participación/acuerdos
                                                  familiares.

  `recs`                  arreglo                 Recomendaciones.

  `log`                   arreglo                 Historial de eventos.
  ------------------------------------------------------------------------

Los arreglos `evolution`, `family`, `recs` y `log` se inicializan al
cargar el segundo bloque de scripts. `active` se establece inicialmente
en `true`.

#### Sesión

Cada sesión se guarda dentro de `patient.sessions`:

  Campo           Tipo lógico   Uso
  --------------- ------------- ---------------------------------------------------
  `n`             entero        Número de sesión dentro del paciente.
  `date`          fecha         Fecha planificada/registrada.
  `objective`     texto         Objetivo específico de la sesión.
  `topic`         texto         Tema de trabajo.
  `activity`      texto         Actividad o ejercicio.
  `status`        texto         `Pendiente`, `Asistió`, `Faltó` o `Reprogramada`.
  `observation`   texto         Observación interna de supervisión.
  `feedback`      texto         Indicación/retroalimentación de Dirección.

Los campos pueden estar vacíos o no existir en sesiones antiguas. El
código muestra valores alternativos como "Pendiente" o "Por programar".

#### Registros de evolución, familia, recomendación e historial

Los registros creados por los módulos extendidos siguen una estructura
simple:

-   `d`: fecha presentada al usuario.
-   `who`: usuario activo que hizo el registro.
-   `t`: texto descriptivo.

En evolución, familia y recomendación, `t` concatena una opción
seleccionada con el texto ingresado. El historial agrega eventos como
creación, registros y renovaciones.

### 3.2 Relaciones y cardinalidad

-   **Licenciada 1:N Paciente:** una licenciada puede tener varios
    pacientes; cada paciente guarda un solo `owner`.
-   **Paciente 1:N Sesión:** una ficha contiene cero o muchas sesiones.
-   **Paciente 1:N Evolución/Familia/Recomendación/Historial:** cada
    módulo acumula entradas asociadas a la ficha.
-   **Sesión 1:0..1 Supervisión:** observación y feedback se guardan
    directamente en el objeto sesión, no en una entidad independiente.

**Importante:** la relación de licenciada usa el nombre como clave. Si
el nombre cambia o se repite, la relación puede romperse o volverse
ambigua. Para una base real convendría usar `staffId` y `patientId`.

## 4. Formularios y campos

### 4.1 Registro de paciente

El formulario `patientForm()` se organiza en tres pasos mediante `STEPS`
y `setupSteps()`.

  -----------------------------------------------------------------------
  Paso                    Campos                  Reglas visibles
  ----------------------- ----------------------- -----------------------
  1\. Datos personales    Nombre completo, fecha  Ambos obligatorios.
                          de nacimiento           

  2\. Motivo y objetivo   Terapia,                Terapia y objetivo
                          diagnóstico/motivo,     obligatorios;
                          objetivo general        diagnóstico opcional.

  3\. Plan de terapia     Paquete/modalidad,      Los selects tienen
                          frecuencia semanal,     valores por defecto;
                          fecha de inicio         fecha de inicio
                                                  opcional.
  -----------------------------------------------------------------------

Opciones de terapia: - Terapia de Conducta - Terapia de Lenguaje -
Terapia Ocupacional - Terapia de Aprendizaje - Atención y
Concentración - Psicología - Terapia de Pareja

Paquetes: 8, 16, 24 sesiones o terapia individual (`0`).

Frecuencia: 1, 2, 3 o 4 veces por semana.

Al guardar, `savePatient()`: 1. Evita el envío HTML normal. 2. Lee los
campos con `FormData`. 3. Crea un objeto paciente. 4. Asigna `id` con
`nextId++`. 5. Asigna `owner` al usuario activo. 6. Inicializa
`sessions` vacío. 7. Lo agrega a `patients`. 8. Abre la ficha recién
creada.

La extensión posterior envuelve `savePatient` para añadir `active`,
arreglos auxiliares y el evento "Paciente registrado" al historial.

### 4.2 Planificación de sesión

En la pestaña **Planificar** se puede crear la siguiente sesión o
seleccionar una existente.

Campos: - Sesión: "Crear siguiente sesión" o número de sesión. -
Objetivo específico. - Tema. - Fecha. - Actividad.

Acciones: - **Guardar planificación:** crea o actualiza la sesión. -
**Duplicar sesión anterior:** copia objetivo, tema y actividad de la
sesión con número más alto. No copia fecha ni asistencia.

La sesión nueva se inicia con estado `Pendiente` y feedback vacío.
`savePlanning()` actualiza los campos de planificación.

### 4.3 Asistencia

La pestaña **Asistencia** muestra: - Número de sesión. - Fecha
editable. - Estado actual. - Selector de estado.

Estados disponibles: `Pendiente`, `Asistió`, `Faltó`, `Reprogramada`.

`updateSession()` crea la sesión si todavía no existe, actualiza el
campo indicado y ordena el arreglo por número de sesión.

Si el paciente no tiene sesiones guardadas, la pantalla genera filas
provisionales según el paquete (o cero si es individual). Esas filas no
se agregan a `sessions` hasta que se modifica una fecha o estado.

### 4.4 Evolución

Formulario: - Nivel de logro: Inicial, En proceso, Logrado. - Avance
observado: texto obligatorio.

Guarda un elemento en `patient.evolution` y añade una entrada al
historial.

### 4.5 Familia

Formulario: - Participación: Alta, Media, Baja, No asistió. - Acuerdo o
tarea para casa: texto obligatorio.

Guarda en `patient.family` y registra el evento en el historial.

### 4.6 Recomendación

Formulario: - Recomendación: Continuar terapia, Aumentar frecuencia,
Sumar otra terapia, Dar de alta. - Fundamento de la recomendación: texto
obligatorio.

Guarda en `patient.recs` y registra el evento en el historial. No
ejecuta automáticamente un alta ni cambia la frecuencia; es un registro
de recomendación.

### 4.7 Renovación

Formulario: - Terapia. - Sesiones a agregar: 0, 8, 16 o 24. - Veces por
semana: 1 a 4. - Estado: Activo/Inactivo. - Motivo de la decisión:
obligatorio.

Al guardar: - Actualiza `therapy`. - Suma las sesiones a `package`. -
Actualiza `frequency`. - Actualiza `active`. - Añade el detalle al
historial.

No crea sesiones automáticamente ni guarda un contrato/pago
independiente.

### 4.8 Supervisión administrativa

Filtros: - Licenciada: todas o una licenciada. - Paciente: todos o uno
de los pacientes que corresponden al filtro.

Por cada sesión registrada permite editar: - Observaciones de
supervisión (`observation`). - Feedback para la licenciada (`feedback`).

`saveFeedback()` escribe ambos campos en la sesión seleccionada. El
feedback aparece luego en la ficha del paciente y en el plan de la
sesión.

## 5. CRUD: qué operaciones existen

CRUD significa crear, leer, actualizar y eliminar.

  -----------------------------------------------------------------------------------------------------
  Recurso           Crear             Leer           Actualizar                          Eliminar
  ----------------- ----------------- -------------- ----------------------------------- --------------
  Licenciadas       No hay formulario Lista fija     No                                  No
                                      `staff`                                            

  Pacientes         Sí, registro      Listas y ficha Parcial: renovación cambia          No
                                                     terapia/paquete/frecuencia/estado   

  Sesiones          Sí, planificación Plan,          Sí, planificación, fecha, estado y  No
                    o actualización   asistencia y   feedback                            
                    de asistencia     supervisión                                        

  Evolución         Sí                Lista en su    No                                  No
                                      pestaña                                            

  Familia           Sí                Lista en su    No                                  No
                                      pestaña                                            

  Recomendaciones   Sí                Lista en su    No                                  No
                                      pestaña                                            

  Historial         Se genera         Pestaña        No                                  No
                    automáticamente   Historial                                          
  -----------------------------------------------------------------------------------------------------

### Observaciones sobre el CRUD

-   No existe eliminación de pacientes, sesiones ni registros.
-   No existe una pantalla de edición general de datos personales del
    paciente.
-   La renovación actualiza algunos datos del paciente, pero no equivale
    a editar toda la ficha.
-   Los registros de evolución, familia y recomendación son de solo
    inserción y lectura.
-   La asistencia puede crear una sesión "sobre la marcha".
-   No hay papelera, auditoría inmutable ni confirmación de operaciones
    destructivas.

## 6. Reglas de negocio y cálculos

-   **Asignación:** un paciente nuevo queda asignado a `activeUser`.
-   **Visibilidad de licenciada:** `mine()` filtra por
    `owner === activeUser`.
-   **Visibilidad administrativa:** puede consultar todos o filtrar por
    licenciada.
-   **Edad:** `age(birth)` calcula años completos respecto a la fecha
    actual del navegador.
-   **Grupo etario:** `group(birth)` clasifica como Niño si es menor de
    12, Adolescente si es menor de 18 y Adulto en otro caso.
-   **Sesiones asistidas:** se cuentan las sesiones cuyo estado es
    exactamente `Asistió`.
-   **Avance del paquete:** asistidas / sesiones del paquete, limitado
    visualmente a 100%. Para modalidad individual (`package = 0`) no se
    calcula porcentaje.
-   **Planes por completar:** en el resumen de licenciada cuenta
    sesiones sin tema o sin actividad.
-   **Feedback:** se cuentan sesiones con `feedback` no vacío.
-   **Paciente activo/inactivo:** el filtro de pacientes usa `active`;
    el estado se cambia desde Renovación.
-   **Historial:** guarda fecha, usuario y descripción, pero no almacena
    un antes/después estructurado de cada cambio.

## 7. Mapa de funciones y flujo interno

``` mermaid
flowchart TD
    A[showTherapistPicker / enterAdmin] --> B[activeUser y activeRole]
    B --> C[renderApp]
    C --> D[Construye menú]
    D --> E[navigate]
    E --> F[renderContent]
    F --> G[dashboard]
    F --> H[patientsView]
    F --> I[patientForm]
    F --> J[staffView]
    F --> K[supervisionView]
    F --> L[patientDetail]
    I --> M[savePatient]
    M --> N[patients.push]
    L --> O[patientTab]
    O --> P[savePlanning]
    O --> Q[updateSession]
    O --> R[addRecord]
    O --> S[renew]
    K --> T[saveFeedback]
    P --> U[Objeto patient.sessions]
    Q --> U
    T --> U
    R --> V[Arreglos auxiliares + log]
    S --> W[Campos patient + log]
```

### Funciones principales

  -----------------------------------------------------------------------
  Función                             Responsabilidad
  ----------------------------------- -----------------------------------
  `show(id)`                          Alterna las secciones de inicio,
                                      selector y aplicación.

  `goHome()` / `logout()`             Limpia el usuario/rol activo y
                                      vuelve al inicio.

  `enterTherapist(n)`                 Establece licenciada y rol.

  `enterAdmin()`                      Establece rol de administradora.

  `renderApp()`                       Configura cabecera, rol, menú y
                                      contenido.

  `navigate(v)`                       Cambia la vista y renderiza.

  `mine()`                            Obtiene pacientes visibles según
                                      rol y filtro.

  `renderContent()`                   Decide qué pantalla dibujar;
                                      posteriormente se amplía para
                                      filtros y pestañas adicionales.

  `savePatient(e)`                    Crea paciente y lo agrega al
                                      arreglo global.

  `openPatient(id)`                   Selecciona paciente y abre su
                                      ficha.

  `patientTab(tab, btn)`              Cambia el módulo dentro de la
                                      ficha.

  `savePlanning(e,id)`                Crea/actualiza una sesión
                                      planificada.

  `updateSession(id,n,key,val)`       Actualiza fecha/estado de
                                      asistencia y crea sesión si hace
                                      falta.

  `saveFeedback(id,n)`                Guarda observación y feedback de
                                      supervisión.

  `addRecord(e,k)`                    Agrega evolución, familia o
                                      recomendación y crea evento de
                                      historial.

  `renew(e)`                          Actualiza terapia, paquete,
                                      frecuencia y estado.

  `log(p,t)`                          Inserta evento en el historial del
                                      paciente.
  -----------------------------------------------------------------------

## 8. Estado y persistencia

Variables globales relevantes: - `staff`: catálogo fijo de
licenciadas. - `patients`: fuente de datos principal en memoria. -
`activeUser`, `activeRole`: identidad seleccionada en la interfaz. -
`currentView`: pantalla activa. - `selectedPatientId`: paciente
abierto. - `selectedAdminStaff`: filtro administrativo. - `nextId`:
contador para nuevos pacientes. - `filter`: filtro
activo/inactivo/todos.

**No se usa `localStorage`, `sessionStorage`, IndexedDB, `fetch`,
llamadas HTTP ni servidor.** El estado se construye desde constantes y
arreglos JavaScript al abrir la página. Por ello: 1. Los datos de
demostración reaparecen al recargar. 2. Los registros nuevos y cambios
no son permanentes. 3. Dos navegadores no comparten información. 4. La
selección de rol no protege datos: cualquiera que abra el HTML puede
modificar el JavaScript o inspeccionar los datos.

## 9. Límites, riesgos y puntos que conviene revisar

1.  **Privacidad y seguridad:** el prototipo contiene datos clínicos
    ficticios, pero no debe usarse con pacientes reales. No hay
    autenticación, autorización de servidor, cifrado, control de
    sesiones ni separación segura por licenciada.
2.  **Persistencia inexistente:** se necesita backend/base de datos para
    conservar los cambios.
3.  **Identidad de licenciadas:** usar IDs estables en lugar de nombres.
4.  **Validación:** el formulario tiene validaciones HTML básicas;
    faltan reglas de negocio en servidor, validación de fechas y límites
    de paquetes.
5.  **Eliminación y edición:** faltan operaciones para editar ficha
    completa, corregir registros y eliminar/anular con trazabilidad.
6.  **Sesiones y paquetes:** el número de sesiones se puede crear por
    planificación o asistencia sin validar contra el paquete; el paquete
    no impide registrar sesiones adicionales.
7.  **Modalidad individual:** no hay paquete para calcular avance; el
    resumen muestra "Individual".
8.  **Historial:** se guarda como texto libre, no como auditoría
    estructurada.
9.  **Supervisión:** observación y feedback se guardan dentro de cada
    sesión; no hay entidad independiente de revisión, autoría separada
    ni fecha/hora específica de supervisión.
10. **Fechas:** `today()` usa la fecha local del navegador y `age()`
    depende del reloj del dispositivo.
11. **Navegación/filtros:** el estado de algunos filtros se conserva en
    variables globales y puede cambiar al entrar al resumen.
12. **Datos iniciales:** los registros de ejemplo están embebidos en el
    HTML y deben sustituirse por datos provenientes de una fuente segura
    en una implementación real.

## 10. Propuesta de estructura de base de datos para una futura versión

Esta sección es una **propuesta técnica**, no algo que ya exista en el
HTML. Una posible normalización sería:

``` mermaid
erDiagram
    USERS ||--o| THERAPISTS : perfil
    THERAPISTS ||--o{ PATIENTS : responsable
    PATIENTS ||--o{ THERAPY_SESSIONS : tiene
    PATIENTS ||--o{ PATIENT_EVOLUTIONS : registra
    PATIENTS ||--o{ FAMILY_RECORDS : registra
    PATIENTS ||--o{ RECOMMENDATIONS : recibe
    PATIENTS ||--o{ PATIENT_AUDIT_LOG : historial
    THERAPY_SESSIONS ||--o{ SESSION_SUPERVISIONS : revisiones
    USERS ||--o{ SESSION_SUPERVISIONS : realiza

    USERS {
      uuid id PK
      string email
      string password_hash
      string role
      boolean active
    }
    THERAPISTS {
      uuid id PK
      uuid user_id FK
      string display_name
    }
    PATIENTS {
      uuid id PK
      uuid therapist_id FK
      string full_name
      date birth_date
      string therapy_type
      string diagnosis
      int package_sessions
      int weekly_frequency
      date start_date
      text general_goal
      boolean active
    }
    THERAPY_SESSIONS {
      uuid id PK
      uuid patient_id FK
      int session_number
      date session_date
      text objective
      text topic
      text activity
      string attendance_status
    }
    SESSION_SUPERVISIONS {
      uuid id PK
      uuid session_id FK
      uuid reviewer_user_id FK
      text observation
      text feedback
      datetime created_at
    }
    PATIENT_EVOLUTIONS {
      uuid id PK
      uuid patient_id FK
      uuid author_user_id FK
      date record_date
      string achievement_level
      text progress
    }
    FAMILY_RECORDS {
      uuid id PK
      uuid patient_id FK
      uuid author_user_id FK
      date record_date
      string participation_level
      text home_agreement
    }
    RECOMMENDATIONS {
      uuid id PK
      uuid patient_id FK
      uuid author_user_id FK
      date record_date
      string recommendation_type
      text rationale
    }
    PATIENT_AUDIT_LOG {
      uuid id PK
      uuid patient_id FK
      uuid author_user_id FK
      datetime created_at
      string event_type
      text description
    }
```

### Reglas recomendadas para esa futura base

-   `users.role` con roles definidos (`admin`, `therapist`) y permisos
    validados en servidor.
-   `patients.therapist_id` como clave foránea.
-   Restricción única para `(patient_id, session_number)`.
-   Estados de asistencia restringidos a un catálogo.
-   Validación de que solo la licenciada asignada y usuarios
    administrativos autorizados accedan a la ficha.
-   Registrar quién y cuándo modifica datos; preferir auditoría de
    cambios estructurada.
-   Definir si renovación crea un contrato/paquete nuevo o solo
    incrementa el saldo; el prototipo solo suma a `package`.
-   Manejar datos clínicos con controles de privacidad, acceso mínimo y
    respaldo.

## 11. Glosario

-   **CRUD:** operaciones de crear, leer, actualizar y eliminar.
-   **Paciente/propietario (`owner`):** paciente y licenciada
    responsable en el prototipo.
-   **Sesión:** unidad de planificación y asistencia de terapia.
-   **Feedback:** indicación de Dirección dirigida a la licenciada.
-   **Observación:** nota de supervisión asociada a una sesión.
-   **Historial (`log`):** lista cronológica simple de eventos de la
    ficha.
-   **Persistencia:** capacidad de conservar datos después de cerrar o
    recargar la aplicación.

## 12. Conclusión

El HTML implementa una **demo frontend de gestión terapéutica** con dos
roles visuales, fichas de pacientes, planificación y asistencia por
sesión, módulos de seguimiento y supervisión. La unidad central de datos
es `patients`; cada paciente contiene sus sesiones y registros
auxiliares. La relación con la licenciada se representa por el campo de
texto `owner`.

Lo más importante para entender su estado actual: **no existe todavía un
sistema interno de base de datos ni un backend**. El CRUD es parcial y
opera sobre arreglos JavaScript temporales. El diagrama de base de datos
de la sección 10 es una recomendación para construir la siguiente etapa,
no una descripción de infraestructura existente.
