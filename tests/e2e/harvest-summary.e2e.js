/* ملخص الحصاد لكل الصوب: (1) النهارده حسب الصنف، (2) الصوبة × الأصناف، + تنبيه التسجيلات الغريبة، + ملاحظة عدّاد الحصاد في الرئيسية. */
const {run, baseSeed, dd} = require('./lib');
run('الحصاد: ملخص كل الصوب', async ({T, startServer, openPage, login, tab, sub, sleep}) => {
  const now = Date.now(), t = dd(0), y = dd(-1);
  const h = (id, day, crop, q, unit, sid, extra) => Object.assign({id, ts: day + 'T09:00', cropName: crop, quantity: q, unit, systemId: sid, pipes: 1, by: 'boss@farm.com', createdAt: now}, extra || {});
  const S = await startServer(baseSeed({collections: {harvest: {
    a1: h('a1', t, 'ريحان إيطالي', 12.5, 'kg', 'S1'), a2: h('a2', t, 'ريحان إيطالي', 2500, 'g', 'S1'),   // 12.5 + 2.5 = 15 كجم في LG1
    a3: h('a3', t, 'خس رومين', 8, 'kg', 'S1'), a4: h('a4', t, 'طماطم شيري', 30, 'kg', 'S2'), a5: h('a5', t, 'ريحان إيطالي', 4, 'kg', 'S2'),
    a6: h('a6', t, 'نعناع', 20, 'قطعة', 'S1'), a7: h('a7', t, 'جرجير', 3, 'صندوق', 'S2'),
    b1: h('b1', y, 'خس رومين', 100, 'kg', 'S1'),                                                          // إمبارح: مش داخل في «النهارده»
    z1: h('z1', t, 'خس رومين', 5000, 'kg', 'S1', {id: 'z1'})                                                // غلطة كتابة: 5000 كجم
  }}}));
  const A = await openPage(S, {viewport: {width: 1200, height: 1000}}); await login(A.p, S, 'boss@farm.com');
  await tab(A.p, 'harvest'); await sleep(900);
  T.ok(!(await A.p.$eval('#harvest-summary', e => e.offsetParent !== null)), 'الملخص مش ظاهر في تاب المواسير الافتراضي (بيشتغل في تاب لوحده)');
  await sub(A.p, 'harvest', 'summary'); await sleep(400);
  const txt = await A.p.$eval('#harvest-summary', e => e.innerText.replace(/\s+/g, ' '));
  const row = (re) => A.p.evaluate((src) => { const rs = [...document.querySelectorAll('#harvest-summary table')[0].querySelectorAll('tbody tr')]; const r = rs.find(x => new RegExp(src).test(x.cells[0].innerText)); return r ? [...r.cells].map(c => c.innerText.trim()) : null; }, re.source);
  T.eq((await row(/ريحان/)).slice(0, 2), ['ريحان إيطالي', '19'], 'ريحان إيطالي النهارده = 12.5 + 2.5 جم + 4 = 19 كجم (كل الصوب)');
  T.eq((await row(/نعناع/)).slice(2, 3), ['20'], 'نعناع بالقطعة في عمود القطعة');
  T.eq((await row(/جرجير/)).slice(3, 4), ['3'], 'جرجير بالصندوق في عمود الصندوق');
  const rom = await row(/رومين/); T.eq(rom[1], '5,008', 'رومين النهارده من غير حصاد إمبارح (8 + 5000)');
  // مصفوفة الصوبة × الصنف
  const mx = await A.p.evaluate(() => [...document.querySelectorAll('#harvest-summary table')[1].querySelectorAll('tr')].map(r => [...r.cells].map(c => c.innerText.trim())));
  const head = mx[0], lg1 = mx.find(r => r[0] === 'LG1'), fg1 = mx.find(r => r[0] === 'FG1');
  const col = (name) => head.indexOf(name);
  T.eq(lg1[col('ريحان إيطالي')], '15', 'LG1 جابت 15 كجم ريحان (12.5 + 2.5)');
  T.eq(fg1[col('ريحان إيطالي')], '4', 'FG1 جابت 4 كجم ريحان');
  T.eq(fg1[col('طماطم شيري')], '30', 'FG1 جابت 30 كجم طماطم');
  T.ok(/\+20 قطعة/.test(lg1.join(' ')) && /\+3 صندوق/.test(fg1.join(' ')), 'القطعة والصندوق جنب الكجم في المصفوفة', {lg1, fg1});
  T.ok(/غريب/.test(txt) && /5,000/.test(txt) && /رومين/.test(txt), 'تنبيه التسجيل الغريب (5000 كجم)', txt.slice(-300));
  // إمبارح
  await A.p.evaluate(() => [...document.querySelectorAll('.hv-sum-pill')].find(b => b.dataset.m === 'yesterday').click()); await sleep(400);
  const ty = await A.p.$eval('#harvest-summary', e => e.innerText.replace(/\s+/g, ' '));
  T.ok(/رومين.*100/.test(ty) && !/ريحان/.test(ty.split('كل صوبة')[0].replace(/ملخص الحصاد.*?اتحصد/, '')), 'فلتر إمبارح: رومين 100 بس', ty.slice(0, 260));
  // عدّاد الرئيسية: ملاحظة القطعة/الصندوق + تنبيه التسجيل الواحد
  await tab(A.p, 'overview').catch(() => {}); await sleep(900);
  const kpi = await A.p.$eval('#overview-kpis', e => e.innerText.replace(/\s+/g, ' ')).catch(() => '');
  T.ok(/مش محسوب بالكجم/.test(kpi) && /20 قطعة/.test(kpi) && /3 صندوق/.test(kpi), 'عدّاد الحصاد بيقول إيه مش محسوب (قطعة/صندوق)', kpi.slice(0, 300));
  T.ok(/تسجيل واحد = 5,000/.test(kpi), 'تنبيه: تسجيل واحد هو أغلب الرقم', kpi.slice(0, 400));
  T.eq(A.errs, [], 'مفيش أخطاء في الصفحة');
});
