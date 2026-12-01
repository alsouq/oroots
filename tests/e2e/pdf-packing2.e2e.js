/* بيان تعبئة 61 صنف على 3 صفحات، وكل صفحة فيها صف «الإجمالي» في النص + فوتر وهيدر ورقة تانية: لازم ما يضيعش ولا صنف ولا يتلخبط اسم. */
const {run, baseSeed} = require('./lib');
const path = require('path');
run('الجودة: بيان تعبئة PDF (61 صنف، صفوف إجمالي وسطانية)', async ({T, startServer, openPage, login, tab, sleep}) => {
  const S = await startServer(baseSeed({}));
  const A = await openPage(S, {viewport: {width: 1100, height: 900}}); await login(A.p, S, 'boss@farm.com');
  await tab(A.p, 'quality'); await sleep(800);
  await A.p.evaluate(() => { document.getElementById('q-imp-det').open = true; });
  await A.p.setInputFiles('#q-imp-file', path.join(__dirname, 'fixtures', 'packing-statement-2.pdf'));
  await A.p.waitForSelector('.imp-order', {timeout: 20000}); await sleep(500);
  const o = await A.p.$$eval('.imp-order', os => os.map(e => ({meta: e.querySelector('.imp-meta').innerText, items: [...e.querySelectorAll('.imp-item')].map(i => ({raw: i.querySelector('.imp-raw').innerText.trim(), qty: i.querySelector('.imp-qty').value}))})));
  T.eq(o.length, 1, 'طلب واحد');
  T.eq(o[0].items.length, 61, '61 صنف (مش 32)', o[0].items.length);
  T.eq(o[0].items.reduce((n, i) => n + parseFloat(i.qty), 0), 662, 'مجموع الكميات 662 زي إجمالي الملف');
  T.ok(/إجمالي الملف 662/.test(o[0].meta) && !/مش زي/.test(o[0].meta), 'مفيش تحذير فرق الإجمالي', o[0].meta);
  const by = (re) => (o[0].items.find(i => re.test(i.raw)) || {}).qty;
  T.eq([by(/Cherry Indigo/), by(/Five Star/), by(/Kale Mix/), by(/Lettuce Butterhead/), by(/^Rocca 100 GRAMS/), by(/Basil -Italian- 100/), by(/Mint 100/)], ['3', '33', '20', '8', '26', '77', '11'], 'كميات أصناف من كل الصفحات');
  const dirty = o[0].items.filter(i => /192\.168|reports|\d{1,2}:\d{2}|AM\b|\)\s*\(/.test(i.raw));
  T.eq(dirty, [], 'مفيش اسم فيه نص هيدر/فوتر الصفحة', dirty);
  T.eq(A.errs, [], 'مفيش أخطاء في الصفحة');
});
