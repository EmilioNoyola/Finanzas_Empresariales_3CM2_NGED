export const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

export function summarize(days) {
  const result = Object.fromEntries(['income', 'fixed', 'variable', 'expense'].map(key => [key, sum(days, key)]));
  const closingAdjustment = days.reduce((total, day) => total + (day.closingAdjustment || 0), 0);
  return {...result, closingAdjustment, balance: result.income - result.expense + closingAdjustment};
}

export function dashboardModel(ledger, month = 'all') {
  const days = ledger.days.filter(d => month === 'all' || d.month === month);
  const transactions = ledger.transactions.filter(t => month === 'all' || t.month === month);
  const categories = new Map();
  const sources = new Map();
  for (const t of transactions) {
    const collection = t.kind === 'income' ? sources : categories;
    if (!collection.has(t.category)) collection.set(t.category, {name: t.category, amount: 0, fixed: 0, variable: 0, count: 0});
    const entry = collection.get(t.category);
    entry.amount += t.amount;
    entry.count++;
    if (t.kind !== 'income') entry[t.kind] += t.amount;
  }
  const weekday = Array.from({length: 7}, (_,index) => {
    const dates = days.filter(d => (new Date(`${d.date}T12:00:00`).getDay() + 6) % 7 === index);
    const total = sum(dates, 'expense');
    return {index, name: ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'][index],
      count: dates.length, total, average: dates.length ? total / dates.length : 0, dates: dates.map(d => d.date)};
  });
  return {
    days, transactions, totals: summarize(days),
    categories: [...categories.values()].sort((a,b) => b.amount - a.amount),
    sources: [...sources.values()].sort((a,b) => b.amount - a.amount),
    months: ledger.months.map(m => ({...m, ...summarize(ledger.days.filter(d => d.month === m.id))})),
    weekday,
  };
}

export function categoryGroups(categories, expanded = false) {
  const positive = categories.filter(c => c.amount > 0).map(c => ({...c, categories: [c.name]}));
  if (expanded || positive.length <= 6) return positive;
  const others = positive.slice(6);
  return [...positive.slice(0,6), {
    name: 'Otras categorías', amount: sum(others,'amount'), fixed: sum(others,'fixed'), variable: sum(others,'variable'),
    count: sum(others,'count'), categories: others.map(c => c.name),
  }];
}

export function scopeTransactions(model, scope) {
  return model.transactions.filter(t =>
    (!scope.kind || (scope.kind === 'expense' ? t.kind !== 'income' : t.kind === scope.kind)) &&
    (!scope.categories || scope.categories.includes(t.category)) &&
    (scope.weekday === undefined || (new Date(`${t.date}T12:00:00`).getDay() + 6) % 7 === scope.weekday)
  );
}

export function waterfallSteps(totals) {
  const beforeClosing = totals.income - totals.expense;
  return [
    {name:'Ingresos', value:totals.income, from:0, to:totals.income, kind:'income'},
    {name:'Gastos fijos', value:-totals.fixed, from:totals.income, to:totals.income-totals.fixed, kind:'fixed'},
    {name:'Variables', value:-totals.variable, from:totals.income-totals.fixed, to:beforeClosing, kind:'variable'},
    ...(totals.closingAdjustment ? [{name:'Ajuste de cierre', value:totals.closingAdjustment, from:beforeClosing, to:totals.balance, kind:'closing'}] : []),
    {name:'Resultado', value:totals.balance, from:0, to:totals.balance, kind:null},
  ];
}

export function scopeClosingAdjustment(model, scope) {
  return !scope.kind && !scope.categories && scope.weekday === undefined ? model.totals.closingAdjustment : 0;
}

export function axisScale(maximum, minimum = 0) {
  const range = Math.max(100, maximum - minimum);
  const rough = range / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1,2,2.5,5,10].find(n => n * power >= rough) * power;
  return {min: Math.floor(minimum / step) * step, max: Math.ceil(maximum / step) * step, step};
}
