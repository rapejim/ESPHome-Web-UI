import { dropdown } from "./option-control.js";
import { hold, pick } from "./draft.js";
import { createTile, setTile } from "./tile.js";

function getSelectPresentation(entity) {
  const a = entity.attributes || {}, options = Array.isArray(a.option) ? [...new Set(a.option.filter((x) => typeof x === "string"))] : [];
  return { name: entity.name || entity.objectId || "Selector", value: typeof a.value === "string" ? a.value : typeof entity.state === "string" ? entity.state : "", options };
}
function buildSelectCommandParams(option, options) {
  const p = new URLSearchParams();
  if (typeof option === "string" && options.includes(option)) p.set("option", option);
  return p;
}
function createSelectCard(entity, onCommand) {
  const card = createTile(entity, "select-card", { icon: "☷", body: true });
  card._dropdown = dropdown("Opción");
  card._choose = (option) => {
    const params = buildSelectCommandParams(option, card._options || []);
    if (!params.has("option")) return;
    hold(card, { option });
    onCommand(entity.id, "set", params);
  };
  card._tile.body.append(card._dropdown.field);
  card._refresh = () => updateSelectCard(card, card._entity);
  updateSelectCard(card, entity);
  return card;
}
function updateSelectCard(card, entity) {
  const v = getSelectPresentation(entity);
  card._entity = entity;
  card._options = v.options;
  setTile(card, { name: v.name, size: "2x1" });
  card._dropdown.update(v.options, pick(card, "option", v.value), card._choose);
  card.hidden = !v.options.length;
}
export { getSelectPresentation, buildSelectCommandParams, createSelectCard, updateSelectCard };
