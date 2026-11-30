/* المشتل: تسجيل خروج صواني (بيع/تالف/تحويل) بيقسّم الباتش (الباقي يفضل في المشتل)، ودفتر «حركة الصواني» بيعرض الدخول والخروج والباقي بعد كل حركة. */
const {run, baseSeed, dd} = require('./lib');

run('المشتل: حركة الصواني', async ({T, startServer, openPage, login, tab, sub, sleep}) => {
  const S = await startServer(baseSeed({collections: {nursery: {n1: {id: 'n1', cropName: 'خس رومين', sowDate: dd(-10), trays: 10, quantity: 2090, by: 'boss@farm.com', createdAt: Date.now() - 1000},
    n2: {id: 'n2', cropName: 'ريحان', sowDate: dd(-5), trays: 4, quantity: 836, by: 'boss@farm.com', createdAt: Date.now() - 500}}}}));
  const A = await openPage(S, {viewport: {width: 1100, height: 900}}); await login(A.p, S, 'boss@farm.com');
  await tab(A.p, 'nursery'); await sub(A.p, 'nursery', 'records'); await sleep(600);
  await A.p.evaluate(() => document.querySelector('tr[data-id="n1"] .nursery-exit-btn').click()); await sleep(700);
  T.ok(await A.p.$('#nursery-exit-form') !== null, 'فورم الخروج اتفتح');
  await A.p.selectOption('#nx-type', 'sale'); await A.p.fill('#nx-count', '3'); await A.p.fill('#nx-note', 'عميل أحمد');
  T.ok(/هتخرج 3 ويفضل 7/.test(await A.p.$eval('#nx-preview', e => e.textContent)), 'المعاينة: يخرج 3 ويفضل 7');
  await A.p.click('#nursery-exit-form button[type=submit]'); await sleep(1500);
  const docs = ((await S.api('boss@farm.com', '/api/db/query', {coll: 'nursery'})).j.docs || []).map(d => d.data);
  const left = docs.find(d => d.id === 'n1'), out = docs.find(d => d.splitFrom === 'n1');
  T.eq([left.trays, left.transplantDate || ''], [7, ''], 'الباتش الأصلي باقي فيه 7 في المشتل');
  T.eq([out && out.trays, out && out.exitType, out && out.exitNote, out && out.remainingAfter, out && out.fromTrays], [3, 'sale', 'عميل أحمد', 7, 10], 'سجل الخروج: 3 صواني بيع، من 10، باقي 7');
  // الدفتر
  await tab(A.p, 'nursery'); await sub(A.p, 'nursery', 'moves'); await sleep(600);
  const txt = await A.p.$eval('#nursery-body [data-sub="moves"]', e => e.innerText.replace(/\s+/g, ' '));
  T.ok(/خس رومين/.test(txt) && /دخل 10 صينية/.test(txt) && /باقي في المشتل 7/.test(txt), 'الدفتر: دخل 10 وباقي 7', txt.slice(0, 250));
  T.ok(/دخول/.test(txt) && /خروج — بيع/.test(txt) && /−3/.test(txt) && /عميل أحمد/.test(txt), 'سطر دخول وسطر خروج (بيع) بالعدد والملاحظة');
  // خروج كامل لباتش تاني
  await sub(A.p, 'nursery', 'records'); await sleep(400);
  await A.p.evaluate(() => document.querySelector('tr[data-id="n2"] .nursery-exit-btn').click()); await sleep(600);
  await A.p.selectOption('#nx-type', 'waste'); await A.p.fill('#nx-count', '4');
  await A.p.click('#nursery-exit-form button[type=submit]'); await sleep(1500);
  const n2 = ((await S.api('boss@farm.com', '/api/db/get', {path: 'nursery/n2'})).j.data) || {};
  T.eq([n2.trays, n2.exitType, !!n2.transplantDate], [4, 'waste', true], 'خروج كل الصواني: السجل نفسه اتقفل بنوع «تالف»');
  await tab(A.p, 'nursery'); await sub(A.p, 'nursery', 'moves'); await sleep(500);
  const t2 = await A.p.$eval('#nursery-body [data-sub="moves"]', e => e.innerText.replace(/\s+/g, ' '));
  T.ok(/باقي في المشتل 7/.test(t2) && /باقي في المشتل 0/.test(t2), 'الباتشين: 7 و0', t2.slice(0, 300));
  T.eq(A.errs, [], 'مفيش أخطاء في الصفحة');
});
