/* تبويب الجودة: الميكس (ليفي ميكس 88 مثلًا) بيتفتح لمواده الخام في الفرز والتنفيذ والتقارير والتوقّع،
   والفرز غير المربوط بطلب بيتوزّع على طلبات اليوم (مش بيتحسب كامل لكل طلب)، وحصاد الفترة الفاضية ما بيضيّعش الأرقام. */
const {run, baseSeed, dd} = require('./lib');
const today = dd(0);

run('الجودة: ميكس ← مواد خام', async ({T, startServer, openPage, login, tab, sleep}) => {
  const items = (n) => [{uid: 'u' + n, product: 'ليفي ميكس 88', unit: 'bag', required: 10}];
  const S = await startServer(baseSeed({
    settings: {cropNames: {list: [], orderProducts: [{id: 'p1', name: 'ليفي ميكس 88', kind: 'mix', w: 100, recipe: {'باتافيا خضراء': 60, 'سلق أحمر': 40}}]}},
    collections: {
      qualityOrders: {o1: {id: 'o1', orderNo: '1', customer: 'عميل أ', date: today, items: items(1), createdAt: 1}, o2: {id: 'o2', orderNo: '2', customer: 'عميل ب', date: today, items: items(2), createdAt: 2}},
      harvest: {h1: {id: 'h1', ts: today + 'T08:00', cropName: 'باتافيا خضراء', quantity: 5, unit: 'kg', pipes: 3, systemId: 'S1', by: 'boss@farm.com', createdAt: Date.now()}},
      qualitySorting: {s1: {id: 's1', date: today, orderId: '', items: [{uid: 'x', product: 'باتافيا خضراء', unit: 'kg', required: 1.2, received: 1.2, sorted: 1.2, reasons: []}], createdAt: 3}}
    }
  }));
  const A = await openPage(S, {viewport: {width: 1100, height: 900}}); await login(A.p, S, 'boss@farm.com');
  await tab(A.p, 'quality'); await sleep(800);

  // ===== الطلبات: الجدول بالمادة الخام، والفرز غير المربوط بيتوزّع على الطلبين =====
  const cards = await A.p.$$eval('.q-order', cs => cs.map(c => c.innerText));
  T.eq(cards.length, 2, 'طلبين');
  T.ok(cards.every(t => /المادة الخام/.test(t) && /باتافيا خضراء/.test(t) && /سلق أحمر/.test(t)), 'الميكس اتفتح لمواده الخام في كارت الطلب');
  const nums = await A.p.$$eval('.q-order tbody tr', trs => trs.filter(r => /باتافيا خضراء/.test(r.innerText)).map(r => r.innerText.replace(/\s+/g, ' ')));
  T.ok(nums.length === 2 && nums.every(x => /0\.6/.test(x)), 'المطلوب 0.6 كجم باتافيا لكل طلب (10 أكياس × 60 جم)', nums);
  T.ok(nums.every(x => /100%/.test(x)), 'فرزة 1.2 كجم غير مربوطة اتوزّعت: 0.6 لكل طلب = 100% (مش 200%)', nums);
  const slq = await A.p.$$eval('.q-order tbody tr', trs => trs.filter(r => /سلق أحمر/.test(r.innerText)).map(r => r.innerText.replace(/\s+/g, ' ')));
  T.ok(slq.every(x => /0%/.test(x)), 'سلق أحمر لسه ما اتفرزش', slq);

  // ===== الفرز: «املا من الطلب» بيفتح الميكس لمواده الخام ويجيب «جه» من الحصاد =====
  await A.p.click('#q-nav [data-v="sorting"]'); await sleep(500);
  await A.p.evaluate(() => document.getElementById('q-new-btn').click()); await sleep(500);
  await A.p.selectOption('select[data-f="orderId"]', 'o1'); await sleep(300);
  await A.p.fill('input[data-f="hvFrom"]', today); await A.p.fill('input[data-f="hvTo"]', today);
  await A.p.click('#q-fill-btn'); await sleep(600);
  const prods = await A.p.$$eval('#q-order-form .q-item', its => its.map(i => ({p: (i.querySelector('select[data-f="product"], input[data-f="product"]') || {}).value, req: (i.querySelector('input[data-f="required"]') || {}).value, rec: (i.querySelector('input[data-f="received"]') || {}).value, unit: (i.querySelector('select[data-f="unit"]') || {}).value})));
  T.eq(prods.map(x => x.p).sort(), ['باتافيا خضراء', 'سلق أحمر'], 'الفرز اتملا بالمواد الخام مش بالمنتج', prods);
  const bt = prods.find(x => x.p === 'باتافيا خضراء') || {};
  T.eq([bt.req, bt.unit, bt.rec], ['0.6', 'kg', '5'], 'المطلوب 0.6 كجم، وجه 5 من حصاد النهارده', bt);

  // حصاد: «حصاد إلى» فاضي ما بيصفّرش الأرقام
  await A.p.fill('input[data-f="hvTo"]', ''); await A.p.fill('input[data-f="hvFrom"]', ''); await sleep(300);
  await A.p.click('#q-fill-btn'); await sleep(500);
  const rec2 = await A.p.$$eval('#q-order-form .q-item', its => its.map(i => (i.querySelector('input[data-f="received"]') || {}).value));
  T.ok(rec2.includes('5'), 'تواريخ الحصاد فاضية = من غير حد: لسه بيجيب الحصاد', rec2);

  // ===== التوقّع: الميكس بيتحسب بكجم لكل صنف =====
  await A.p.click('#q-cancel-btn').catch(() => {}); await sleep(300);
  await A.p.click('#q-nav [data-v="forecast"]'); await sleep(600);
  const fc = await A.p.$eval('#q-view', e => e.innerText);
  T.ok(/باتافيا خضراء/.test(fc) && /سلق أحمر/.test(fc), 'التوقّع فيه الأصناف اللي جوه الميكس', fc.slice(0, 200));
  // ===== الطباعة: طباعة الأوردر بتفتح الميكس لمواده الخام (مش اسم الميكس) =====
  await A.p.evaluate(() => { window.print = function(){}; });
  await A.p.click('#q-nav [data-v="orders"]'); await sleep(500);
  await A.p.evaluate(() => document.querySelector('.q-order .q-print-order').click()); await sleep(500);
  const pr = await A.p.$eval('#print-report', e => e.innerText);
  T.ok(/باتافيا خضراء/.test(pr) && /سلق أحمر/.test(pr), 'طباعة الأوردر فيها المواد الخام', pr.slice(0, 300));
  T.ok(!/ليفي ميكس 88\s*\n/.test(pr.replace(/\(من:[^)]*\)/g, '')), 'مفيش صف باسم الميكس نفسه', pr.slice(0, 300));
  T.eq(A.errs, [], 'مفيش أخطاء في الصفحة');
});
