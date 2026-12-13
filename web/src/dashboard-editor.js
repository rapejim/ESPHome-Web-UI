import { CONFIG_LIMIT, DASHBOARD_CONFIG, SIZES, defaultGroup, isTopEntity, serializeDashboardConfig } from "./dashboard-config.js";
import { h } from "./dom.js";
import { icon } from "./icons.js";

// Domain chips: every domain of the default groups plus the ones in use.
const BASE_DOMAINS=DASHBOARD_CONFIG.groups.flatMap((group)=>group.domains);
  const cloneGroups=groups=>groups.map(group=>({...group,domains:[...group.domains]}));
  const domainChip=(domain,checked,onChange)=>{
    const chip=h("label",{className:"editor-domain-chip"});
    const input=h("input",{type:"checkbox",checked});
    input.addEventListener("change",()=>onChange(input.checked));
    chip.append(input,h("span",null,domain));
    return chip;
  };
  // Single choice among chips (radio inputs): `value` reads and sets the
  // checked one and setOptions([[value,label]]) rebuilds them.
  const chipChoice=(name,label)=>{
    const box=h("div",{className:"editor-domain-options",role:"radiogroup","aria-label":label});
    Object.defineProperty(box,"value",{get:()=>box.querySelector("input:checked")?.value||"",set:value=>box.querySelectorAll("input").forEach(input=>input.checked=input.value===value)});
    box.setOptions=options=>box.replaceChildren(...options.map(([value,text])=>{const chip=domainChip(text,false,()=>{}),input=chip.querySelector("input");input.type="radio";input.name=name;input.value=value;return chip;}));
    return box;
  };
  // Three-position switch for the top bar: Sí (left), Auto (centre), No (right).
  const TOP=["1","","0"],TOP_TEXT=["Sí","Auto","No"];
  const triSwitch=value=>{
    const input=h("input",{type:"range",min:"0",max:"2",step:"1",value:String(TOP.indexOf(value)),"aria-label":"Barra superior"});
    const sync=()=>{input.dataset.pos=input.value;input.setAttribute("aria-valuetext",TOP_TEXT[input.value]);};
    input.addEventListener("input",sync);sync();
    return input;
  };
  class DashboardEditor extends HTMLElement{
    // onPreview(config) applies unsaved changes to the dashboard as they are
    // made; onPreview(null) goes back to the saved configuration. `changed`
    // says that the config shown is such an unsaved preview. Without
    // `storage` (no dashboard_storage in the firmware) changes can only be
    // previewed: a notice explains why and saving and resetting are off.
    setData(config,entities,onSave,onPreview,changed=false,storage=true){this.config=config;this.entities=entities;this.onSave=onSave;this.onPreview=onPreview;this.changed=changed;this.storage=storage;this.render();}
    field(label,control){const wrapper=h("label",{className:"editor-field"});wrapper.append(h("span",null,label),control);return wrapper;}
    render(){
      if(!this.config||!this.entities)return;
      const groups=cloneGroups(this.config.groups||[]);
      const domains=[...new Set([...BASE_DOMAINS,...this.entities.map(entity=>entity.domain),...groups.flatMap(group=>group.domains||[])].filter(domain=>typeof domain==="string"&&domain.length))].sort((a,b)=>a.localeCompare(b,"es"));
      // Re-rendering (new entities, saves, discards) keeps open what was open.
      const wasOpen=[...this.querySelectorAll("details")].map(d=>d.open);
      const details=h("details",{className:"dashboard-editor",open:!!wasOpen[0]});
      // Closing the editor without saving drops the preview.
      details.addEventListener("toggle",()=>{if(!details.open&&!discard.disabled)this.onPreview?.(null);});
      details.append(h("summary",null,icon("tune")," Configurar dashboard"));
      const body=h("div",{className:"editor-body"});
      body.append(this.storage?h("p",{className:"editor-help"},"Los cambios se guardan en el dispositivo y se conservan tras reiniciarlo."):h("div",{className:"editor-warning",role:"note"},
        h("strong",null,"Este dispositivo no tiene el componente dashboard_storage."),
        h("p",null,"Los cambios se ven en vista previa, pero no se pueden guardar. Añade dashboard_storage: al YAML (solo ESP32) y vuelve a instalar el firmware."),
        h("a",{href:"https://github.com/rapejim/ESPHome-Web-UI/wiki",target:"_blank"},"Cómo añadirlo")));
      const name=h("input",{type:"text",maxLength:"48",className:"input",value:this.config.deviceName||""});
      const subtitle=h("input",{type:"text",maxLength:"64",className:"input",value:this.config.subtitle||""});
      const show=h("input",{type:"checkbox",checked:this.config.showUnconfiguredEntities!==false});
      const sparklines=h("input",{type:"checkbox",checked:this.config.sparklines!==false});
      body.append(this.field("Nombre del panel",name),this.field("Subtítulo",subtitle),this.field("Mostrar entidades nuevas automáticamente",show),this.field("Fondo con gráfica en sensores y números",sparklines));
      const groupSection=h("details",{className:"editor-subsection",open:!!wasOpen[1]});
      groupSection.append(h("summary",null,"Grupos"));
      const groupContent=h("div",{className:"editor-subsection-content"});
      const groupList=h("div",{className:"editor-groups"});
      const create=h("div",{className:"editor-group-create"});
      const newName=h("input",{type:"text",maxLength:"24",className:"input",placeholder:"Nombre del grupo"});
      const domainChecks={};
      const domainBox=h("div",{className:"editor-domain-options"});
      domains.forEach(domain=>{const chip=domainChip(domain,["sensor","binary_sensor"].includes(domain),()=>{});domainChecks[domain]=chip.querySelector("input");domainBox.append(chip);});
      const add=h("button",{type:"button",className:"button secondary"},"Añadir grupo");
      create.append(newName,domainBox,add);
      groupContent.append(create,groupList);
      groupSection.append(groupContent);
      body.append(groupSection);
      const entitySection=h("details",{className:"editor-subsection",open:!!wasOpen[2]});
      entitySection.append(h("summary",null,"Entidades"));
      const entityContent=h("div",{className:"editor-subsection-content"});
      const list=h("div",{className:"editor-entities"}),rows=[];
      this.entities.slice().sort((a,b)=>(a.name||a.id).localeCompare(b.name||b.id,"es")).forEach(entity=>{
        const custom=this.config.entities[entity.id]||{};
        // Entity card: name and visibility on top, then the fields in as many
        // columns as fit; the group chips take a whole row.
        const row=h("div",{className:"editor-entity"});
        const visible=h("input",{type:"checkbox",checked:custom.visible===undefined?show.checked:custom.visible===true});
        const copy=h("div",{className:"editor-entity-copy"});
        copy.append(h("strong",null,entity.name||entity.id),h("small",null,entity.id));
        const label=h("input",{type:"text",maxLength:"32",className:"input",placeholder:"Título",value:custom.label||""});
        const description=h("input",{type:"text",maxLength:"40",className:"input",placeholder:"Subtítulo",value:custom.description||""});
        const group=chipChoice("group-"+entity.id,"Grupo");
        const size=h("select",{className:"input"},h("option",{value:""},"Auto"),SIZES.map(value=>h("option",{value},value.replace("x","×"))));size.value=custom.size||"";
        const order=h("input",{type:"number",min:"0",max:"999",step:"1",className:"input editor-order",value:custom.order===undefined?"":String(custom.order),placeholder:"Auto"});
        row.append(h("div",{className:"editor-entity-head"},copy,h("label",{className:"check"},visible," Mostrar")),this.field("Título",label),this.field("Subtítulo",description),this.field("Tamaño",size),this.field("Orden",order));
        // Background chart for numeric tiles; top bar for sensors and buttons
        // (Auto follows the ESPHome entity category and device class).
        const spark=["sensor","number"].includes(entity.domain)&&h("input",{type:"checkbox",checked:custom.spark!==false});
        const top=["sensor","text_sensor","button"].includes(entity.domain)&&triSwitch(custom.top===undefined?"":custom.top?"1":"0");
        if(spark)row.append(this.field("Fondo con gráfica",spark));
        if(top)row.append(this.field("Barra superior",h("span",{className:"tri"},top,TOP_TEXT.map(text=>h("small",null,text)))));
        const groupField=h("div",{className:"editor-field editor-entity-group"});groupField.append(h("span",null,"Grupo"),group);row.append(groupField);
        list.append(row);rows.push({entity,visible,label,description,group,size,order,spark,top});
      });
      entityContent.append(list);
      entitySection.append(entityContent);
      body.append(entitySection);
      // Footer: size and status on their own line, then the actions.
      const footer=h("div",{className:"editor-footer"});
      // Space used as a percentage; the info button toggles a tooltip with
      // the bytes and closes when it loses focus or on a tap elsewhere.
      const usage=h("span"),tip=h("span",{className:"tip",id:"config-size-tip",role:"tooltip",hidden:true});
      const outside=event=>{if(!info.contains(event.target))showTip(false);};
      const showTip=open=>{tip.hidden=!open;info.setAttribute("aria-expanded",open);document[(open?"add":"remove")+"EventListener"]("pointerdown",outside);};
      const info=h("button",{type:"button",className:"info","aria-label":"Bytes ocupados","aria-expanded":"false","aria-describedby":"config-size-tip",
        onclick:()=>showTip(tip.hidden),onblur:()=>showTip(false),onkeydown:event=>{if(event.key==="Escape")showTip(false);}},"i");
      const size=h("span",{className:"editor-size"},usage,h("span",{className:"info-wrap"},info,tip));
      const save=h("button",{type:"button",className:"button primary"},"Guardar cambios");
      const discard=h("button",{type:"button",className:"button secondary",disabled:!this.changed,onclick:()=>this.onPreview?.(null)},"Descartar");
      const reset=h("button",{type:"button",className:"button danger",disabled:!this.storage},"Restablecer");
      const status=h("span",{className:"editor-status","aria-live":"polite"});
      footer.append(size,status,reset,discard,save);body.append(footer);details.append(body);
      // The group list offers the groups of the entity's domain and the one
      // ESPHome metadata gives it (Sistema, sorting_group); the effective group
      // is selected.
      const groupOf=entity=>defaultGroup(entity,groups).id;
      const refreshGroupOptions=()=>{
        rows.forEach(row=>{
          const previous=row.group.value||this.config.entities?.[row.entity.id]?.group;
          const fallback=defaultGroup(row.entity,groups);
          const options=[...groups.filter(g=>g.domains.includes(row.entity.domain)),fallback].filter((g,i,list)=>list.findIndex(x=>x.id===g.id)===i);
          row.group.setOptions([...options.map(g=>[g.id,g.title]),...options.some(g=>g.id==="other")?[]:[["other","Otras entidades"]]]);
          row.group.value=options.some(g=>g.id===previous)?previous:fallback.id;
        });
      };
      const buildConfig=()=>{
        const entities={};
        rows.forEach(row=>{
          const custom={};
          if(row.visible.checked!==show.checked)custom.visible=row.visible.checked;
          const label=row.label.value.trim();if(label&&label!==row.entity.name)custom.label=label;
          const description=row.description.value.trim();if(description)custom.description=description;if(row.size.value)custom.size=row.size.value;
          if(row.group.value!==groupOf(row.entity))custom.group=row.group.value;
          if(row.order.value.trim()!=="")custom.order=Math.max(0,Math.min(999,Number(row.order.value)||0));
          if(row.spark&&!row.spark.checked)custom.spark=false;
          const top=row.top&&TOP[row.top.value];if(top&&(top==="1")!==isTopEntity(row.entity))custom.top=top==="1";
          if(Object.keys(custom).length)entities[row.entity.id]=custom;
        });
        return serializeDashboardConfig({deviceName:name.value.trim(),subtitle:subtitle.value.trim(),showUnconfiguredEntities:show.checked,sparklines:sparklines.checked,groups:cloneGroups(groups),entities},this.entities);
      };
      const updateSize=()=>{
        const bytes=new TextEncoder().encode(JSON.stringify(buildConfig())).length;
        usage.textContent="Espacio usado: "+Math.ceil(bytes*100/CONFIG_LIMIT)+" %";tip.textContent=bytes+" / "+CONFIG_LIMIT+" bytes";
        size.classList.toggle("over-limit",bytes>CONFIG_LIMIT);save.disabled=!this.storage||bytes>CONFIG_LIMIT;
      };
      // Every change is previewed on the dashboard; Descartar undoes it.
      const changed=()=>{updateSize();discard.disabled=false;this.onPreview?.(buildConfig());};
      const refreshGroups=()=>{
        groupList.replaceChildren();
        groups.forEach((group,index)=>{
          const card=h("div",{className:"editor-group"});
          // One line: name, order and delete; then the domain chips.
          const heading=h("div",{className:"editor-group-heading"});
          const groupOrder=h("input",{type:"number",min:"0",max:"999",step:"1",className:"input editor-order",value:String(group.order??(index+1)*10),"aria-label":"Orden de "+group.title});
          groupOrder.addEventListener("input",()=>{group.order=Math.max(0,Math.min(999,Number(groupOrder.value)||0));changed();});
          const remove=h("button",{type:"button",className:"button danger"},"Eliminar");
          remove.addEventListener("click",()=>{
            const index=groups.findIndex(item=>item.id===group.id);if(index>=0)groups.splice(index,1);
            rows.forEach(row=>{if(row.group.value===group.id)row.group.value=groupOf(row.entity);});
            refreshGroups();refreshGroupOptions();changed();
          });
          const title=h("input",{type:"text",maxLength:"24",className:"input",value:group.title});
          title.addEventListener("input",()=>{group.title=title.value;refreshGroupOptions();changed();});
          heading.append(this.field("Nombre",title),this.field("Orden",groupOrder),remove);
          const domainOptions=h("div",{className:"editor-domain-options"});
          domains.forEach(domain=>{
            const chip=domainChip(domain,group.domains.includes(domain),checked=>{
              group.domains=checked?[...new Set([...group.domains,domain])]:group.domains.filter(item=>item!==domain);
                            refreshGroupOptions();changed();
            });
            domainOptions.append(chip);
          });
          const domainField=h("div",{className:"editor-field"});domainField.append(h("span",null,"Dominios"),domainOptions);card.append(heading,domainField);groupList.append(card);
        });
      };
      refreshGroups();refreshGroupOptions();
      show.addEventListener("change",()=>{rows.forEach(row=>row.visible.checked=show.checked);changed();});
      [name,subtitle,show,sparklines,...rows.flatMap(row=>[row.visible,row.label,row.description,row.group,row.size,row.order,row.spark,row.top])].filter(Boolean).forEach(input=>input.addEventListener("input",changed));
      add.addEventListener("click",()=>{
        const title=newName.value.trim();if(!title){status.textContent="Indica un nombre para el grupo.";return;}
        const id=title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,18);
        if(!id||groups.some(group=>group.id===id)){status.textContent="Nombre de grupo no válido o repetido.";return;}
        const selectedDomains=domains.filter(domain=>domainChecks[domain]?.checked);
        groups.push({id,title,domains:selectedDomains,order:(groups.length+1)*10});
        newName.value="";refreshGroups();refreshGroupOptions();changed();
      });
      save.addEventListener("click",async()=>{
        save.disabled=true;status.textContent="Guardando…";
        try{await this.onSave(buildConfig());status.textContent="Guardado correctamente.";}
        catch(error){status.textContent=error.message||"No se pudo guardar.";}
        updateSize();
      });
      reset.addEventListener("click",async()=>{
        if(typeof globalThis.confirm==="function"&&!globalThis.confirm("Se perderán los cambios personalizados y se recuperará la configuración incluida en el firmware. ¿Continuar?"))return;
        reset.disabled=true;save.disabled=true;status.textContent="Restableciendo…";
        try{await this.onSave({});status.textContent="Configuración de fábrica restaurada.";}
        catch(error){status.textContent=error.message||"No se pudo restablecer.";}
        reset.disabled=!this.storage;updateSize();
      });
      this.replaceChildren(details);updateSize();
    }
  }
  if(typeof customElements!=="undefined"&&!customElements.get("dashboard-editor"))customElements.define("dashboard-editor",DashboardEditor);
  export { DashboardEditor };
