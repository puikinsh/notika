import { render as list, grid, metric, link, edit, button, read, write, patch, t } from './focus-common.js';
import { report } from './data/dashboard-report.js';
import { money } from './data/report-tools.js';

export function render(ctx) {
  const model = {
    title:'Replenishment plan',columns:['Product','Price','On hand','Order quantity','Subtotal'],
    rows() {
      const saved = read('purchase',{});
      return report('recent').rows.map(({cells:[name,id,price],weight,unitPrice})=>{
        const count = saved[id] ?? (weight<5 ? 10-weight : 0);
        const amount = unitPrice*count;
        return {id,count,amount,cells:[name,price,weight,count,money(amount)]};
      });
    },
    summary:rows=>[grid(metric('Reorder items',rows.filter(r=>r.count>0).length),
      metric('Units',rows.reduce((n,r)=>n+r.count,0)),metric('Subtotal',money(rows.reduce((n,r)=>n+r.amount,0))))],
    controls:({id,count,cells})=>[edit(t('Order quantity')+' · '+cells[0],count,'number',
      value=>model.update(()=>patch('purchase',id,Number(value))),{min:0,max:9999,required:true}),
      link('View product','index.html?product='+encodeURIComponent(id)+'#inventory')],
    actions:()=>[button('Use suggested quantities',()=>model.update(()=>write('purchase',{})))],
  };
  list(ctx,model);
}
