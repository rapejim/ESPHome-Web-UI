import { CONFIG_LIMIT, DASHBOARD_CONFIG, FIXED_GROUPS, SIZES, configBytes, defaultGroup, isTopEntity, serializeDashboardConfig } from "./dashboard-config.js";
import { h } from "./dom.js";
import { icon } from "./icons.js";
import * as T from "./i18n/index.js";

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
  const TOP=["1","","0"],TOP_TEXT=T.topChoices;
  const triSwitch=value=>{
    const input=h("input",{type:"range",min:"0",max:"2",step:"1",value:String(TOP.indexOf(value)),"aria-label":T.topBar});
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
      // ESPHome sorting groups (web_server version 3) and the changes made to
      // them here, by name: an empty field keeps the YAML's value.
      const esphomeGroups=this.config.esphomeGroups||[],sgEdits=JSON.parse(JSON.stringify(this.config.sortingGroups||{}));
      const sgTitled=()=>esphomeGroups.map(g=>({...g,title:sgEdits[g.name]?.title||g.name}));
      // Fixed groups (Configuración, Diagnóstico, Otras entidades) in use:
      // changed like the ESPHome ones, under "#" and their id.
      const titleOf=g=>FIXED_GROUPS.includes(g)&&sgEdits["#"+g.id]?.title||g.title;
      const namedGroups=()=>[...FIXED_GROUPS.filter(g=>sgEdits["#"+g.id]||this.entities.some(e=>defaultGroup(e,groups,esphomeGroups)===g)).map(g=>({name:"#"+g.id,title:g.title,weight:g.order,help:T.fixedGroup})),
        ...esphomeGroups.map(g=>({name:g.name,title:g.name,weight:g.weight,help:T.esphomeGroup}))];
      const domains=[...new Set([...BASE_DOMAINS,...this.entities.map(entity=>entity.domain),...groups.flatMap(group=>group.domains||[])].filter(domain=>typeof domain==="string"&&domain.length))].sort((a,b)=>a.localeCompare(b,T.LANG));
      // Re-rendering (new entities, saves, discards) keeps open what was open.
      const wasOpen=[...this.querySelectorAll("details")].map(d=>d.open);
      const details=h("details",{className:"dashboard-editor",open:!!wasOpen[0]});
      // Closing the editor without saving drops the preview, except in the
      // edit mode: there it is the draft of the mode, which has its own bar.
      details.addEventListener("toggle",()=>{if(!details.open&&!discard.disabled&&!this.closest("[data-editing]"))this.onPreview?.(null);});
      details.append(h("summary",null,icon("tune")," "+T.configure));
      const body=h("div",{className:"editor-body"});
      body.append(this.storage?h("p",{className:"editor-help"},T.editorHelp):h("div",{className:"editor-warning",role:"note"},
        h("strong",null,T.noStorage),
        h("p",null,T.noStorageHelp),
        h("a",{href:T.howToAddUrl,target:"_blank"},T.howToAdd)));
      const name=h("input",{type:"text",maxLength:"48",className:"input",value:this.config.deviceName||""});
      const subtitle=h("input",{type:"text",maxLength:"64",className:"input",value:this.config.subtitle||""});
      const show=h("input",{type:"checkbox",checked:this.config.showUnconfiguredEntities!==false});
      const sparklines=h("input",{type:"checkbox",checked:this.config.sparklines!==false});
      body.append(this.field(T.dashboardName,name),this.field(T.subtitle,subtitle),this.field(T.showNew,show),this.field(T.sparklines,sparklines));
      const groupSection=h("details",{className:"editor-subsection",open:!!wasOpen[1]});
      groupSection.append(h("summary",null,T.groups));
      const groupContent=h("div",{className:"editor-subsection-content"});
      const groupList=h("div",{className:"editor-groups"});
      const create=h("div",{className:"editor-group-create"});
      const newName=h("input",{type:"text",maxLength:"24",className:"input",placeholder:T.groupName});
      const domainChecks={};
      const domainBox=h("div",{className:"editor-domain-options"});
      domains.forEach(domain=>{const chip=domainChip(domain,["sensor","binary_sensor"].includes(domain),()=>{});domainChecks[domain]=chip.querySelector("input");domainBox.append(chip);});
      const add=h("button",{type:"button",className:"button secondary"},T.addGroup);
      create.append(newName,domainBox,add);
      groupContent.append(create,groupList);
      groupSection.append(groupContent);
      body.append(groupSection);
      const entitySection=h("details",{className:"editor-subsection",open:!!wasOpen[2]});
      entitySection.append(h("summary",null,T.entities));
      const entityContent=h("div",{className:"editor-subsection-content"});
      const list=h("div",{className:"editor-entities"}),rows=[];
      this.entities.slice().sort((a,b)=>(a.name||a.id).localeCompare(b.name||b.id,T.LANG)).forEach(entity=>{
        const custom=this.config.entities[entity.id]||{};
        // Entity card: name and visibility on top, then the fields in as many
        // columns as fit; the group chips take a whole row.
        const row=h("div",{className:"editor-entity"});
        const visible=h("input",{type:"checkbox",checked:custom.visible===undefined?show.checked:custom.visible===true});
        const copy=h("div",{className:"editor-entity-copy"});
        copy.append(h("strong",null,entity.name||entity.id),h("small",null,entity.id));
        const label=h("input",{type:"text",maxLength:"32",className:"input",placeholder:T.title,value:custom.label||""});
        const description=h("input",{type:"text",maxLength:"40",className:"input",placeholder:T.subtitle,value:custom.description||""});
        const group=chipChoice("group-"+entity.id,T.group);
        const size=h("select",{className:"input"},h("option",{value:""},T.auto),SIZES.map(value=>h("option",{value},value.replace("x","×"))));size.value=custom.size||"";
        const order=h("input",{type:"number",min:"0",max:"999",step:"1",className:"input editor-order",value:custom.order===undefined?"":String(custom.order),placeholder:T.auto});
        row.append(h("div",{className:"editor-entity-head"},copy,h("label",{className:"check"},visible," "+T.show)),this.field(T.title,label),this.field(T.subtitle,description),this.field(T.size,size),this.field(T.order,order));
        // Background chart for numeric tiles; top bar for sensors and buttons
        // (Auto follows the ESPHome entity category and device class).
        const spark=["sensor","number"].includes(entity.domain)&&h("input",{type:"checkbox",checked:custom.spark!==false});
        const top=["sensor","text_sensor","button"].includes(entity.domain)&&triSwitch(custom.top===undefined?"":custom.top?"1":"0");
        if(spark)row.append(this.field(T.spark,spark));
        if(top)row.append(this.field(T.topBar,h("span",{className:"tri"},top,TOP_TEXT.map(text=>h("small",null,text)))));
        const groupField=h("div",{className:"editor-field editor-entity-group"});groupField.append(h("span",null,T.group),group);row.append(groupField);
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
      const info=h("button",{type:"button",className:"info","aria-label":T.bytesUsed,"aria-expanded":"false","aria-describedby":"config-size-tip",
        onclick:()=>showTip(tip.hidden),onblur:()=>showTip(false),onkeydown:event=>{if(event.key==="Escape")showTip(false);}},"i");
      const size=h("span",{className:"editor-size"},usage,h("span",{className:"info-wrap"},info,tip));
      const save=h("button",{type:"button",className:"button primary"},T.save);
      const discard=h("button",{type:"button",className:"button secondary",disabled:!this.changed,onclick:()=>this.onPreview?.(null)},T.discard);
      const reset=h("button",{type:"button",className:"button danger",disabled:!this.storage},T.reset);
      const status=h("span",{className:"editor-status","aria-live":"polite"});
      footer.append(size,status,reset,discard,save);body.append(footer);details.append(body);
      // The group list offers the groups of the entity's domain and the one
      // ESPHome metadata gives it (Configuración, Diagnóstico, sorting_group); the effective group
      // is selected.
      const groupOf=entity=>defaultGroup(entity,groups,esphomeGroups).id;
      const refreshGroupOptions=()=>{
        rows.forEach(row=>{
          const previous=row.group.value||this.config.entities?.[row.entity.id]?.group;
          const titled=sgTitled(),fallback=defaultGroup(row.entity,groups,titled);
          const options=[...groups.filter(g=>g.domains.includes(row.entity.domain)),...titled,fallback].filter((g,i,list)=>list.findIndex(x=>x.id===g.id)===i);
          row.group.setOptions([...options.map(g=>[g.id,titleOf(g)]),...options.some(g=>g.id==="other")?[]:[["other",titleOf(FIXED_GROUPS[2])]]]);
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
        return serializeDashboardConfig({deviceName:name.value.trim(),subtitle:subtitle.value.trim(),showUnconfiguredEntities:show.checked,sparklines:sparklines.checked,groups:cloneGroups(groups),entities,sortingGroups:sgEdits,esphomeGroups},this.entities);
      };
      const updateSize=()=>{
        const bytes=configBytes(buildConfig());
        usage.textContent=T.spaceUsed(Math.ceil(bytes*100/CONFIG_LIMIT));tip.textContent=bytes+" / "+CONFIG_LIMIT+" bytes";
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
          const groupOrder=h("input",{type:"number",min:"0",max:"999",step:"1",className:"input editor-order",value:String(group.order??(index+1)*10),"aria-label":T.groupOrder(group.title)});
          groupOrder.addEventListener("input",()=>{group.order=Math.max(0,Math.min(999,Number(groupOrder.value)||0));changed();});
          const remove=h("button",{type:"button",className:"button danger"},T.remove);
          remove.addEventListener("click",()=>{
            const index=groups.findIndex(item=>item.id===group.id);if(index>=0)groups.splice(index,1);
            rows.forEach(row=>{if(row.group.value===group.id)row.group.value=groupOf(row.entity);});
            refreshGroups();refreshGroupOptions();changed();
          });
          const title=h("input",{type:"text",maxLength:"24",className:"input",value:group.title});
          title.addEventListener("input",()=>{group.title=title.value;refreshGroupOptions();changed();});
          heading.append(this.field(T.name,title),this.field(T.order,groupOrder),remove);
          const domainOptions=h("div",{className:"editor-domain-options"});
          domains.forEach(domain=>{
            const chip=domainChip(domain,group.domains.includes(domain),checked=>{
              group.domains=checked?[...new Set([...group.domains,domain])]:group.domains.filter(item=>item!==domain);
                            refreshGroupOptions();changed();
            });
            domainOptions.append(chip);
          });
          const domainField=h("div",{className:"editor-field"});domainField.append(h("span",null,T.domains),domainOptions);card.append(heading,domainField);groupList.append(card);
        });
        // Fixed and ESPHome groups: title and order only; their entities come
        // from the YAML, so they have no domains and cannot be removed.
        namedGroups().forEach(group=>{
          const edit=sgEdits[group.name]||={};
          const title=h("input",{type:"text",maxLength:"24",className:"input",value:edit.title||"",placeholder:group.title});
          title.addEventListener("input",()=>{edit.title=title.value.trim();refreshGroupOptions();changed();});
          const groupOrder=h("input",{type:"number",min:"0",max:"999",step:"1",className:"input editor-order",value:String(edit.order??group.weight),placeholder:String(group.weight),"aria-label":T.groupOrder(group.title)});
          // Filled with the YAML weight; only a different value is saved.
          groupOrder.addEventListener("input",()=>{const value=groupOrder.value.trim(),order=Math.max(0,Math.min(999,Number(value)||0));if(value&&order!==group.weight)edit.order=order;else delete edit.order;changed();});
          const heading=h("div",{className:"editor-group-heading"});heading.append(this.field(T.name,title),this.field(T.order,groupOrder));
          groupList.append(h("div",{className:"editor-group esphome"},heading,h("p",{className:"editor-help"},group.help)));
        });
      };
      refreshGroups();refreshGroupOptions();
      show.addEventListener("change",()=>{rows.forEach(row=>row.visible.checked=show.checked);changed();});
      [name,subtitle,show,sparklines,...rows.flatMap(row=>[row.visible,row.label,row.description,row.group,row.size,row.order,row.spark,row.top])].filter(Boolean).forEach(input=>input.addEventListener("input",changed));
      add.addEventListener("click",()=>{
        const title=newName.value.trim();if(!title){status.textContent=T.needGroupName;return;}
        const id=title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,18);
        if(!id||groups.some(group=>group.id===id)){status.textContent=T.badGroupName;return;}
        const selectedDomains=domains.filter(domain=>domainChecks[domain]?.checked);
        groups.push({id,title,domains:selectedDomains,order:(groups.length+1)*10});
        newName.value="";refreshGroups();refreshGroupOptions();changed();
      });
      save.addEventListener("click",async()=>{
        save.disabled=true;status.textContent=T.saving;
        try{await this.onSave(buildConfig());status.textContent=T.savedOk;}
        catch(error){status.textContent=error.message||T.saveFailed;}
        updateSize();
      });
      reset.addEventListener("click",async()=>{
        if(typeof globalThis.confirm==="function"&&!globalThis.confirm(T.resetConfirm))return;
        reset.disabled=true;save.disabled=true;status.textContent=T.resetting;
        try{await this.onSave({});status.textContent=T.resetDone;}
        catch(error){status.textContent=error.message||T.resetFailed;}
        reset.disabled=!this.storage;updateSize();
      });
      this.replaceChildren(details);updateSize();
    }
  }
  if(typeof customElements!=="undefined"&&!customElements.get("dashboard-editor"))customElements.define("dashboard-editor",DashboardEditor);
  export { DashboardEditor };
