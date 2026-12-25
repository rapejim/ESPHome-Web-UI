// English interface texts. Same names as es.js (see the notes there).

// Language of the document and locale of dates and numbers.
export const LANG = "en";
export const LOCALE = "en-US";

// Shell: header, navigation, footer and messages (poc-app.js).
export const eyebrow = "ESPHOME · LOCAL CONTROL";
export const defaultTitle = "My device";
export const defaultSubtitle = "Standalone control panel";
export const sections = "Sections";
export const navAll = "All";
export const navLogs = "Log";
export const navEditor = "Settings";
export const deviceLog = "Device log";
export const noExternalServices = "No external services";
export const protocolError = "An update from the device could not be read.";
export const configSaved = "Settings saved.";
export const configUnchanged = "The settings were already saved.";
export const detailsError = (name, message) => `Could not load the capabilities of ${name}: ${message}`;
export const sending = "Sending command…";
export const sent = "Command sent.";
export const sendError = (message) => `Could not send the command: ${message}`;

// Connection (esphome-client.js).
export const connecting = "Connecting…";
export const connected = "Connected";
export const reconnecting = "Reconnecting…";
export const noCommunication = "No communication";
export const disconnected = "Disconnected";

// Errors of requests to the device (esphome-adapter.js, esphome-client.js).
export const storageMissing = "The dashboard_storage component is missing: settings cannot be saved.";
export const storageInvalid = "Invalid settings or larger than 4 KB.";
export const storageWriteFailed = "The device could not write them to its memory.";
export const deviceError = (status) => `Device error (HTTP ${status}).`;
export const offline = "No connection to the device.";
export const badEntityId = "Invalid entity identifier.";
export const badAction = "Invalid entity action.";
export const adapterClosed = "The ESPHome adapter is disconnected.";
export const badJson = "Invalid JSON";
export const badJsonResponse = (operation) => `${operation}: invalid JSON response.`;
export const opReadConfig = "Read dashboard settings";
export const opSaveConfig = "Save dashboard settings";
export const opReadDetails = "Read entity capabilities";
export const opCommand = "Send entity command";
export const noFetch = "Fetch API not available";
export const badDomain = "The domain must be a non-empty string.";
export const badComponent = (domain) => `The "${domain}" component must implement create(), update() and dispose().`;

// Dashboard editor (dashboard-editor.js) and default groups (dashboard-config.js).
export const configure = "Configure dashboard";
export const editorHelp = "Changes are saved on the device and kept after a restart.";
export const noStorage = "This device does not have the dashboard_storage component.";
export const noStorageHelp = "Changes are shown as a preview but cannot be saved. Add dashboard_storage: to the YAML (ESP32 only) and install the firmware again.";
export const howToAdd = "How to add it";
// Wiki page, in the same language, that explains how to add the component.
export const howToAddUrl = "https://github.com/rapejim/ESPHome-Web-UI/wiki/Troubleshooting#the-editor-says-dashboard_storage-is-missing";
export const dashboardName = "Dashboard name";
export const subtitle = "Subtitle";
export const showNew = "Show new entities automatically";
export const sparklines = "Chart background on sensors and numbers";
export const groups = "Groups";
export const groupName = "Group name";
export const addGroup = "Add group";
export const entities = "Entities";
export const title = "Title";
export const group = "Group";
export const auto = "Auto";
export const show = "Show";
export const size = "Size";
export const order = "Order";
export const groupOrder = (name) => `Order of ${name}`;
export const esphomeGroup = "Group defined in the ESPHome YAML (sorting_groups); its initial order is its sorting_weight. An empty field goes back to the YAML value.";
export const fixedGroup = "Fixed group of the interface: the YAML decides its entities. An empty field goes back to its original value.";
export const spark = "Chart background";
export const topBar = "Top bar";
// Positions of the top bar switch: show, automatic, hide.
export const topChoices = ["Yes", "Auto", "No"];
export const name = "Name";
export const domains = "Domains";
export const remove = "Delete";
export const bytesUsed = "Bytes used";
export const spaceShort = (percent) => `Used: ${percent} %`;
export const spaceUsed = (percent) => `Space used: ${percent} %`;
export const save = "Save changes";
export const discard = "Discard";
export const reset = "Reset";
export const resetConfirm = "Your custom changes will be lost and the settings built into the firmware will be restored. Continue?";
export const needGroupName = "Enter a name for the group.";
export const badGroupName = "Invalid or duplicate group name.";
export const saving = "Saving…";
export const savedOk = "Saved.";
export const saveFailed = "Could not save.";
export const resetting = "Resetting…";
export const resetDone = "Factory settings restored.";
export const resetFailed = "Could not reset.";
export const groupReadings = "Sensors";
export const groupControls = "Controls";
export const groupConfig = "Configuration";
export const groupDiagnostic = "Diagnostic";
export const groupOther = "Other entities";

