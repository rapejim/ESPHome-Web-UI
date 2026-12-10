import { createValuePresentation, updateValuePresentation } from "./card-presentation.js";

function getTextSensorPresentation(entity){const attributes=entity.attributes||{},raw=entity.state??attributes.value??attributes.state;return{title:entity.name||entity.objectId||"Sensor de texto",value:raw===null||raw===undefined||raw===""?"—":String(raw),description:entity.description||""};}
function createTextSensorCard(entity){const card=document.createElement("article");card.className="card sensor-card text-sensor-card";card.dataset.entityId=entity.id;const parts=createValuePresentation({includeUnit:false});card.append(parts.title,parts.value,parts.description);card._valuePresentation=parts;updateTextSensorCard(card,entity);return card;}
function updateTextSensorCard(card,entity){updateValuePresentation(card._valuePresentation,getTextSensorPresentation(entity));}
export { getTextSensorPresentation, createTextSensorCard, updateTextSensorCard };
