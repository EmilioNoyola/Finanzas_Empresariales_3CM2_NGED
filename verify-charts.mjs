import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dashboardModel, categoryGroups, scopeTransactions, waterfallSteps, axisScale, scopeClosingAdjustment, sum} from './docs/dashboard-data.js';

const ledger=JSON.parse(readFileSync(new URL('./docs/data/ledger.json',import.meta.url),'utf8'));
for(const month of ['all',9,10,11]){
  const m=dashboardModel(ledger,month);
  assert.equal(sum(m.sources,'amount'),m.totals.income,'Income donut reconciles to total');
  assert.equal(sum(m.categories,'amount'),m.totals.expense,'Category chart preserves negative adjustments');
  assert.equal(sum(m.weekday,'total'),m.totals.expense,'Weekday amounts cover all spending');
  assert.equal(sum(m.weekday,'count'),m.days.length,'Weekday averages include zero-spending dates');
  for(const expanded of [false,true]){
    const groups=categoryGroups(m.categories,expanded);
    assert.equal(sum(groups,'amount')+sum(m.categories.filter(c=>c.amount<0),'amount'),m.totals.expense);
    for(const group of groups){
      assert.equal(sum(scopeTransactions(m,{kind:'expense',categories:group.categories}),'amount'),group.amount,'Category drill-down matches chart');
      assert.equal(group.fixed+group.variable,group.amount);
    }
  }
  for(const source of m.sources)assert.equal(sum(scopeTransactions(m,{kind:'income',categories:[source.name]}),'amount'),source.amount);
  for(const day of m.weekday){
    assert.equal(sum(scopeTransactions(m,{kind:'expense',weekday:day.index}),'amount'),day.total);
    assert.equal(day.average,day.total/day.count);
  }
  const steps=waterfallSteps(m.totals);
  assert.equal(steps[0].to+sum(steps.slice(1,-1),'value'),steps.at(-1).to);
  for(let i=1;i<steps.length-1;i++){
    assert.equal(steps[i].from,steps[i-1].to,'Waterfall connects each deduction and closing adjustment');
    assert.equal(steps[i].to,steps[i].from+steps[i].value);
  }
  assert.equal(steps.at(-2).to,steps.at(-1).to);
  assert.equal(scopeClosingAdjustment(m,{}),m.totals.closingAdjustment);
  for(const scope of [{kind:'income'},{kind:'expense'},{categories:['Transporte']},{weekday:2}])assert.equal(scopeClosingAdjustment(m,scope),0,'Closing adjustment never leaks into filtered spending');
  const scale=axisScale(m.totals.income,Math.min(0,m.totals.balance));
  assert.ok(scale.min<=m.totals.balance&&scale.max>=m.totals.income);
}
assert.equal(dashboardModel(ledger,10).totals.balance,-102341,'October waterfall must show deficit below zero');
assert.equal(dashboardModel(ledger,11).totals.balance,82363,'Confirmed November correction is preserved');
assert.equal(dashboardModel(ledger).totals.balance,245052);
assert.ok(dashboardModel(ledger).weekday.every(day=>day.count===13));
assert.equal(dashboardModel(ledger,11).weekday.find(day=>day.index===6).count,5);
console.log('PASS: chart aggregates, negative adjustments, source/category/weekday drill-downs, averages and waterfall for all periods.');