// Edit mode (edit-mode.js, inline-text.js) and the menu of a tile.
export const editMode = "Edit mode";
export const appActions = "Interface";
export const editDashboard = "Edit dashboard";
export const undo = "Undo";
export const exit = "Exit";
export const saveShort = "Save";
export const noStorageShort = "dashboard_storage is missing: cannot save";
export const overLimit = (bytes, limit) => `Too many changes: ${bytes} of ${limit} bytes`;
export const moveTile = (name) => `Move or options of ${name}`;
export const moveGroup = (name) => `Move group ${name}`;
export const editText = (name) => `Edit ${name}`;
export const restoreText = (name) => `Restore “${name}”`;
export const confirmText = "Confirm";
export const cancelText = "Discard text";
export const moveBefore = "Move before";
export const moveAfter = "Move after";
export const topAdd = "Add to the top bar";
export const topRemove = "Remove from the top bar";
export const hide = "Hide";
export const hideTile = (name) => `Hide ${name}`;
export const showTile = (name) => `Show ${name}`;
export const copyName = "Copy name";
export const copyValue = (value) => `Copy value: ${value}`;
export const copied = "✓ Copied";
export const copyFailed = "Could not copy";

// Device log (log-panel.js).
export const logEmpty = "Device messages will appear here.";
export const logWaiting = "Waiting for messages…";
export const logLive = "Receiving messages in real time";
export const logPaused = "Paused";
export const logPending = (count) => `Paused · ${count} pending`;
export const logCleared = "Log cleared";
export const pause = "Pause";
export const resume = "Resume";
export const clear = "Clear";
export const levels = "Levels";
export const dateTime = "Date and time";
// Log levels: error, warning, info, debug, verbose.
export const levelNames = ["Error", "Warning", "Info", "Debug", "Verbose"];

// Theme (theme-control.js), back to top (to-top.js), drop-downs (option-control.js).
export const themeLabels = { auto: "Auto", light: "Light", dark: "Dark" };
export const themeNames = { auto: "automatic", light: "light", dark: "dark" };
export const themeAria = (theme) => `${theme[0].toUpperCase() + theme.slice(1)} theme. Change theme`;
export const themeTitle = (theme) => `Theme: ${theme}`;
export const toTop = "Back to top";
export const choose = "Select";

// Confirmations: a top bar button, an action of a tile (verb and entity name).
export const confirmPress = (name) => `${name}?`;
export const confirmAction = (action, name) => `${action} ${name}?`;

