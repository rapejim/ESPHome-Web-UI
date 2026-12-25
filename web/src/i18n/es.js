// Spanish interface texts. Every language file exports exactly the same names
// (tests/i18n.test.js checks it); the build bundles one of them per firmware
// (see i18n/index.js and scripts/build.js). Texts with values are functions.

// Language of the document and locale of dates and numbers.
export const LANG = "es";
export const LOCALE = "es-ES";

// Shell: header, navigation, footer and messages (poc-app.js).
export const eyebrow = "ESPHOME · CONTROL LOCAL";
export const defaultTitle = "Mi dispositivo";
export const defaultSubtitle = "Panel de control independiente";
export const sections = "Secciones";
export const navAll = "Todo";
export const navLogs = "Registro";
// Not "Configuración": that is the name of the group of config entities.
export const navEditor = "Ajustes";
export const deviceLog = "Registro del dispositivo";
export const noExternalServices = "Sin servicios externos";
export const protocolError = "No se ha podido interpretar una actualización.";
export const configSaved = "Configuración guardada.";
export const configUnchanged = "La configuración ya estaba guardada.";
export const detailsError = (name, message) => `No se pudieron cargar las capacidades de ${name}: ${message}`;
export const sending = "Enviando orden…";
export const sent = "Orden enviada correctamente.";
export const sendError = (message) => `No se ha podido enviar la orden: ${message}`;

// Connection (esphome-client.js).
export const connecting = "Conectando…";
export const connected = "Conectado";
export const reconnecting = "Reconectando…";
export const noCommunication = "Sin comunicación";
export const disconnected = "Desconectado";

// Errors of requests to the device (esphome-adapter.js, esphome-client.js).
export const storageMissing = "Falta el componente dashboard_storage: no se puede guardar.";
export const storageInvalid = "Configuración no válida o mayor de 4 KB.";
export const storageWriteFailed = "El dispositivo no pudo escribirla en su memoria.";
export const deviceError = (status) => `Error del dispositivo (HTTP ${status}).`;
export const offline = "Sin conexión con el dispositivo.";
export const badEntityId = "El identificador de entidad no es válido.";
export const badAction = "La acción de la entidad no es válida.";
export const adapterClosed = "El adaptador ESPHome está desconectado.";
export const badJson = "JSON no válido";
export const badJsonResponse = (operation) => `${operation}: respuesta JSON no válida.`;
export const opReadConfig = "Leer configuración del dashboard";
export const opSaveConfig = "Guardar configuración del dashboard";
export const opReadDetails = "Leer capacidades de entidad";
export const opCommand = "Enviar orden a entidad";
export const noFetch = "Fetch API no disponible";
export const badDomain = "El dominio debe ser una cadena no vacía.";
export const badComponent = (domain) => `El componente "${domain}" debe implementar create(), update() y dispose().`;

// Dashboard editor (dashboard-editor.js) and default groups (dashboard-config.js).
export const configure = "Configurar dashboard";
export const editorHelp = "Los cambios se guardan en el dispositivo y se conservan tras reiniciarlo.";
export const noStorage = "Este dispositivo no tiene el componente dashboard_storage.";
export const noStorageHelp = "Los cambios se ven en vista previa, pero no se pueden guardar. Añade dashboard_storage: al YAML (solo ESP32) y vuelve a instalar el firmware.";
export const howToAdd = "Cómo añadirlo";
// Wiki page, in the same language, that explains how to add the component.
export const howToAddUrl = "https://github.com/rapejim/ESPHome-Web-UI/wiki/Soluci%C3%B3n-de-problemas#el-editor-avisa-de-que-falta-dashboard_storage";
export const dashboardName = "Nombre del panel";
export const subtitle = "Subtítulo";
export const showNew = "Mostrar entidades nuevas automáticamente";
export const sparklines = "Fondo con gráfica en sensores y números";
export const groups = "Grupos";
export const groupName = "Nombre del grupo";
export const addGroup = "Añadir grupo";
export const entities = "Entidades";
export const title = "Título";
export const group = "Grupo";
export const auto = "Auto";
export const show = "Mostrar";
export const size = "Tamaño";
export const order = "Orden";
export const groupOrder = (name) => `Orden de ${name}`;
export const esphomeGroup = "Grupo definido en el YAML de ESPHome (sorting_groups); su orden inicial es su sorting_weight. Un campo vacío vuelve al valor del YAML.";
export const fixedGroup = "Grupo fijo de la interfaz: recibe las entidades según el YAML. Un campo vacío vuelve a su valor original.";
export const spark = "Fondo con gráfica";
export const topBar = "Barra superior";
// Positions of the top bar switch: show, automatic, hide.
export const topChoices = ["Sí", "Auto", "No"];
export const name = "Nombre";
export const domains = "Dominios";
export const remove = "Eliminar";
export const bytesUsed = "Bytes ocupados";
export const spaceShort = (percent) => `Usado: ${percent} %`;
export const spaceUsed = (percent) => `Espacio usado: ${percent} %`;
export const save = "Guardar cambios";
export const discard = "Descartar";
export const reset = "Restablecer";
export const resetConfirm = "Se perderán los cambios personalizados y se recuperará la configuración incluida en el firmware. ¿Continuar?";
export const needGroupName = "Indica un nombre para el grupo.";
export const badGroupName = "Nombre de grupo no válido o repetido.";
export const saving = "Guardando…";
export const savedOk = "Guardado correctamente.";
export const saveFailed = "No se pudo guardar.";
export const resetting = "Restableciendo…";
export const resetDone = "Configuración de fábrica restaurada.";
export const resetFailed = "No se pudo restablecer.";
export const groupReadings = "Sensores";
export const groupControls = "Controles";
export const groupConfig = "Configuración";
export const groupDiagnostic = "Diagnóstico";
export const groupOther = "Otras entidades";

