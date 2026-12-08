import {analysisModel, expenseTrend} from './analysis-data.js';

export function createAnalysis(ctx) {
  const {state, money, percent, esc, icon, heading, dateLabel} = ctx;
  const settings = {category:'all', measure:'total'};
  const scope = value => `data-viz-scope="${esc(JSON.stringify(value))}"`;
  const pctChange = v => state.private ? '•••' : `${v>0?'+':''}${v.toFixed(1)}%`;

  function diagnosis(m) {
    const t=m.totals, positive=t.balance>=0, period=state.month==='all'?'el trimestre':'este mes';
    return `<section class="analysis-diagnosis ${positive?'':'deficit'}" aria-labelledby="diagnosis-title">
      <div class="diagnosis-copy"><span class="eyebrow">Mi diagnóstico · ${positive?'superávit':'déficit'}</span>
        <h2 id="diagnosis-title">${positive?'Cierro con un excedente.':'Mis gastos superaron mis ingresos.'}</h2>
        <p>${positive?`En ${period} registré ${money(t.income)} de ingresos y ${money(t.expense)} de gastos. El resultado de cierre fue de <strong>${money(t.balance)}</strong>.`:`En ${period} gasté ${money(-t.balance)} más de lo que recibí. El gasto representó el ${percent(m.expenseRate)} de mis ingresos.`}
        ${t.closingAdjustment?`Incluye un ajuste de cierre de ${money(t.closingAdjustment,true)} para conservar el resultado del resumen original.`:''}
        ${state.month==='all'?'El resultado positivo de septiembre y noviembre compensó el déficit de octubre.':''}</p>
        <button class="diagnosis-link" ${scope({title:'Movimientos de mi resultado'})}>Explorar los movimientos</button>
      </div>
      <div class="diagnosis-metrics"><div><span>Margen del periodo</span><strong class="num">${percent(m.margin)}</strong><small>Resultado de cierre ÷ ingresos</small></div>
        <div><span>Gasto promedio diario</span><strong class="num">${money(Math.round(t.expense/m.days.length))}</strong><small>${m.days.length} días, incluidos los días sin gasto</small></div></div>
    </section>`;
  }

  function classification(m) {
    const incomeSources=[...new Set(m.otherIncome.map(t=>t.category))];
    const cards=[
      {title:'Cómo se compone mi ingreso',total:m.totals.income,kind:'income',
        rows:[['Fijo observado',m.fixedIncome,'Nómina · '+m.salary.length+' depósitos', {title:'Mi ingreso fijo observado · Nómina',kind:'income',categories:['Nómina']}],
          ['Variable observado',m.variableIncome,'Entradas de importe no constante',{title:'Mi ingreso variable observado',kind:'income',categories:incomeSources}]],
        note:'La nómina repite $4,791.00 por depósito, dos veces al mes. Las otras entradas cambian de importe; su origen detallado sigue pendiente de confirmar.'},
      {title:'Cómo se compone mi gasto',total:m.totals.expense,kind:'expense',
        rows:[['Fijo registrado',m.totals.fixed,'Según la clasificación de mi libreta',{title:'Mis gastos fijos registrados',kind:'fixed'}],
          ['Variable registrado',m.totals.variable,'Incluye compras y consumos puntuales',{title:'Mis gastos variables registrados',kind:'variable'}]],
        note:'Un gasto fijo suele ser recurrente y previsible; uno variable cambia por consumo o decisiones. Aquí conservo la clasificación original, incluidas las suscripciones anotadas como variables.'}
    ];
    return `<div class="analysis-pair">${cards.map(c=>`<section class="panel classification-card ${c.kind}"><div class="panel-head"><div><h2>${c.title}</h2><p>${money(c.total)} en la selección</p></div>${icon(c.kind==='income'?'download':'bag',20)}</div>
      <div class="classification-content"><div class="classification-track" aria-hidden="true">${c.rows.map((r,i)=>`<i class="part-${i}" style="width:${r[1]/c.total*100}%"></i>`).join('')}</div>
      ${c.rows.map((r,i)=>`<button class="classification-row" ${scope(r[3])}><i class="part-${i}"></i><span><strong>${r[0]}</strong><small>${r[2]}</small></span><span class="classification-value num"><strong>${money(r[1])}</strong><small>${percent(r[1]/c.total*100)}</small></span></button>`).join('')}
      <p>${state.private&&c.kind==='income'?'La nómina presenta dos depósitos del mismo importe cada mes. Las otras entradas cambian de importe y su origen detallado sigue pendiente de confirmar.':c.note}</p></div></section>`).join('')}</div>`;
  }

  function monthly(m) {
    const max=Math.max(...m.monthly.flatMap(x=>[x.income,x.expense]));
    return `<section class="panel analysis-monthly"><div class="panel-head"><div><h2>Mi trimestre, mes a mes</h2><p>Los tres meses completos · ingresos, gastos y resultado en MXN</p></div><span class="analysis-context">Sep — Nov 2026</span></div>
      <div class="analysis-months">${m.monthly.map(x=>`<button class="analysis-month ${x.id===state.month?'selected':''}" ${scope({title:'Mis movimientos · '+x.name,month:x.id})} aria-label="${esc(x.name+': ingresos '+money(x.income)+', gastos '+money(x.expense)+', resultado '+money(x.balance)+'. Ver movimientos')}">
        <span class="analysis-month-title">${x.name}<small>${x.balance>=0?'Superávit':'Déficit'}</small></span>
        <strong class="analysis-month-result num ${x.balance>=0?'positive':'negative'}">${money(x.balance,true)}</strong>
        <span class="month-comparison"><span>Ingresos <b class="num">${money(x.income)}</b></span><i style="--bar:${x.income/max*100}%;--color:#5b8c71"></i>
          <span>Gastos <b class="num">${money(x.expense)}</b></span><i style="--bar:${x.expense/max*100}%;--color:#bb8966"></i></span>
        <span class="month-result-note">${percent(x.balance/x.income*100)} de margen · ver movimientos</span>
      </button>`).join('')}</div>
      <div class="analysis-changes">${m.changes.map(c=>`<div><span class="eyebrow">${c.period.short} frente a ${c.previous.short}</span><strong class="num ${c.delta>0?'negative':'positive'}">${pctChange(c.rate)} <small>en gastos</small></strong><p>El gasto ${c.delta>0?'aumentó':'disminuyó'} ${money(Math.abs(c.delta))}. El mayor cambio en esa dirección fue <b>${esc(c.driver.name)}</b>: ${money(c.driver.delta,true)}.</p></div>`).join('')}</div>
    </section>`;
  }

  function trend(m) {
    const rows=expenseTrend(m,settings.category,settings.measure==='daily'), max=Math.max(1,...rows.map(r=>Math.abs(r.value)));
    const first=rows[0].value,last=rows[2].value,delta=last-first;
    return `<div class="analysis-trend-bars">${rows.map(r=>`<button class="trend-row" ${scope({title:(settings.category==='all'?'Mis gastos':settings.category)+' · '+r.name,month:r.id,kind:'expense',...(settings.category==='all'?{}:{categories:[settings.category]})})}>
      <span>${r.name}</span><i class="trend-track"><i style="width:${Math.abs(r.value)/max*100}%;background:${r.value<0?'#6c899b':['#96b3a0','#bb8966','#4f8269'][r.id-9]}"></i></i><strong class="num">${money(Math.round(r.value))}</strong></button>`).join('')}</div>
      <div class="trend-reading" aria-live="polite">${first<0?'Los ajustes se muestran con su signo original y se comparan en pesos. No se calcula una variación porcentual sobre un importe negativo.':first===0?(last===0?'Sin gasto en septiembre ni noviembre para esta categoría.':`En septiembre no hubo gasto en esta categoría; noviembre registra ${money(Math.round(last))}${settings.measure==='daily'?' diarios en promedio':''}.`):`De septiembre a noviembre, ${settings.measure==='daily'?'el promedio diario':'el gasto'} ${delta===0?'se mantuvo':delta>0?'subió':'bajó'}${delta===0?'':` ${percent(Math.abs(delta/first*100))}`}${settings.category==='all'?'':` en ${esc(settings.category)}`}.`} <span>Selecciono una barra para ver sus movimientos.</span></div>`;
  }

  function categoryTrend(m) {
    const names=[...new Set(ctx.getLedger().transactions.filter(t=>t.kind!=='income').map(t=>t.category))].sort();
    return `<section class="panel analysis-trend"><div class="panel-head"><div><h2>Cómo cambió mi gasto</h2><p>Comparación por categoría · total mensual o promedio por día</p></div></div><div class="analysis-trend-controls"><label for="analysis-category">Categoría<select id="analysis-category"><option value="all">Todos mis gastos</option>${names.map(n=>`<option ${n===settings.category?'selected':''}>${esc(n)}</option>`).join('')}</select></label>
      <div class="switch" role="group" aria-label="Medida de comparación"><button data-analysis-measure="total" class="${settings.measure==='total'?'active':''}" aria-pressed="${settings.measure==='total'}">Total mensual</button><button data-analysis-measure="daily" class="${settings.measure==='daily'?'active':''}" aria-pressed="${settings.measure==='daily'}">Promedio diario</button></div></div><div id="analysis-trend-content">${trend(m)}</div></section>`;
  }

  function patterns(m) {
    const top=m.categories.find(c=>c.amount>0), weekday=m.weekday.reduce((a,b)=>a.average>b.average?a:b);
    return `<section class="panel analysis-patterns"><div class="panel-head"><div><h2>Lo que explican mis hábitos</h2><p>Concentración del gasto en el periodo seleccionado</p></div></div>
      <div class="pattern-grid"><div><span class="eyebrow">La categoría principal</span><h3>${esc(top.name)}</h3><strong class="pattern-value num">${percent(top.amount/m.totals.expense*100)}</strong><p>${money(top.amount)} de mi gasto se concentra en esta categoría.</p><button class="text-button" ${scope({title:'Mis gastos · '+top.name,kind:'expense',categories:[top.name]})}>Consultar conceptos</button></div>
      <div><span class="eyebrow">Concentración en tres días</span><strong class="pattern-value num">${percent(m.topDaysShare)}</strong><p>Estos tres días reúnen esa proporción del gasto de la selección.</p><div class="peak-days">${m.topDays.map(d=>`<button data-day="${d.date}"><span>${dateLabel(d.date)}</span><strong class="num">${money(d.expense)}</strong></button>`).join('')}</div></div>
      <div><span class="eyebrow">El ritmo semanal</span><h3>${weekday.name}</h3><strong class="pattern-value num">${money(Math.round(weekday.average))}</strong><p>Es el día con mayor gasto promedio. Se divide entre sus ${weekday.count} apariciones, incluidos los días sin gasto.</p><button class="text-button" ${scope({title:'Mis gastos · '+weekday.name,kind:'expense',weekday:weekday.index})}>Consultar movimientos</button></div></div></section>`;
  }

  function methodology(m) {
    return `<section class="analysis-method"><div><span class="eyebrow">Lectura final</span><h2>${state.month==='all'?'Mi resultado es positivo, con un octubre deficitario.':m.totals.balance>=0?'Mis ingresos cubrieron el gasto del mes.':'El gasto del mes excedió mis ingresos.'}</h2>
      <p>Los gastos variables registrados representan el ${percent(m.totals.variable/m.totals.expense*100)} del gasto de la selección. La concentración en categorías y fechas permite identificar qué compras explican los picos; el resultado del periodo no prueba que ese importe se haya ahorrado ni indica el saldo de una cuenta.</p></div>
      <details><summary>Criterios y datos pendientes</summary><p>Ingreso fijo observado: nómina con monto y frecuencia constantes en los tres meses. Ingreso variable observado: las demás entradas, cuyos importes cambian. Esta distinción describe los registros; no supone que los ingresos futuros estén garantizados.</p>
      <p>La clasificación de gastos fijos y variables conserva lo escrito en mi libreta. Las categorías temáticas son agrupaciones provisionales a partir de los conceptos. Hay ${m.pending.length} movimientos en «Sin clasificar» o «Compras sin detalle», por ${money(m.pendingAmount)}, además de descripciones por precisar.</p>
      <p>Los cálculos incluyen los cambios solicitados para utilizar los resúmenes originales. El resultado incorpora el ajuste de cierre de septiembre, separado de los gastos. El ajuste de gasto de ${money(-567)} del 29 de septiembre se conserva en su categoría. Los promedios usan todos los días naturales; no se infieren deudas, patrimonio ni un saldo inicial.</p><button class="text-button" data-go="archive">Ver mis registros</button></details>
    </section>`;
  }

  function render() {
    const m=analysisModel(ctx.getLedger(),state.month), charts=ctx.charts(m);
    return `<div class="analysis-page visual-dashboard">${heading('Mis finanzas, bajo la lupa.','Patrones, categorías y tendencias de mi registro personal.')}<div class="analysis-actions"><span>Mi análisis trimestral · 2026</span><button class="button" data-print>${icon('print',16)} Imprimir análisis</button></div>
      ${diagnosis(m)}${classification(m)}${monthly(m)}${categoryTrend(m)}
      <div class="viz-grid analysis-distribution">${charts.categories}${charts.income}</div>
      ${patterns(m)}${charts.weekly}${charts.calendar}${methodology(m)}</div>`;
  }
  document.addEventListener('change',event=>{
    if(event.target.id!=='analysis-category')return;
    settings.category=event.target.value;
    document.querySelector('#analysis-trend-content').innerHTML=trend(analysisModel(ctx.getLedger(),state.month));
  });
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-analysis-measure]');
    if(!button)return;
    settings.measure=button.dataset.analysisMeasure;
    document.querySelectorAll('[data-analysis-measure]').forEach(b=>{const active=b===button;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    document.querySelector('#analysis-trend-content').innerHTML=trend(analysisModel(ctx.getLedger(),state.month));
  });
  return {render};
}
