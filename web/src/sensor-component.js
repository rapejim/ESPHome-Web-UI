import { createValuePresentation, updateValuePresentation } from "./card-presentation.js";

function getSensorPresentation(entity){const a=entity.attributes||{};return{title:entity.name||entity.objectId||"Sensor",value:entity.state==null?"—":String(entity.state),unit:a.unit_of_measurement||"",description:entity.description||""};}
function createSensorCard(entity){const card=document.createElement("article");card.className="card sensor-card";card.dataset.entityId=entity.id;const parts=createValuePresentation();card.append(parts.title,parts.value,parts.unit,parts.description);card._valuePresentation=parts;updateSensorCard(card,entity);return card;}
function updateSensorCard(card,entity){updateValuePresentation(card._valuePresentation,getSensorPresentation(entity));}
export { getSensorPresentation, createSensorCard, updateSensorCard };
