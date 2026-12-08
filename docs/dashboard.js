import {dashboardModel, categoryGroups, scopeTransactions, waterfallSteps, axisScale, scopeClosingAdjustment, sum} from './dashboard-data.js';

const colors = {income:'#37785e', fixed:'#6c899b', variable:'#bb8966', expense:'#b87658', ink:'#192e35'};
const incomeColors = ['#37785e','#a1c4ac','#c5aa7f'];
const weekdayNames = ['L','M','X','J','V','S','D'];

export function createDashboard(ctx) {
  const {state, money, percent, esc, icon, heading, dateLabel} = ctx;
  const settings = {categories:false, monthly:'composition', weekday:'average', calendar:'expense'};
  let detailScope = null, detailPage = 0;
  let tip;
  const model = () => dashboardModel(ctx.getLedger(), state.month);
  const short = cents => state.private ? '•••' : `${cents<0?'−':''}${Math.abs(cents)>=100000?(Math.abs(cents)/100000).toFixed(1).replace(/\.0$/,'')+' mil':Math.round(Math.abs(cents)/100)}`;
  const scopeAttrs = scope => `data-viz-scope="${esc(JSON.stringify(scope))}"`;
  const tooltipAttrs = (title,value,note='') => `data-viz-tip="${esc(title)}" data-viz-value="${esc(value)}" data-viz-note="${esc(note)}"`;
  const accessible = label => `tabindex="0" role="button" aria-label="${esc(label)}"`;
  const legend = (name,color) => `<span class="viz-legend-item"><i style="background:${color}"></i>${name}</span>`;
  const svg = (name,body,w=520,h=300) => `<svg class="viz-svg" viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(name)}">${body}</svg>`;
  const panel = (title,subtitle,body,controls='',foot='',className='') => `<section class="panel viz-panel ${className}"><div class="panel-head"><div><h2>${title}</h2><p>${subtitle}</p></div>${controls}</div>${body}${foot?`<div class="viz-foot">${foot}</div>`:''}</section>`;
  const toggle = (name,options,value) => `<div class="switch" role="group" aria-label="${{monthly:'Comparación mensual',categories:'Categorías visibles',weekday:'Medida del gasto semanal',calendar:'Actividad del calendario'}[name]}">${options.map(([key,label])=>`<button data-viz-setting="${name}" data-viz-option="${key}" class="${String(value)===key?'active':''}" aria-pressed="${String(value)===key}">${label}</button>`).join('')}</div>`;

  function kpis(m) {
    const t=m.totals,rate=t.expense/t.income*100;
    const items=[
      ['Ingresos',money(t.income),'De '+m.transactions.filter(t=>t.kind==='income').length+' movimientos',{title:'Ingresos del periodo',kind:'income'},'income'],
      ['Gasto total',money(t.expense),'Fijos + variables',{title:'Gastos del periodo',kind:'expense'},'expense'],
      ['Resultado de cierre',money(t.balance),t.balance>=0?'Superávit del periodo':'Déficit del periodo',{title:'Movimientos del resultado'},'result'],
      ['Ingreso utilizado',percent(rate),rate<=100?percent(100-rate)+(t.closingAdjustment?' antes del ajuste de cierre':' queda como excedente'):percent(rate-100)+' por encima del ingreso',{title:'Gastos del periodo',kind:'expense'},'ratio'],
    ];
    return `<div class="viz-kpis">${items.map(([title,value,note,scope,kind])=>`<button class="viz-kpi ${kind}" ${scopeAttrs(scope)} aria-label="${esc(title+': '+value+'. Ver movimientos')}"><span class="viz-kpi-label">${title}${icon(kind==='result'?'analysis':kind==='income'?'download':kind==='expense'?'bag':'overview',17)}</span><strong class="num ${kind==='result'&&t.balance<0?'negative':''}">${value}</strong><small>${note}</small></button>`).join('')}</div>`;
  }

  function timeline(m) {
    return panel('El recorrido del dinero',state.chart==='cumulative'?'Resultado acumulado desde el inicio del periodo':'Entradas y salidas de cada día',
      ctx.timeline(m.days),
      `<div class="switch" role="group" aria-label="Tipo de gráfica"><button data-chart="cumulative" class="${state.chart==='cumulative'?'active':''}" aria-pressed="${state.chart==='cumulative'}">Acumulado</button><button data-chart="daily" class="${state.chart==='daily'?'active':''}" aria-pressed="${state.chart==='daily'}">Diario</button></div>`,
      `<div class="viz-legend">${legend(state.chart==='cumulative'?'Resultado':'Ingresos',colors.income)}${state.chart==='daily'?legend('Gastos',colors.expense):''}</div><span>Abre un día para ver su registro</span>`, 'viz-timeline');
  }

  function income(m) {
    const total=m.totals.income,circ=2*Math.PI*76;
    let offset=0;
    const arcs=m.sources.map((source,i)=>{
      const length=source.amount/total*circ;
      const scope={title:'Ingresos · '+source.name,kind:'income',categories:[source.name]};
      const attrs=`${scopeAttrs(scope)} ${tooltipAttrs(source.name,money(source.amount),percent(source.amount/total*100)+' del ingreso · Ver movimientos')}`;
      const result=`<circle class="viz-donut-segment" cx="105" cy="105" r="76" fill="none" stroke="${incomeColors[i]}" stroke-width="22" stroke-dasharray="${length} ${circ-length}" stroke-dashoffset="${-offset}" transform="rotate(-90 105 105)" ${accessible(source.name+', '+money(source.amount)+', '+percent(source.amount/total*100))} ${attrs}/>`;
      offset+=length;
      return result;
    }).join('');
    return panel('De dónde viene el ingreso','Participación de cada fuente',`<div class="viz-income"><div class="viz-donut"><svg viewBox="0 0 210 210" role="group" aria-label="Distribución de ingresos por fuente">${arcs}</svg><div class="viz-donut-center"><strong class="num">${percent(m.sources[0].amount/total*100)}</strong><span>${esc(m.sources[0].name)}</span></div></div><div class="viz-source-list">${m.sources.map((s,i)=>`<button class="viz-source" ${scopeAttrs({title:'Ingresos · '+s.name,kind:'income',categories:[s.name]})}><i style="background:${incomeColors[i]}"></i><span><strong>${esc(s.name)}</strong><small>${percent(s.amount/total*100)} · ${s.count} movimientos</small></span><b class="num">${money(s.amount)}</b></button>`).join('')}</div></div>`,'','Selecciona una fuente para explorar sus ingresos.','viz-income-panel');
  }

  function monthly(m) {
    const scale=axisScale(Math.max(...m.months.flatMap(d=>[d.income,d.expense])));
    const mobile=innerWidth<580,w=mobile?360:520,h=mobile?310:370,left=mobile?45:54,top=23,bottom=62,ph=h-top-bottom;
    const y=value=>top+(scale.max-value)/scale.max*ph;
    const baseline=y(0);
    let drawing='';
    for(let value=0;value<=scale.max;value+=scale.step) drawing+=`<line x1="${left}" y1="${y(value)}" x2="${w-12}" y2="${y(value)}" class="viz-guide"/><text x="${left-10}" y="${y(value)+4}" text-anchor="end" class="viz-axis">${short(value)}</text>`;
    drawing+=m.months.map((d,i)=>{
      const center=left+(i+.5)*(w-left-12)/3,bw=mobile?25:35,active=state.month==='all'||state.month===d.id;
      const attrs=`data-viz-month="${d.id}" ${accessible('Consultar '+d.name+'. Ingresos '+money(d.income)+', gastos '+money(d.expense))} ${tooltipAttrs(d.name,money(d.balance,true),'Ingresos '+money(d.income)+' · Gastos '+money(d.expense)+' · Seleccionar mes')}`;
      return `<g class="viz-month-group ${active?'':'dimmed'}" ${attrs}><rect x="${center-(mobile?45:59)}" y="12" width="${mobile?90:120}" height="${h-20}" rx="8" fill="${state.month===d.id?'#f0f5f1':'transparent'}"/><rect x="${center-bw-7}" y="${y(d.income)}" width="${bw}" height="${baseline-y(d.income)}" rx="3" fill="${colors.income}"/>${settings.monthly==='composition'?`<rect x="${center+5}" y="${y(d.expense)}" width="${bw}" height="${d.variable/scale.max*ph}" rx="3" fill="${colors.variable}"/><rect x="${center+5}" y="${y(d.fixed)}" width="${bw}" height="${d.fixed/scale.max*ph}" fill="${colors.fixed}"/>`:`<rect x="${center+5}" y="${y(d.expense)}" width="${bw}" height="${baseline-y(d.expense)}" rx="3" fill="${colors.expense}"/>`}${mobile?'':`<text x="${center-24}" y="${y(d.income)-9}" text-anchor="middle" class="viz-bar-value">${short(d.income)}</text><text x="${center+23}" y="${y(d.expense)-9}" text-anchor="middle" class="viz-bar-value">${short(d.expense)}</text>`}<text x="${center}" y="${baseline+26}" text-anchor="middle" class="viz-month-label">${d.short}</text><text x="${center}" y="${baseline+48}" text-anchor="middle" class="viz-net-label" fill="${d.balance<0?colors.expense:colors.income}">${money(d.balance,true)}</text></g>`;
    }).join('');
    return panel('Ingresos frente a gastos','Los tres meses, en una misma escala · MXN',`<div class="viz-plot">${svg('Comparación mensual de ingresos, gastos y resultado',drawing,w,h)}</div>`,toggle('monthly',[['composition','Fijos / variables'],['total','Total']],settings.monthly),`<div class="viz-legend">${legend('Ingresos',colors.income)}${settings.monthly==='composition'?legend('Fijos',colors.fixed)+legend('Variables',colors.variable):legend('Gastos',colors.expense)}</div><span>Selecciona un mes para filtrar el dashboard</span>`,'viz-monthly');
  }

  function categories(m) {
    const rows=categoryGroups(m.categories,settings.categories),max=Math.max(...rows.map(r=>r.amount));
    const negative=m.categories.filter(c=>c.amount<0);
    return panel('En qué se va el dinero','Categorías de gasto y su composición',`<div class="viz-category-list">${rows.map(c=>`<button class="viz-category" ${scopeAttrs({title:c.name,kind:'expense',categories:c.categories})} ${tooltipAttrs(c.name,money(c.amount),percent(c.amount/m.totals.expense*100)+' del gasto · '+c.count+' movimientos')}><span class="viz-category-top"><strong>${esc(c.name)}</strong><span class="num">${money(c.amount)}<small>${percent(c.amount/m.totals.expense*100)}</small></span></span><span class="viz-category-track"><span style="width:${c.amount/max*100}%"><i style="width:${Math.max(0,c.fixed/c.amount*100)}%;background:${colors.fixed}"></i><i style="width:${Math.max(0,c.variable/c.amount*100)}%;background:${colors.variable}"></i></span></span></button>`).join('')}${negative.map(c=>`<button class="viz-adjustment" ${scopeAttrs({title:c.name,kind:'expense',categories:[c.name]})}>${esc(c.name)} registrados <strong>${money(c.amount)}</strong></button>`).join('')}</div>`,toggle('categories',[['false','Principales'],['true','Todas']],settings.categories),`<div class="viz-legend">${legend('Fijos',colors.fixed)}${legend('Variables',colors.variable)}</div><span>Cada barra abre sus movimientos</span>`);
  }

  function waterfall(m) {
    const steps=waterfallSteps(m.totals),scale=axisScale(m.totals.income,Math.min(0,m.totals.balance));
    const mobile=innerWidth<580,w=mobile?360:520,h=300,left=mobile?45:53,top=30,ph=208,y=v=>top+(scale.max-v)/(scale.max-scale.min)*ph,gap=(w-left-12)/steps.length,bw=Math.min(mobile?44:64,gap*.65),last=steps.length-1;
    let drawing='';
    for(let v=scale.min;v<=scale.max;v+=scale.step) drawing+=`<line x1="${left}" x2="${w-12}" y1="${y(v)}" y2="${y(v)}" class="${v===0?'viz-zero':'viz-guide'}"/><text x="${left-10}" y="${y(v)+4}" text-anchor="end" class="viz-axis">${short(v)}</text>`;
    drawing+=steps.map((s,i)=>{
      const x=left+i*gap+(gap-bw)/2,upper=Math.max(s.from,s.to),lower=Math.min(s.from,s.to),closing=s.kind==='closing',color=i===last?(s.value>=0?colors.ink:colors.expense):closing?'#9b8c75':colors[s.kind];
      const scope={title:i===last?'Movimientos del resultado de cierre':closing?'Ajuste de cierre y movimientos del periodo':({income:'Ingresos',fixed:'Gastos fijos',variable:'Gastos variables'}[s.kind]),...(s.kind&&!closing?{kind:s.kind}:{})};
      const labelY=s.value<0&&i===last?y(s.to)+18:y(upper)-12;
      const label=steps.length===5?['Ingresos','Fijos','Variables','Ajuste','Cierre'][i]:s.name;
      const note=closing?'Ajuste para conservar el resultado del resumen original':i===last?'Ingresos menos gastos más el ajuste de cierre':'Ver movimientos';
      return `${i>0?`<line x1="${x-gap+bw}" x2="${x}" y1="${y(steps[i-1].to)}" y2="${y(steps[i-1].to)}" class="viz-connector"/>`:''}<g class="viz-waterfall-bar" ${accessible(s.name+', '+money(s.value,true)+'. Ver movimientos')} ${scopeAttrs(scope)} ${tooltipAttrs(s.name,money(s.value,true),note)}><rect x="${x}" y="${y(upper)}" width="${bw}" height="${Math.max(2,y(lower)-y(upper))}" rx="3" fill="${color}"/><rect x="${x-6}" y="${top-12}" width="${bw+12}" height="${h-top+12}" fill="transparent"/><text x="${x+bw/2}" y="${labelY}" text-anchor="middle" class="viz-bar-value">${state.private?'•••':(s.value<0?'−':'')+short(Math.abs(s.value))}</text><text x="${x+bw/2}" y="282" text-anchor="middle" class="viz-axis-label">${label}</text></g>`;
    }).join('');
    return panel('Del ingreso al resultado',m.totals.closingAdjustment?'Ingresos, gastos y ajuste para conservar el cierre original':'Lo que queda después de cada tipo de gasto',`<div class="viz-plot">${svg('Cascada de ingresos, gastos y ajuste de cierre hasta el resultado',drawing,w,h)}</div>`,'',`<span>Resultado de cierre</span><strong class="num ${m.totals.balance<0?'negative':'positive'}">${money(m.totals.balance,true)}</strong>`,'viz-waterfall');
  }

  function weekly(m) {
    const key=settings.weekday,max=Math.max(...m.weekday.map(d=>d[key]));
    return panel('Mi ritmo de la semana',key==='average'?'Gasto promedio por día de la semana':'Gasto total por día de la semana',`<div class="viz-weekdays">${m.weekday.map(d=>`<button class="viz-weekday" ${scopeAttrs({title:'Gastos de los '+d.name.toLowerCase(),kind:'expense',weekday:d.index})} ${tooltipAttrs(d.name,money(Math.round(d[key])),d.count+' días · Total '+money(d.total))}><span class="viz-weekday-name">${d.name.slice(0,3)}</span><span class="viz-lollipop"><i style="width:${d[key]/max*100}%"><b></b></i></span><strong class="num">${money(Math.round(d[key]))}</strong></button>`).join('')}</div>`,toggle('weekday',[['average','Promedio'],['total','Total']],key),`<span>${key==='average'?'El promedio incluye los días sin gasto.':'Selecciona un día de la semana para ver sus gastos.'}</span>`);
  }

  function calendar(m) {
    const metric=settings.calendar,income=metric==='income',thresholds=income?[0,2000,30000,100000]:[0,10000,30000,75000];
    const palette=income?['#f0f4f0','#dbe9dc','#afcbb7','#699a7a','#2f694c']:['#f4f3f0','#f1e4d8','#ddb99a','#bc8864','#86563b'];
    const level=v=>v===0?0:v<=thresholds[1]?1:v<=thresholds[2]?2:v<=thresholds[3]?3:4;
    const months=m.months.filter(month=>state.month==='all'||month.id===state.month);
    return panel('El calendario del dinero','La intensidad muestra cuándo se concentra cada movimiento',`<div class="viz-calendars ${months.length===1?'single':''}">${months.map(month=>{
      const days=m.days.filter(d=>d.month===month.id),first=(new Date(`${days[0].date}T12:00:00`).getDay()+6)%7;
      return `<section class="viz-calendar-month" aria-label="Calendario de ${month.name}"><div class="viz-calendar-title"><h3>${month.name}</h3><span class="num">${money(sum(days,metric))}</span></div><div class="viz-calendar-grid">${weekdayNames.map((n,i)=>`<span class="viz-calendar-weekday" aria-label="${m.weekday[i].name}">${n}</span>`).join('')}${Array.from({length:first},()=>'<span></span>').join('')}${days.map(d=>`<button class="viz-calendar-day level-${level(d[metric])}" style="--day-color:${palette[level(d[metric])]}" data-day="${d.date}" ${tooltipAttrs(dateLabel(d.date,true),money(d[metric]),(income?'Ingresos':'Gastos')+' · Abrir registro')} aria-label="${esc(dateLabel(d.date,true)+', '+(income?'ingresos ':'gastos ')+money(d[metric]))}">${Number(d.date.slice(-2))}</button>`).join('')}</div></section>`;
    }).join('')}${months.length===1?`<div class="viz-calendar-insight"><span class="eyebrow">El día de mayor ${income?'ingreso':'gasto'}</span>${(()=>{const peak=m.days.reduce((a,b)=>a[metric]>b[metric]?a:b);return `<button data-day="${peak.date}" class="viz-peak"><strong class="num">${money(peak[metric])}</strong><span>${dateLabel(peak.date,true)}</span></button><p>${percent(peak[metric]/m.totals[metric]*100)} del ${income?'ingreso':'gasto'} mensual se concentra en este día.</p><button class="text-button" data-month="all">Comparar los tres meses</button>`;})()}</div>`:''}</div><div class="viz-calendar-legend" aria-label="Escala de colores">${palette.map((color,i)=>`<span><i style="background:${color}"></i>${i===0?'Sin movimientos':i===4?'Más de '+money(thresholds[3]):(i===1?'Hasta ':money(thresholds[i-1]+1)+' – ')+money(thresholds[i])}</span>`).join('')}</div>`,toggle('calendar',[['expense','Gastos'],['income','Ingresos']],metric),'<span>Selecciona cualquier fecha para abrir el detalle de sus movimientos.</span>','viz-calendar-panel');
  }

  function render() {
    const m=model();
    hideTip();
    requestAnimationFrame(()=>{if(state.page==='overview')ctx.refreshTimeline();});
    return `<div class="visual-dashboard">${heading('Mis finanzas, en perspectiva.','Compara, descubre patrones y explora los movimientos detrás de cada cifra.')}${kpis(m)}<div class="viz-context"><span>${m.days.length} días <i>·</i> ${m.transactions.length} movimientos <i>·</i> MXN</span><span>${icon('search',14)} Pasa el cursor o selecciona una gráfica para explorar</span></div><div class="viz-grid viz-grid-lead">${timeline(m)}${income(m)}</div><div class="viz-grid">${monthly(m)}${categories(m)}</div><div class="viz-grid">${waterfall(m)}${weekly(m)}</div>${calendar(m)}<div class="audit-banner">${icon('file',22)}<p><strong>Cada gráfica parte de mis registros.</strong> <span>Incluye los ajustes solicitados y permite consultar el detalle de cada día.</span></p><button class="text-button" data-go="archive">Consultar mis registros</button></div><p class="method-note">El resultado de cierre es ingresos menos gastos, más el ajuste de cierre cuando corresponde; no representa un saldo bancario. Las categorías mantienen los ajustes registrados y la clasificación original entre fijo y variable.</p></div>`;
  }

  function showDetails(scope, page=0) {
    hideTip();
    detailScope=scope;detailPage=page;
    const scopedModel=dashboardModel(ctx.getLedger(),scope.month??state.month),closing=scopeClosingAdjustment(scopedModel,scope);
    const rows=scopeTransactions(scopedModel,scope).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
    const inc=sum(rows.filter(t=>t.kind==='income'),'amount'),exp=sum(rows.filter(t=>t.kind!=='income'),'amount'),pageCount=Math.max(1,Math.ceil(rows.length/30));
    const current=Math.min(page,pageCount-1);detailPage=current;
    document.querySelector('#dialog-content').innerHTML=`<div class="dialog-head"><div><h2 id="dialog-title">${esc(scope.title)}</h2><p>${scope.month?ctx.getLedger().months.find(m=>m.id===scope.month).name+' de 2026':ctx.periodName()} · ${rows.length} ${rows.length===1?'movimiento':'movimientos'}</p></div><button class="icon-button" data-close aria-label="Cerrar detalle de gráfica">${icon('close')}</button></div><div class="viz-detail-body"><div class="viz-detail-totals"><span>Ingresos <strong class="positive num">${money(inc)}</strong></span><span>Gastos <strong class="num">${money(exp)}</strong></span><span>Resultado de cierre <strong class="num ${inc-exp+closing<0?'negative':'positive'}">${money(inc-exp+closing)}</strong></span></div>${closing?`<p class="scope-closing">Incluye un ajuste de cierre de <strong>${money(closing,true)}</strong>, separado de los gastos.</p>`:''}<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Concepto</th><th>Tipo</th><th class="amount-cell">MXN</th><th><span class="sr-only">Ver detalle</span></th></tr></thead><tbody>${rows.slice(current*30,(current+1)*30).map(t=>`<tr><td>${dateLabel(t.date)}</td><td class="description">${esc(t.description)}<small>${esc(t.category)}</small></td><td><span class="kind ${t.kind}">${ctx.kindLabel(t.kind)}</span></td><td class="amount-cell ${t.kind==='income'?'positive':''}">${money(t.amount)}</td><td><button class="source-btn" data-viz-day="${t.date}" aria-label="Ver registro de ${esc(t.description)} del ${esc(dateLabel(t.date))}">${icon('file',16)}</button></td></tr>`).join('')}</tbody></table></div>${rows.length===0?'<div class="empty">Sin movimientos en esta selección.</div>':''}<div class="pagination"><span>${rows.length?current*30+1:0}–${Math.min((current+1)*30,rows.length)} de ${rows.length}</span><div class="page-buttons"><button class="button" data-viz-page="-1" ${current===0?'disabled':''}>Anterior</button><span>${current+1} / ${pageCount}</span><button class="button" data-viz-page="1" ${current===pageCount-1?'disabled':''}>Siguiente</button></div></div></div>`;
    ctx.openDialog();
  }

  function hideTip() { if(tip)tip.hidden=true; }
  function showTip(target,event) {
    if(document.querySelector('#detail-dialog').open)return;
    if(!tip){tip=document.createElement('div');tip.className='viz-tooltip';tip.id='viz-tooltip';tip.setAttribute('role','tooltip');document.body.append(tip);}
    tip.innerHTML=`<span>${esc(target.dataset.vizTip)}</span><strong class="num">${esc(target.dataset.vizValue)}</strong><small>${esc(target.dataset.vizNote)}</small>`;
    tip.hidden=false;
    const box=target.getBoundingClientRect(),x=event?.clientX??box.left+box.width/2,y=event?.clientY??box.top;
    tip.style.left=`${Math.max(10,Math.min(x-40,innerWidth-tip.offsetWidth-12))}px`;
    tip.style.top=`${Math.max(10,y+18+tip.offsetHeight<innerHeight?y+18:y-tip.offsetHeight-12)}px`;
  }
  function activate(target) {
    if(target.dataset.vizScope)showDetails(JSON.parse(target.dataset.vizScope));
    if(target.dataset.vizMonth){
      ctx.setMonth(Number(target.dataset.vizMonth));
      document.querySelector(`[data-viz-month="${target.dataset.vizMonth}"]`)?.focus({preventScroll:true});
    }
  }
  document.addEventListener('click',event=>{
    const target=event.target.closest('[data-viz-scope],[data-viz-month],[data-viz-setting],[data-viz-page],[data-viz-day],[data-viz-back]');
    if(!target)return;
    activate(target);
    if(target.dataset.vizSetting){
      const key=target.dataset.vizSetting;
      settings[key]=key==='categories'?target.dataset.vizOption==='true':target.dataset.vizOption;
      hideTip();ctx.render();
      document.querySelector(`[data-viz-setting="${key}"][data-viz-option="${target.dataset.vizOption}"]`)?.focus({preventScroll:true});
    }
    if(target.dataset.vizPage)showDetails(detailScope,detailPage+Number(target.dataset.vizPage));
    if(target.dataset.vizDay){
      ctx.showDay(target.dataset.vizDay);
      document.querySelector('.dialog-info').insertAdjacentHTML('afterbegin',`<button class="text-button viz-back" data-viz-back>Volver a ${esc(detailScope.title.toLowerCase())}</button>`);
    }
    if(target.hasAttribute('data-viz-back'))showDetails(detailScope,detailPage);
  });
  document.addEventListener('keydown',event=>{
    const target=event.target.closest('svg [data-viz-scope],svg [data-viz-month]');
    if(target&&(event.key==='Enter'||event.key===' ')){event.preventDefault();activate(target);}
    if(event.key==='Escape')hideTip();
  });
  document.addEventListener('pointerover',event=>{const target=event.target.closest('[data-viz-tip]');if(target)showTip(target,event);});
  document.addEventListener('pointermove',event=>{const target=event.target.closest('[data-viz-tip]');if(target)showTip(target,event);});
  document.addEventListener('pointerout',event=>{const target=event.target.closest('[data-viz-tip]');if(target&&!target.contains(event.relatedTarget))hideTip();});
  document.addEventListener('focusin',event=>{const target=event.target.closest('[data-viz-tip]');if(target)showTip(target);});
  document.addEventListener('focusout',hideTip);
  window.addEventListener('scroll',hideTip,{passive:true});
  function resize() {
    const m=model();
    const monthPanel=document.querySelector('.viz-monthly'),waterfallPanel=document.querySelector('.viz-waterfall');
    if(monthPanel)monthPanel.outerHTML=monthly(m);
    if(waterfallPanel)waterfallPanel.outerHTML=waterfall(m);
  }
  return {render,resize,analysisCharts:m=>({categories:categories(m),income:income(m),weekly:weekly(m),calendar:calendar(m)})};
}
