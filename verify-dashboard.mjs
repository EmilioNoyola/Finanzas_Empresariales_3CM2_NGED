import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {summarize} from './docs/dashboard-data.js';
const base = new URL('./docs/', import.meta.url);
const data = JSON.parse(readFileSync(new URL('data/ledger.json',base),'utf8'));
const sum = (rows,key) => rows.reduce((a,b)=>a+b[key],0);
assert.equal(data.days.length,91);
assert.equal(data.transactions.length,431);
assert.equal(data.sources.length,94);
assert.equal(new Set(data.transactions.map(t=>t.id)).size,431);
assert.equal(new Set(data.days.map(d=>d.date)).size,91);
for(let i=0;i<91;i++){
 const date=new Date(Date.UTC(2026,8,1+i)).toISOString().slice(0,10);
 assert.equal(data.days[i].date,date,'No dates omitted or duplicated');
 const day=data.days[i],rows=data.transactions.filter(t=>t.date===date);
 for(const kind of ['income','fixed','variable']) assert.equal(day[kind],sum(rows.filter(t=>t.kind===kind),'amount'),`${date}: ${kind}`);
 assert.equal(day.expense,day.fixed+day.variable);
 for(const row of rows)assert.ok(Number.isSafeInteger(row.amount),'Amounts are integer cents');
}
for(const s of data.sources){assert.ok(s.file&&s.zip,'Original document metadata retained');assert.ok(!s.path,'No published photo links');}
for(const s of [...data.days,...data.months,...data.transactions])assert.ok(!s.source,'No published photo references');
const expected={9:[1139967,168269,693020,861289,265030],10:[1173255,75102,1200494,1275596,-102341],11:[1216867,148497,986007,1134504,82363]};
for(const [month,values] of Object.entries(expected)){
 const rows=data.days.filter(d=>d.month===Number(month));
 ['income','fixed','variable','expense'].forEach((key,i)=>assert.equal(sum(rows,key),values[i],`Month ${month}: ${key}`));
 assert.equal(summarize(rows).balance,values[4]);
 for(const key of ['income','fixed','variable','expense','balance']) assert.equal(summarize(rows)[key],data.months.find(m=>m.id===Number(month)).reported[key],`Original summary matches: ${month} ${key}`);
}
assert.equal(sum(data.days,'income'),3530089);
assert.equal(sum(data.days,'expense'),3271389);
assert.equal(sum(data.days,'income')-sum(data.days,'expense'),258700);
assert.equal(sum(data.days,'closingAdjustment'),-13648);
assert.equal(summarize(data.days).balance,245052);
const confirmed=[['2026-11-05','Pasaje camión',2400],['2026-11-07','Croquetas',189750],['2026-11-07','Regalo Sofía',79048],['2026-11-07','Regalo Gustavo',95900],['2026-11-07','Báscula',16006],['2026-11-13','Mercado Pago',161]];
for(const [date,description,amount] of confirmed)assert.equal(data.transactions.find(t=>t.date===date&&t.description===description)?.amount,amount,description);
const month=id=>data.months.find(m=>m.id===id),day=date=>data.days.find(d=>d.date===date);
assert.equal(month(9).reported.calculatedBalance-month(9).reported.balance,13648);
assert.equal(day('2026-09-12').fixed-day('2026-09-12').reported.fixed,0);
assert.equal(day('2026-09-26').variable-day('2026-09-26').reported.variable,0);
assert.equal(day('2026-09-15').expense-day('2026-09-15').reported.expense,9900);
assert.equal(day('2026-10-23').income-day('2026-10-23').reported.income,0);
assert.equal(day('2026-10-14').expense-day('2026-10-14').reported.expense,-2);
assert.equal(day('2026-11-07').expense,380704);
assert.equal(day('2026-11-07').expense-day('2026-11-07').reported.expense,0);
const novemberDays=data.days.filter(d=>d.month===11);
for(const key of ['income','fixed','variable','expense'])assert.equal(sum(novemberDays,key),month(11).reported[key],`November summary: ${key}`);
assert.equal(sum(novemberDays,'income')-sum(novemberDays,'expense'),month(11).reported.balance);
assert.equal(data.transactions.filter(t=>t.amount<0).length,1);
console.log('PASS: 91 dates, 431 transactions, 94 sources, monthly totals, confirmed corrections and exact original monthly summaries.');

assert.ok(!data.transactions.some(t=>['T055','T056','T126','T127'].includes(t.id)));
assert.equal(data.transactions.find(t=>t.id==='T435').amount,2);
assert.equal(day('2026-09-12').expense,0);
assert.equal(day('2026-09-26').expense,0);
assert.equal(day('2026-09-30').closingAdjustment,-13648);
assert.equal(data.transactions.find(t=>t.id==='T260').amount,25,'Original Mercado Pago concept unchanged');
