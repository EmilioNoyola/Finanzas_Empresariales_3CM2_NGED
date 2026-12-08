import {dashboardModel, sum} from './dashboard-data.js';

// Analytical income groups describe the observed pattern, not a contractual guarantee.
export function analysisModel(ledger, month = 'all') {
  const m = dashboardModel(ledger, month);
  const incomes = m.transactions.filter(t => t.kind === 'income');
  const salary = incomes.filter(t => t.category === 'Nómina');
  const otherIncome = incomes.filter(t => t.category !== 'Nómina');
  const monthly = m.months.map(period => {
    const rows = ledger.transactions.filter(t => t.month === period.id);
    return {...period, dayCount: ledger.days.filter(d => d.month === period.id).length,
      categories: Object.fromEntries(dashboardModel(ledger, period.id).categories.map(c => [c.name, c.amount])),
      fixedIncome: sum(rows.filter(t => t.kind === 'income' && t.category === 'Nómina'), 'amount')};
  });
  const changes = monthly.slice(1).map((period, i) => {
    const previous = monthly[i];
    const names = new Set([...Object.keys(previous.categories), ...Object.keys(period.categories)]);
    const categoryChanges = [...names].map(name => ({name, delta:(period.categories[name] || 0) - (previous.categories[name] || 0)}));
    const delta = period.expense - previous.expense;
    const driver = categoryChanges.sort((a, b) => delta >= 0 ? b.delta-a.delta : a.delta-b.delta)[0];
    return {period, previous, delta, rate:delta/previous.expense*100, driver};
  });
  const topDays = [...m.days].sort((a,b) => b.expense-a.expense).slice(0,3);
  const pending = m.transactions.filter(t => ['Sin clasificar','Compras sin detalle'].includes(t.category));
  return {...m, monthly, changes, salary, otherIncome,
    fixedIncome:sum(salary,'amount'), variableIncome:sum(otherIncome,'amount'),
    topDays, topDaysShare:sum(topDays,'expense')/m.totals.expense*100,
    pending, pendingAmount:sum(pending,'amount'),
    expenseRate:m.totals.expense/m.totals.income*100,
    margin:m.totals.balance/m.totals.income*100};
}

export function expenseTrend(model, category = 'all', daily = false) {
  return model.monthly.map(m => {
    const amount = category === 'all' ? m.expense : (m.categories[category] || 0);
    return {id:m.id, name:m.name, short:m.short, amount, value:daily ? amount/m.dayCount : amount};
  });
}