// Edit mode (edit-mode.js, inline-text.js) and the menu of a tile.
export const editMode = "Modo edición";
export const appActions = "Interfaz";
export const editDashboard = "Editar panel";
export const undo = "Deshacer";
export const exit = "Salir";
export const saveShort = "Guardar";
export const noStorageShort = "Falta dashboard_storage: no se puede guardar";
export const overLimit = (bytes, limit) => `Demasiados cambios: ${bytes} de ${limit} bytes`;
export const moveTile = (name) => `Mover u opciones de ${name}`;
export const moveGroup = (name) => `Mover grupo ${name}`;
export const editText = (name) => `Editar ${name}`;
export const restoreText = (name) => `Restaurar «${name}»`;
export const confirmText = "Confirmar";
export const cancelText = "Descartar texto";
export const moveBefore = "Mover antes";
export const moveAfter = "Mover después";
export const topAdd = "Poner en la barra superior";
export const topRemove = "Quitar de la barra superior";
export const hide = "Ocultar";
export const hideTile = (name) => `Ocultar ${name}`;
export const showTile = (name) => `Mostrar ${name}`;
export const copyName = "Copiar nombre";
export const copyValue = (value) => `Copiar valor: ${value}`;
export const copied = "✓ Copiado";
export const copyFailed = "No se pudo copiar";

// Device log (log-panel.js).
export const logEmpty = "Los mensajes del dispositivo aparecerán aquí.";
export const logWaiting = "Esperando mensajes…";
export const logLive = "Recibiendo mensajes en tiempo real";
export const logPaused = "En pausa";
export const logPending = (count) => `En pausa · ${count} pendientes`;
export const logCleared = "Registro limpiado";
export const pause = "Pausar";
export const resume = "Reanudar";
export const clear = "Limpiar";
export const levels = "Niveles";
export const dateTime = "Fecha y hora";
// Log levels: error, warning, info, debug, verbose.
export const levelNames = ["Error", "Aviso", "Info", "Depuración", "Detalle"];

// Theme (theme-control.js), back to top (to-top.js), drop-downs (option-control.js).
export const themeLabels = { auto: "Auto", light: "Claro", dark: "Oscuro" };
export const themeNames = { auto: "automático", light: "claro", dark: "oscuro" };
export const themeAria = (theme) => `Tema ${theme}. Cambiar tema`;
export const themeTitle = (theme) => `Tema: ${theme}`;
export const toTop = "Volver arriba";
export const choose = "Seleccionar";

// Confirmations: a top bar button, an action of a tile (verb and entity name).
export const confirmPress = (name) => `¿${name}?`;
export const confirmAction = (action, name) => `¿${action} ${name}?`;

