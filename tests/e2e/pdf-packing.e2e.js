/* بيان التعبئة (PDF من نظام الطلبات): إجماليات اليوم لكل صنف من غير عملاء — بيتسجّل طلب واحد من غير عميل بالكميات الصح. */
const {run, baseSeed} = require('./lib');
const path = require('path');
run('الجودة: استيراد بيان تعبئة PDF', async ({T, startServer, openPage, login, tab, sleep}) => {
  const S = await startServer(baseSeed({}));
  const A = await openPage(S, {viewport: {width: 1100, height: 900}}); await login(A.p, S, 'boss@farm.com');
  await tab(A.p, 'quality'); await sleep(800);
  await A.p.evaluate(() => { document.getElementById('q-imp-det').open = true; });
  await A.p.setInputFiles('#q-imp-file', path.join(__dirname, 'fixtures', 'packing-statement.pdf'));
  await A.p.waitForSelector('.imp-order', {timeout: 20000}); await sleep(400);
  const o = await A.p.$$eval('.imp-order', os => os.map(e => ({head: e.querySelector('.imp-head').innerText, meta: e.querySelector('.imp-meta').innerText, hasCust: !!e.querySelector('.imp-cust'),
    items: [...e.querySelectorAll('.imp-item')].map(i => ({raw: i.querySelector('.imp-raw').innerText, qty: i.querySelector('.imp-qty').value}))})));
  T.eq(o.length, 1, 'طلب واحد بس');
  T.ok(!o[0].hasCust && /بيان تعبئة/.test(o[0].head), 'مفيش عميل: بيان تعبئة', o[0].head);
  T.ok(/2026-11-29/.test(o[0].meta), 'التاريخ من الملف 29-11', o[0].meta);
  T.eq(o[0].items.length, 27, '27 صنف (مش عملاء/سطور زيادة)', o[0].items.length);
  const by = (re) => o[0].items.find(i => re.test(i.raw)) || {};
  T.eq(by(/Leafy Mix/).qty, '20', 'ليفي ميكس 20');
  T.eq(by(/Italian- 100/).qty, '42', 'ريحان إيطالي 100 جم = 42');
  T.eq(by(/Five Star/).qty, '33', 'فايف ستار = 33');
  T.eq(by(/Tomato Cherry Mix/).qty, '35', 'طماطم شيري مكس = 35');
  T.eq(o[0].items.reduce((n, i) => n + parseFloat(i.qty), 0), 222, 'مجموع الكميات 222 زي الملف');
  T.ok(/إجمالي الملف 222/.test(o[0].meta) && !/مش زي/.test(o[0].meta), 'بيطابق إجمالي الملف', o[0].meta);
  await A.p.click('#q-imp-save'); await sleep(1500);
  const saved = await A.p.evaluate(() => [...document.querySelectorAll('.q-order')].length);
  T.ok(saved >= 1, 'اتحفظ كطلب', saved);
  const card = await A.p.$eval('.q-order', e => e.innerText).catch(() => ''); console.log(card.slice(0, 260));
  T.eq(A.errs, [], 'مفيش أخطاء في الصفحة');
});