// Entity tiles: fallback names, states and controls (domains.js, entity-engine.js
// and the light, fan, climate and cover components).
export const sensor = "Sensor";
export const textSensor = "Text sensor";
export const binarySensor = "Binary sensor";
export const switchName = "Switch";
export const buttonName = "Button";
export const numberName = "Number";
export const selectName = "Select";
export const lockName = "Lock";
export const valveName = "Valve";
export const textName = "Text";
export const dateName = "Date";
export const timeName = "Time";
export const eventName = "Event";
export const updateName = "Update";
export const alarmName = "Alarm";
export const heaterName = "Water heater";
export const lightName = "Light";
export const fanName = "Fan";
export const climateName = "Climate";
export const coverName = "Cover";
export const unknown = "Unknown";
export const active = "Active";
export const inactive = "Inactive";
export const on = "On";
export const off = "Off";
export const lightOn = "On";
export const lightOff = "Off";
export const action = "Action";
export const noValue = "No value";
export const lastEvent = "Last event";
export const press = "Press";
export const install = "Install";
export const value = "Value";
export const option = "Option";
export const code = "Code";
export const lock = "Lock";
export const unlock = "Unlock";
export const open = "Open";
export const stop = "Stop";
export const close = "Close";
export const disarm = "Disarm";
export const position = "Position";
export const isOpen = "Open";
export const isClosed = "Closed";
export const opening = "Opening…";
export const closing = "Closing…";
export const openAt = (percent) => `Open · ${percent} %`;
export const coverOpening = "Opening";
export const coverClosing = "Closing";
export const assumed = (state) => `${state} (assumed state)`;
export const positionAt = (percent) => `Position: ${percent} %`;
export const unknownState = "Unknown state";
export const stopTilt = "Stop tilt";
export const tilt = "Tilt";
export const speed = "Speed";
export const oscillation = "Oscillation";
export const color = "Color";
export const pickColor = "Choose color";
export const brightness = "Brightness";
export const whiteChannel = "White channel";
export const temperature = "Temperature";
export const effect = "Effect";
export const noEffect = "None";
export const transition = "Transition";
export const transitionTime = "Transition time";
export const instant = "Instant";
export const mode = "Mode";
export const fanMode = "Fan";
export const swing = "Swing";
export const preset = "Preset";
export const targetTemperature = "Target temperature";
export const minTemperature = "Minimum temperature";
export const maxTemperature = "Maximum temperature";
export const lockStates = { LOCKED: "Locked", UNLOCKED: "Unlocked", JAMMED: "Jammed", LOCKING: "Locking…", UNLOCKING: "Unlocking…", OPENING: "Opening…", OPEN: "Open" };
// Alarm states; the armed ones also name the buttons that arm the alarm.
export const alarmStates = { DISARMED: "Disarmed", ARMED_HOME: "Home", ARMED_AWAY: "Away", ARMED_NIGHT: "Night", ARMED_VACATION: "Vacation", PENDING: "Pending", ARMING: "Arming…", DISARMING: "Disarming…", TRIGGERED: "Triggered!" };
export const updateStates = { "NO UPDATE": "Up to date", "UPDATE AVAILABLE": "Update available", INSTALLING: "Installing…" };
export const heaterModes = { OFF: "Off", ECO: "Eco", ELECTRIC: "Electric", PERFORMANCE: "Performance", HIGH_DEMAND: "High demand", HEAT_PUMP: "Heat pump", GAS: "Gas" };
// Climate modes, actions and options; unknown values are shown as sent.
export const climateLabels = { HEATING: "Heating", COOLING: "Cooling", IDLE: "Idle", DRYING: "Drying", FAN: "Fan", OFF: "Off", HEAT: "Heat", COOL: "Cool", AUTO: "Auto", HEAT_COOL: "Heat / cool", FAN_ONLY: "Fan only", DRY: "Dry", ON: "On", LOW: "Low", MEDIUM: "Medium", HIGH: "High", MIDDLE: "Middle", FOCUS: "Focus", DIFFUSE: "Diffuse", QUIET: "Quiet", BOTH: "Both", VERTICAL: "Vertical", HORIZONTAL: "Horizontal", NONE: "None", ECO: "Eco", AWAY: "Away", BOOST: "Boost", COMFORT: "Comfort", HOME: "Home", SLEEP: "Sleep", ACTIVITY: "Activity" };
