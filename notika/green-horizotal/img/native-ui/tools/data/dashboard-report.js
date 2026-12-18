import { choice, label, money, number, persist, record, total } from './report-tools.js';

const key = 'notika.inventory.v1';
const stock = [
  ['4555', 'Samsung Galaxy Mega', 921, 12], ['4556', 'Huawei Ascend P6', 240, 3],
  ['8778', 'HTC One M8', 400, 8], ['5667', 'Samsung Galaxy Alpha', 870, 2], ['7886', 'LG G3', 790, 19],
].map(([id, name, price, units]) => ({ id, name, price, stock: units }));
export const title = () => label('Inventory watch', 'Control de inventario', 'مراقبة المخزون');
export const question = () => label('Which items are low in stock?', '¿Qué productos tienen pocas existencias?', 'ما المنتجات منخفضة المخزون؟');
export const matches = text => /^(?:show |summarize |check |which |list )?(?:low stock|stock alerts|inventory|reorder|what needs restocking|items to restock)[?.!]*$/i.test(text.trim());

function filtered(state) {
  const query = typeof state.query === 'string' ? state.query.trim().toLowerCase() : '';
  const rows = stock.filter(item => (!state.lowOnly || item.stock < 5) && (item.name.toLowerCase().includes(query) || item.id.includes(query)));
  if (state.sort === 'low' || state.sort === 'high') rows.sort((a, b) => (a.price - b.price) * (state.sort === 'low' ? 1 : -1));
  return rows;
}

export function changeFilter(value) {
  const state = { query: '', sort: ['low', 'high'].includes(value) ? value : 'recent', lowOnly: value === 'lowOnly' };
  return persist(key, { ...state, items: filtered(state) });
}

export function report(filter, context = new URLSearchParams()) {
  // A saved report can restore a search even after the store search changes.
  const state = filter === 'search' && context.get('productQuery')
    ? { query: context.get('productQuery').slice(0, 200), lowOnly: context.get('lowOnly') === '1', sort: context.get('stockSort') }
    : record(key, {});
  const options = [['recent', label('All products', 'Todos los productos', 'كل المنتجات')], ['lowOnly', label('Low stock', 'Pocas existencias', 'مخزون منخفض')], ['low', label('Lowest price', 'Menor precio', 'الأقل سعرًا')], ['high', label('Highest price', 'Mayor precio', 'الأعلى سعرًا')]];
  if (typeof state.query === 'string' && state.query.trim()) options.push(['search', label('Dashboard search', 'Búsqueda del panel', 'بحث لوحة المعلومات')]);
  const selected = choice(filter ?? (options.length > 4 ? 'search' : state.lowOnly ? 'lowOnly' : state.sort), options);
  const items = filtered(filter != null && selected !== 'search'
    ? { lowOnly:selected === 'lowOnly', sort:selected } : state);
  const low = items.filter(item => item.stock < 5);
  const names = low.map(item => `${item.name} (${number(item.stock)})`).join(', ');
  const value = items.reduce((sum, item) => sum + item.price * item.stock, 0);
  const summary = low.length
    ? label(`Fewer than five left in this view · ${names}.`, `Menos de cinco unidades en esta vista · ${names}.`, `أقل من خمس وحدات في هذا العرض · ${names}.`)
    : label('No matching items below five units.', 'Ningún resultado por debajo de cinco unidades.', 'لا نتائج بأقل من خمس وحدات.');
  const units = label('Units', 'Unidades', 'الوحدات');
  return {
    options, selected, summary,
    context: selected === 'search' ? {
      productQuery: state.query.trim().slice(0, 200), lowOnly: state.lowOnly ? '1' : '0',
      stockSort: ['low','high'].includes(state.sort) ? state.sort : 'recent',
    } : {},
    stats: [
      [label('Stock value', 'Valor del stock', 'قيمة المخزون'), money(value), label('At unit price', 'A precio unitario', 'بسعر الوحدة')],
      [label('Products', 'Productos', 'المنتجات'), number(items.length), label('In this view', 'En esta vista', 'في هذا العرض')],
      [units, number(total(items, 'stock')), label('On hand', 'Disponibles', 'المتاحة')],
      [options[1][1], number(low.length), label('Under 5 units', 'Menos de 5', 'أقل من ٥ وحدات')],
    ],
    columns: [label('Product', 'Producto', 'المنتج'), 'ID', label('Price', 'Precio', 'السعر'), units],
    rows: items.map(item => ({ cells: [item.name, item.id, money(item.price), number(item.stock)], unitPrice: item.price, weight: item.stock })),
  };
}
