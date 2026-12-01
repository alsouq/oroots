/* 🧮 حاسبة الأكياس (من حاسبة مكونات الأكياس): كميات المكونات، تعديل النسب، توزيع الحصاد + اقتراح التقليل، الفاقد، التكلفة، المقارنة، الورد. */
const {run, baseSeed, dd} = require('./lib');
run('الجودة: حاسبة الأكياس', async ({T, startServer, openPage, login, tab, sleep}) => {
  const t = dd(0), now = Date.now();
  const S = await startServer(baseSeed({
    settings: {cropNames: {list: [], orderProducts: [
      {id: 'p1', name: 'Test Mix', kind: 'mix', w: 250, recipe: {'باتافيا خضراء': 100, 'سلق أحمر': 100, 'ريحان إيطالي': 50}},
      {id: 'p2', name: 'Basil -Italian- 100 Grams', kind: 'single', w: 100, map: {'ريحان إيطالي': 1}},
      {id: 'p3', name: 'Plain Item', kind: 'single', w: 50, map: {}},
      {id: 'p4', name: 'Edible Flower (Mix)', kind: 'single', w: 50, map: {}},
      {id: 'p5', name: 'Edible Flower (Queen)', kind: 'single', w: 50, map: {}}]}},
    collections: {
      qualityOrders: {o1: {id: 'o1', orderNo: '1', customer: 'عميل أ', date: t, createdAt: 1, items: [
        {uid: 'a', product: 'Test Mix', unit: 'bag', required: 10}, {uid: 'b', product: 'Basil -Italian- 100 Grams', unit: 'pack', required: 5}, {uid: 'c', product: 'Plain Item', unit: 'pcs', required: 4},
        {uid: 'd', product: 'Edible Flower (Mix)', unit: 'pack', required: 2}, {uid: 'e', product: 'Edible Flower (Queen)', unit: 'pack', required: 1}]},
        o2: {id: 'o2', orderNo: '2', customer: 'عميل ب', date: t, createdAt: 2, items: [{uid: 'f', product: 'Test Mix', unit: 'bag', required: 4}]}},
      harvest: {h1: {id: 'h1', ts: t + 'T07:00', cropName: 'ريحان إيطالي', quantity: 0.6, unit: 'kg', systemId: 'S1', pipes: 1, by: 'boss@farm.com', createdAt: now}}
    }
  }));
  const A = await openPage(S, {viewport: {width: 1200, height: 1000}}); await login(A.p, S, 'boss@farm.com'); const a = A.p;
  await tab(a, 'quality'); await sleep(900);
  await a.evaluate(() => document.querySelector('#q-nav [data-v="calc"]').click()); await sleep(600);
  const row = (name) => a.evaluate((n) => { const r = [...document.querySelectorAll('#q-view table tbody tr')].find(x => x.cells[0] && x.cells[0].innerText.trim() === n); return r ? [...r.cells].map(c => c.innerText.replace(/\s+/g, ' ').trim()) : null; }, name);
  // 14 كيس: الميكس بيتجمّع من الطلبين (10 + 4)
  const bag = await a.$eval('#q-view .climate-stats', e => e.innerText.replace(/\s+/g, ' '));
  T.ok(/14/.test(bag) && /كيس/.test(bag), 'أكياس المكسات 14 (من طلبين)', bag);
  let r1 = await row('باتافيا خضراء'); T.ok(/1,400 جم/.test(r1[1]), 'باتافيا: 14 × 100 = 1,400 جم', r1);
  let r2 = await row('ريحان إيطالي'); T.ok(/1,200 جم/.test(r2[1]) && /من المكسات: 700/.test(r2[2]) && /Basil.*5 × 100.*500/.test(r2[2]), 'ريحان: 700 من المكسات + 500 من الصنف المنفرد = 1,200', r2);
  T.ok(/ناقص 600 جم/.test(r2[3]) && /صوبة LG1|LG1/.test(r2[3]), 'توزيع الحصاد: 600 جم من LG1 والناقص 600', r2[3]);
  T.ok(/قلّل 85\.8٪/.test(r2[3]), 'اقتراح قلّل 85.8٪ من نسبته في المكسات (600 ÷ 700)', r2[3]);
  // اضغط الاقتراح: يتحوّل لتعديل نسبة وفوق ده الحصاد يغطي الناقص
  await a.evaluate(() => document.querySelector('.bc-sg[data-ing="ريحان إيطالي"]').click()); await sleep(1200);
  await a.evaluate(() => document.querySelector('#q-nav [data-v="calc"]').click()); await sleep(500);
  r2 = await row('ريحان إيطالي'); T.ok(!/ناقص/.test(r2[3] || ''), 'بعد تعديل النسبة مفيش نقص', r2);
  // وزن الكيس ما اتغيّرش: مجموع المكونات في تاب التعبئة 250
  await a.evaluate(() => [...document.querySelectorAll('.bc-view')].find(b => b.dataset.v === 'pk').click()); await sleep(400);
  const pk = await a.$eval('#q-view', e => e.innerText.replace(/\s+/g, ' '));
  T.ok(/وزن الكيس 250 جم/.test(pk) && /Test Mix — 14 كيس/.test(pk), 'وصفة الكيس بعد التعديل وزنها 250 جم ثابت', pk.slice(0, 300));
  await a.evaluate(() => [...document.querySelectorAll('.bc-view')].find(b => b.dataset.v === 'ing').click()); await sleep(400);
  // الفاقد: الفعلي المسحوب
  await a.evaluate(() => { const i = document.querySelector('.bc-wa[data-ing="باتافيا خضراء"]'); i.value = '2000'; i.dispatchEvent(new Event('input', {bubbles: true})); }); await sleep(1500);
  const wtxt = await a.$eval('.bc-wa[data-ing="باتافيا خضراء"]', e => e.parentNode.innerText);
  T.ok(/فاقد/.test(wtxt), 'الفاقد بيظهر لما الفعلي أكبر من المطلوب', wtxt);
  const wst = (await S.api('boss@farm.com', '/api/db/get', {path: 'settings/bagWaste'})).j;
  T.ok(JSON.stringify(wst).includes('2000'), 'الفعلي اتحفظ في settings/bagWaste', JSON.stringify(wst).slice(0, 200));
  // الأسعار والتكلفة
  await a.evaluate(() => { const i = document.querySelector('.bc-price[data-pi="باتافيا خضراء"]'); i.value = '10'; i.dispatchEvent(new Event('input', {bubbles: true})); }); await sleep(1500);
  await a.evaluate(() => document.querySelector('#q-nav [data-v="calc"]').click()); await sleep(500);
  T.ok(/التكلفة التقديرية/.test(await a.$eval('#q-view .climate-stats', e => e.innerText)), 'التكلفة التقديرية ظهرت بعد ما حطيت سعر');
  // المقارنة
  await a.evaluate(() => { document.getElementById('bc-cmp-a').value = 'o1'; document.getElementById('bc-cmp-b').value = 'o2'; document.getElementById('bc-cmp-go').click(); });
  await sleep(400);
  const cmp = await a.$eval('#bc-cmp-out', e => e.textContent.replace(/\s+/g, ' '));
  T.ok(/باتافيا/.test(cmp) && /1,214.5/.test(cmp) && /485.8/.test(cmp) && /-728.7/.test(cmp), 'مقارنة أوردرين (10 كيس مقابل 4)', cmp.slice(0, 200));
  // الورد: ميكس 2 + كوين 1  → كوين = 1×12 + 2×6 = 24، ماري = 2×6 = 12، ورقات = 3 علب × 2 = 6
  const fl = await a.evaluate(() => [...document.querySelectorAll('#q-view details')].find(d => /الورد والورقات/.test(d.textContent)).textContent.replace(/\s+/g, ' '));
  T.ok(/24 وردة/.test(fl) && /12 وردة/.test(fl) && /6 ورقة/.test(fl) && /3 علبة/.test(fl), 'حساب الورد والورقات', fl.slice(0, 300));
  T.eq(A.errs, [], 'مفيش أخطاء في الصفحة');
});
