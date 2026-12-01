/* وحدة ثابتة لكل صنف في الطلبات (كيس للميكس، عبوة للـ «100 Grams»، كجم لـ «(KG)»، قطعة للباقي) + قايمة مكوّنات الوصفة فيها كل أصناف المزرعة. */
const {run, baseSeed} = require('./lib');
run('الجودة: وحدات الأصناف + مكونات الوصفة', async ({T, startServer, openPage, login, tab, sleep}) => {
  const S = await startServer(baseSeed({
    settings: {cropNames: {list: ['باتافيا خضراء', 'ريحان إيطالي', 'نعناع', 'كزبرة', 'شبت'].map((n, i) => ({id: 'c' + i, name: n})), orderProducts: [
      {id: 'p1', name: 'ليفي ميكس 88', kind: 'mix', w: 100, recipe: {'باتافيا خضراء': 100}},
      {id: 'p2', name: 'Basil -Italian- 100 Grams'},
      {id: 'p3', name: 'Tomato Beef (KG)'},
      {id: 'p4', name: 'Edible Flower (Mix)'},
      {id: 'p5', name: 'Mint 100 Grams', unit: 'bag'}]}}
  }));
  const A = await openPage(S, {viewport: {width: 1100, height: 1000}}); await login(A.p, S, 'boss@farm.com');
  // ===== الطلبات: اختيار الصنف بيثبّت وحدته =====
  await tab(A.p, 'quality'); await sleep(800);
  await A.p.evaluate(() => document.getElementById('q-new-btn').click()); await sleep(500);
  const pick = async (name) => { await A.p.selectOption('#q-order-form select[data-f="product"]', name); await sleep(400);
    return A.p.$eval('#q-order-form select[data-f="unit"]', e => ({u: e.value, dis: e.disabled})); };
  T.eq(await pick('ليفي ميكس 88'), {u: 'bag', dis: true}, 'ميكس ← كيس (مقفولة)');
  T.eq(await pick('Basil -Italian- 100 Grams'), {u: 'pack', dis: true}, '«100 Grams» ← عبوة (مقفولة)');
  T.eq(await pick('Tomato Beef (KG)'), {u: 'kg', dis: true}, '«(KG)» ← كجم');
  T.eq(await pick('Edible Flower (Mix)'), {u: 'pcs', dis: true}, 'غير كده ← قطعة');
  T.eq(await pick('Mint 100 Grams'), {u: 'bag', dis: true}, 'الوحدة المسجّلة للصنف (كيس) أقوى من الاقتراح (عبوة)');
  // ===== الإعدادات: تثبيت الوحدات المقترحة + تغيير وحدة صنف =====
  await tab(A.p, 'settings'); await sleep(800);
  await A.p.evaluate(() => { const b = document.getElementById('orderprod-box'); let d = b && b.closest('details'); while(d){ d.open = true; d = d.parentElement && d.parentElement.closest('details'); } }); await sleep(400);
  const fixTxt = await A.p.$eval('#orderprod-box', e => e.innerText);
  T.ok(/4 صنف وحدته لسه مقترحة/.test(fixTxt), 'بيعرض عدد الأصناف اللي وحدتها لسه مقترحة', fixTxt.slice(0, 160));
  await A.p.evaluate(() => document.getElementById('op-fix-units').click()); await sleep(900);
  const units = async () => A.p.$$eval('#orderprod-box .op-row', rs => Object.fromEntries(rs.map(r => [r.querySelector('strong').innerText, r.querySelector('.op-unit').value])));
  const sorted = (o) => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
  T.eq(sorted(await units()), sorted({'ليفي ميكس 88': 'bag', 'Basil -Italian- 100 Grams': 'pack', 'Tomato Beef (KG)': 'kg', 'Edible Flower (Mix)': 'pcs', 'Mint 100 Grams': 'bag'}), 'الوحدات اتثبّتت');
  await A.p.evaluate(() => { const r = [...document.querySelectorAll('#orderprod-box .op-row')].find(x => /Edible/.test(x.innerText)); const s = r.querySelector('.op-unit'); s.value = 'carton'; s.dispatchEvent(new Event('change')); }); await sleep(900);
  T.eq((await units())['Edible Flower (Mix)'], 'carton', 'تغيير وحدة صنف بيتحفظ');
  // ===== الوصفة: قايمة المكوّنات فيها كل أصناف المزرعة + بتقبل اسم جديد =====
  await A.p.evaluate(() => { const r = [...document.querySelectorAll('#orderprod-box .op-row')].find(x => /ليفي ميكس/.test(x.innerText)); r.querySelector('.op-recipe').click(); }); await sleep(600);
  const opts = await A.p.$$eval('#op-ing-dl option', os => os.map(o => o.value));
  for(const n of ['ريحان إيطالي', 'نعناع', 'كزبرة', 'شبت', 'سلق أحمر']) T.ok(opts.includes(n), 'المكوّن «' + n + '» ظاهر في قايمة الإضافة', opts);
  T.ok(!opts.includes('باتافيا خضراء'), 'اللي في الوصفة فعلاً مش بيتكرر في القايمة');
  await A.p.evaluate(() => { document.querySelector('.op-add-ing').value = 'مكوّن جديد مكتوب'; document.querySelector('.op-add-g').value = '30'; document.querySelector('.op-add').click(); }); await sleep(600);
  T.ok(/مكوّن جديد مكتوب/.test(await A.p.$eval('#orderprod-box', e => e.innerText)), 'اسم مكوّن جديد بيتضاف');
  T.eq(A.errs, [], 'مفيش أخطاء في الصفحة');
});
