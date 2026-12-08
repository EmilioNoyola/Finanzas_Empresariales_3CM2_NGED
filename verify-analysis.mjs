import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {analysisModel, expenseTrend} from './docs/analysis-data.js';
import {dashboardModel, scopeTransactions, sum} from './docs/dashboard-data.js';

const ledger=JSON.parse(readFileSync(new URL('./docs/data/ledger.json',import.meta.url),'utf8'));
for(const month of ['all',9,10,11]){
  const m=analysisModel(ledger,month);
  assert.equal(m.fixedIncome+m.variableIncome,m.totals.income);
  assert.equal(m.fixedIncome,month==='all'?2874600:958200);
  assert.ok(m.salary.every(t=>t.amount===479100));
  assert.equal(m.salary.length,month==='all'?6:2);
  assert.ok(Math.abs(m.margin-(100-m.expenseRate+m.totals.closingAdjustment/m.totals.income*100))<1e-10,'Margin accounts for the separate closing adjustment');
  assert.equal(m.topDaysShare,sum(m.topDays,'expense')/m.totals.expense*100);
  assert.equal(m.topDays[0].expense,Math.max(...m.days.map(d=>d.expense)));
  for(const category of ['all',...new Set(ledger.transactions.filter(t=>t.kind!=='income').map(t=>t.category))]){
    const total=expenseTrend(m,category),daily=expenseTrend(m,category,true);
    total.forEach((row,i)=>{
      assert.equal(daily[i].value,row.amount/m.monthly[i].dayCount,'Average accounts for 30/31 days');
      const detail=scopeTransactions(dashboardModel(ledger,row.id),{kind:'expense',...(category==='all'?{}:{categories:[category]})});
      assert.equal(row.amount,sum(detail,'amount'),'Cross-month drilldown reconciles independently of current filter');
    });
  }
  assert.equal(m.changes[0].delta,414307);
  assert.equal(m.changes[0].driver.name,'Compras y regalos');
  assert.equal(m.changes[0].driver.delta,235348);
  assert.equal(m.changes[1].delta,-141092);
  assert.equal(m.changes[1].driver.name,'Estudio y tecnología');
  assert.equal(m.changes[1].driver.delta,-354386);
}
const all=analysisModel(ledger);
assert.equal(all.pending.length,9);
assert.equal(all.pendingAmount,42173);
assert.equal(all.variableIncome,655489);
assert.equal(all.topDays[0].date,'2026-11-07');
assert.equal(all.topDays[0].expense,380704);
assert.ok(!existsSync(new URL('./docs/assets/sources',import.meta.url)),'No photographs deployed');
for(const name of ['index.html','app.js','dashboard.js','analysis.js']){
  const source=readFileSync(new URL('./docs/'+name,import.meta.url),'utf8');
  assert.ok(!/<img\b|assets\/sources|Tus finanzas|tus registros|fotografía/i.test(source),'No photo UI or second-person ownership: '+name);
}
console.log('PASS: income recurrence, monthly changes, category trends, 30/31-day averages, cross-month details, pending classifications and removal of photo UI.');

const app=readFileSync(new URL('./docs/app.js',import.meta.url),'utf8');
assert.ok(app.includes("const pages = {overview:'Vista general',analysis:'Análisis',transactions:'Movimientos',archive:'Mis registros'};"));
for(const file of ['app.js','dashboard.js','analysis.js','index.html'])assert.ok(!/reconciliation|conciliación/i.test(readFileSync(new URL('./docs/'+file,import.meta.url),'utf8')),'Removed section and links: '+file);
