import { DASHBOARD_CONFIG, SIZES, isTopEntity, serializeDashboardConfig } from "./dashboard-config.js";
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
  class DashboardEditor extends HTMLElement{
    setData(config,entities,onSave){this.config=config;this.entities=entities;this.onSave=onSave;this.render();}
    field(label,control){const wrapper=h("label",{className:"editor-field"});wrapper.append(h("span",null,label),control);return wrapper;}
    render(){
      if(!this.config||!this.entities)return;
      const groups=cloneGroups(this.config.groups||[]);
      const domains=[...new Set([...BASE_DOMAINS,...this.entities.map(entity=>entity.domain),...groups.flatMap(group=>group.domains||[])].filter(domain=>typeof domain==="string"&&domain.length))].sort((a,b)=>a.localeCompare(b,"es"));
      // Re-rendering (new entities, saves) keeps the panel open.
      const details=h("details",{className:"dashboard-editor",open:!!this.querySelector(".dashboard-editor")?.open});
      details.append(h("summary",null,icon("tune")," Configurar dashboard"));
      const body=h("div",{className:"editor-body"});
      body.append(h("p",{className:"editor-help"},"Los cambios se guardan en el dispositivo y se conservan tras reiniciarlo."));
      const name=h("input",{type:"text",maxLength:"48",className:"input",value:this.config.deviceName||""});
      const subtitle=h("input",{type:"text",maxLength:"64",className:"input",value:this.config.subtitle||""});
      const show=h("input",{type:"checkbox",checked:this.config.showUnconfiguredEntities!==false});
      const sparklines=h("input",{type:"checkbox",checked:this.config.sparklines!==false});
      body.append(this.field("Nombre del panel",name),this.field("Subtítulo",subtitle),this.field("Mostrar entidades nuevas automáticamente",show),this.field("Mostrar tendencias de sensores y números",sparklines));
      const groupSection=h("details",{className:"editor-subsection"});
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
      const entitySection=h("details",{className:"editor-subsection"});
      entitySection.append(h("summary",null,"Entidades"));
      const entityContent=h("div",{className:"editor-subsection-content"});
      const list=h("div",{className:"editor-entities"}),rows=[];
      this.entities.slice().sort((a,b)=>(a.name||a.id).localeCompare(b.name||b.id,"es")).forEach(entity=>{
        const custom=this.config.entities[entity.id]||{};
        const row=h("div",{className:"editor-entity"});
        const visible=h("input",{type:"checkbox",checked:custom.visible===undefined?show.checked:custom.visible===true});
        const copy=h("div",{className:"editor-entity-copy"});
        copy.append(h("strong",null,entity.name||entity.id),h("small",null,entity.id));
        const label=h("input",{type:"text",maxLength:"32",className:"input",placeholder:"Etiqueta",value:custom.label||""});
        const description=h("input",{type:"text",maxLength:"40",className:"input",placeholder:"Descripción",value:custom.description||""});
        const group=h("select",{className:"input"});
        const size=h("select",{className:"input"},h("option",{value:""},"Auto"),SIZES.map(value=>h("option",{value},value.replace("x","×"))));size.value=custom.size||"";
        const order=h("input",{type:"number",min:"0",max:"999",step:"1",className:"input editor-order",value:custom.order===undefined?"":String(custom.order),placeholder:"Auto"});
        row.append(this.field("Mostrar",visible),copy,this.field("Etiqueta",label),this.field("Descripción",description),this.field("Grupo",group),this.field("Tamaño",size),this.field("Orden",order));
        // Trend for numeric tiles; top bar for sensors and buttons (Auto
        // follows the ESPHome entity category and device class).
        const spark=["sensor","number"].includes(entity.domain)&&h("input",{type:"checkbox",checked:custom.spark!==false});
        const top=["sensor","text_sensor","button"].includes(entity.domain)&&h("select",{className:"input"},h("option",{value:""},"Auto"),h("option",{value:"1"},"Sí"),h("option",{value:"0"},"No"));
        if(top)top.value=custom.top===undefined?"":custom.top?"1":"0";
        if(spark)row.append(this.field("Tendencia",spark));if(top)row.append(this.field("Barra superior",top));
        list.append(row);rows.push({entity,visible,label,description,group,size,order,spark,top});
      });
      entityContent.append(list);
      entitySection.append(entityContent);
      body.append(entitySection);
      const footer=h("div",{className:"editor-footer"});
      const size=h("span",{className:"editor-size"});
      const save=h("button",{type:"button",className:"button primary"},"Guardar cambios");
      const reset=h("button",{type:"button",className:"button secondary"},"Restablecer valores de fábrica");
      const status=h("span",{className:"editor-status","aria-live":"polite"});
      footer.append(size,save,reset,status);body.append(footer);details.append(body);
      const compatibleGroups=entity=>groups.filter(g=>g.domains.includes(entity.domain));
      const defaultGroup=entity=>compatibleGroups(entity)[0];
      const refreshGroupOptions=()=>{
        rows.forEach(row=>{
          const previous=row.group.value||this.config.entities?.[row.entity.id]?.group;
          row.group.replaceChildren();
          const compatible=compatibleGroups(row.entity);
          compatible.forEach(group=>row.group.append(h("option",{value:group.id},group.title)));
          row.group.append(h("option",{value:"other"},"Otras entidades"));
          const fallback=defaultGroup(row.entity);
          row.group.value=compatible.some(g=>g.id===previous)?previous:(fallback?fallback.id:"other");
        });
      };
      const buildConfig=()=>{
        const entities={};
        rows.forEach(row=>{
          const custom={};
          if(row.visible.checked!==show.checked)custom.visible=row.visible.checked;
          const label=row.label.value.trim();if(label&&label!==row.entity.name)custom.label=label;
          const description=row.description.value.trim();if(description)custom.description=description;if(row.size.value)custom.size=row.size.value;
          const fallback=defaultGroup(row.entity);
          if(row.group.value!==(fallback?fallback.id:"other"))custom.group=row.group.value;
          if(row.order.value.trim()!=="")custom.order=Math.max(0,Math.min(999,Number(row.order.value)||0));
          if(row.spark&&!row.spark.checked)custom.spark=false;
          if(row.top?.value&&(row.top.value==="1")!==isTopEntity(row.entity))custom.top=row.top.value==="1";
          if(Object.keys(custom).length)entities[row.entity.id]=custom;
        });
        return serializeDashboardConfig({deviceName:name.value.trim(),subtitle:subtitle.value.trim(),showUnconfiguredEntities:show.checked,sparklines:sparklines.checked,groups:cloneGroups(groups),entities},this.entities);
      };
      const updateSize=()=>{
        const bytes=new TextEncoder().encode(JSON.stringify(buildConfig())).length;
        size.textContent="Configuración: "+bytes+"/768 bytes";
        size.classList.toggle("over-limit",bytes>768);save.disabled=bytes>768;
      };
      const refreshGroups=()=>{
        groupList.replaceChildren();
        groups.forEach((group,index)=>{
          const card=h("div",{className:"editor-group"});
          const heading=h("div",{className:"editor-group-heading"});
          heading.append(h("strong",null,group.title));
          const groupOrder=h("input",{type:"number",min:"0",max:"999",step:"1",className:"input editor-order",value:String(group.order??(index+1)*10),"aria-label":"Orden de "+group.title});
          groupOrder.addEventListener("input",()=>{group.order=Math.max(0,Math.min(999,Number(groupOrder.value)||0));updateSize();});
          const remove=h("button",{type:"button",className:"button danger"},"Eliminar");
          remove.addEventListener("click",()=>{
            const index=groups.findIndex(item=>item.id===group.id);if(index>=0)groups.splice(index,1);
            rows.forEach(row=>{if(row.group.value===group.id){const fallback=defaultGroup(row.entity);row.group.value=fallback?fallback.id:"other";}});
            refreshGroups();refreshGroupOptions();updateSize();
          });
          heading.append(this.field("Orden",groupOrder),remove);
          const title=h("input",{type:"text",maxLength:"24",className:"input",value:group.title});
          title.addEventListener("input",()=>{group.title=title.value;heading.querySelector("strong").textContent=group.title;refreshGroupOptions();updateSize();});
          const domainOptions=h("div",{className:"editor-domain-options"});
          domains.forEach(domain=>{
            const chip=domainChip(domain,group.domains.includes(domain),checked=>{
              group.domains=checked?[...new Set([...group.domains,domain])]:group.domains.filter(item=>item!==domain);
                            refreshGroupOptions();updateSize();
            });
            domainOptions.append(chip);
          });
          const domainField=h("div",{className:"editor-field"});domainField.append(h("span",null,"Dominios"),domainOptions);card.append(heading,this.field("Nombre",title),domainField);groupList.append(card);
        });
      };
      refreshGroups();refreshGroupOptions();
      show.addEventListener("change",()=>{rows.forEach(row=>row.visible.checked=show.checked);updateSize();});
      [name,subtitle,show,sparklines,...rows.flatMap(row=>[row.visible,row.label,row.description,row.group,row.size,row.order,row.spark,row.top])].filter(Boolean).forEach(input=>input.addEventListener("input",updateSize));
      add.addEventListener("click",()=>{
        const title=newName.value.trim();if(!title){status.textContent="Indica un nombre para el grupo.";return;}
        const id=title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,18);
        if(!id||groups.some(group=>group.id===id)){status.textContent="Nombre de grupo no válido o repetido.";return;}
        const selectedDomains=domains.filter(domain=>domainChecks[domain]?.checked);
        groups.push({id,title,domains:selectedDomains,order:(groups.length+1)*10});
        newName.value="";refreshGroups();refreshGroupOptions();updateSize();
      });
      save.addEventListener("click",async()=>{
        save.disabled=true;status.textContent="Guardando…";
        try{await this.onSave(buildConfig());status.textContent="Guardado correctamente.";}
        catch(error){status.textContent=error.message||"No se pudo guardar.";}
        save.disabled=false;
      });
      reset.addEventListener("click",async()=>{
        if(typeof globalThis.confirm==="function"&&!globalThis.confirm("Se perderán los cambios personalizados y se recuperará la configuración incluida en el firmware. ¿Continuar?"))return;
        reset.disabled=true;save.disabled=true;status.textContent="Restableciendo…";
        try{await this.onSave({});status.textContent="Configuración de fábrica restaurada.";}
        catch(error){status.textContent=error.message||"No se pudo restablecer.";}
        reset.disabled=false;save.disabled=false;
      });
      this.replaceChildren(details);updateSize();
    }
  }
  if(typeof customElements!=="undefined"&&!customElements.get("dashboard-editor"))customElements.define("dashboard-editor",DashboardEditor);
  export { DashboardEditor };