// Entity tiles: fallback names, states and controls (domains.js, entity-engine.js
// and the light, fan, climate and cover components).
export const sensor = "Sensor";
export const textSensor = "Sensor de texto";
export const binarySensor = "Sensor binario";
export const switchName = "Interruptor";
export const buttonName = "Botón";
export const numberName = "Número";
export const selectName = "Selector";
export const lockName = "Cerradura";
export const valveName = "Válvula";
export const textName = "Texto";
export const dateName = "Fecha";
export const timeName = "Hora";
export const eventName = "Evento";
export const updateName = "Actualización";
export const alarmName = "Alarma";
export const heaterName = "Calentador";
export const lightName = "Luz";
export const fanName = "Ventilador";
export const climateName = "Climatización";
export const coverName = "Persiana";
export const unknown = "Desconocido";
export const active = "Activo";
export const inactive = "Inactivo";
export const on = "Encendido";
export const off = "Apagado";
export const lightOn = "Encendida";
export const lightOff = "Apagada";
export const action = "Acción";
export const noValue = "Sin valor";
export const lastEvent = "Último evento";
export const press = "Pulsar";
export const install = "Instalar";
export const value = "Valor";
export const option = "Opción";
export const code = "Código";
export const lock = "Bloquear";
export const unlock = "Desbloquear";
export const open = "Abrir";
export const stop = "Detener";
export const close = "Cerrar";
export const disarm = "Desarmar";
export const position = "Posición";
export const isOpen = "Abierta";
export const isClosed = "Cerrada";
export const opening = "Abriendo…";
export const closing = "Cerrando…";
export const openAt = (percent) => `Abierta · ${percent} %`;
export const coverOpening = "Abriendo";
export const coverClosing = "Cerrando";
export const assumed = (state) => `${state} (estado estimado)`;
export const positionAt = (percent) => `Posición: ${percent} %`;
export const unknownState = "Estado desconocido";
export const stopTilt = "Detener inclinación";
export const tilt = "Inclinación";
export const speed = "Velocidad";
export const oscillation = "Oscilación";
export const color = "Color";
export const pickColor = "Elegir color";
export const brightness = "Brillo";
export const whiteChannel = "Canal blanco";
export const temperature = "Temperatura";
export const effect = "Efecto";
export const noEffect = "Ninguno";
export const transition = "Transición";
export const transitionTime = "Duración de transición";
export const instant = "Instantánea";
export const mode = "Modo";
export const fanMode = "Ventilador";
export const swing = "Oscilación";
export const preset = "Programa";
export const targetTemperature = "Temperatura objetivo";
export const minTemperature = "Temperatura mínima";
export const maxTemperature = "Temperatura máxima";
export const lockStates = { LOCKED: "Bloqueada", UNLOCKED: "Desbloqueada", JAMMED: "Atascada", LOCKING: "Bloqueando…", UNLOCKING: "Desbloqueando…", OPENING: "Abriendo…", OPEN: "Abierta" };
// Alarm states; the armed ones also name the buttons that arm the alarm.
export const alarmStates = { DISARMED: "Desarmada", ARMED_HOME: "En casa", ARMED_AWAY: "Ausente", ARMED_NIGHT: "Noche", ARMED_VACATION: "Vacaciones", PENDING: "Pendiente", ARMING: "Armando…", DISARMING: "Desarmando…", TRIGGERED: "¡Disparada!" };
export const updateStates = { "NO UPDATE": "Al día", "UPDATE AVAILABLE": "Actualización disponible", INSTALLING: "Instalando…" };
export const heaterModes = { OFF: "Apagado", ECO: "Eco", ELECTRIC: "Eléctrico", PERFORMANCE: "Rendimiento", HIGH_DEMAND: "Alta demanda", HEAT_PUMP: "Bomba de calor", GAS: "Gas" };
// Climate modes, actions and options; unknown values are shown as sent.
export const climateLabels = { HEATING: "Calentando", COOLING: "Enfriando", IDLE: "En reposo", DRYING: "Deshumidificando", FAN: "Ventilando", OFF: "Apagado", HEAT: "Calor", COOL: "Frío", AUTO: "Automático", HEAT_COOL: "Calor / frío", FAN_ONLY: "Solo ventilador", DRY: "Deshumidificar", ON: "Encendido", LOW: "Bajo", MEDIUM: "Medio", HIGH: "Alto", MIDDLE: "Intermedio", FOCUS: "Dirigido", DIFFUSE: "Difuso", QUIET: "Silencioso", BOTH: "Ambos", VERTICAL: "Vertical", HORIZONTAL: "Horizontal", NONE: "Ninguno", ECO: "Eco", AWAY: "Ausente", BOOST: "Potencia", COMFORT: "Confort", HOME: "Casa", SLEEP: "Sueño", ACTIVITY: "Actividad" };
