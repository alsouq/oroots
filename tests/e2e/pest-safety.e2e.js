/* مخطط علاج الإصابة: بيحذّر من PHI مقابل الحصاد المتوقع، REI، أقصى عدد معاملات، والنحل والأعداء الحيوية (من خانات الملصق اللي المهندس بيدخلها في المخزن) */
const {run, baseSeed, dd} = require('./lib');

run('المكافحة: سلامة الملصق', async ({T, startServer, openPage, login, tab, sleep}) => {
  const now = Date.now();
  const inv = {id: 'i1', type: 'pesticide', name: 'فيرتميك 1.8%', activeIngredient: 'abamectin', targets: 'أكاروس عنكبوت', dose: '40 سم/100 لتر', quantity: 5, unit: 'لتر', phiDays: 10, reiHours: 12, maxApps: 2, beeRisk: 'toxic', beeWaitDays: 14, createdAt: now};
  const noLabel = {id: 'i2', type: 'pesticide', name: 'مبيد من غير بيانات', activeIngredient: 'spiromesifen', targets: 'أكاروس عنكبوت', quantity: 3, unit: 'لتر', createdAt: now};
  const S = await startServer(baseSeed({collections: {
    inventory: {i1: inv, i2: noLabel},
    pestlog: {p1: {id: 'p1', ts: dd(0) + 'T09:00', greenhouse: 'LG1', type: 'insect', problemName: 'أكاروس', severity: 'medium', createdAt: now}},
    bioReleases: {b1: {id: 'b1', greenhouse: 'LG1', beneficialName: 'فيتوسيولس', releaseDate: dd(-3), createdAt: now}},
    sprayPlan: {sp1: {id: 'sp1', product: 'فيرتميك 1.8%', date: dd(-20), halls: ['LG1'], done: true, createdAt: now}, sp2: {id: 'sp2', product: 'فيرتميك 1.8%', date: dd(-10), halls: ['LG1'], done: true, createdAt: now}}
  }, settings: {pipeMaps: {list: [{systemId: 'S1', totalPipes: 20, plantsPerPipe: 30, groups: [{crop: 'ريحان', start: 0, pipes: 20, plantDate: dd(-30), harvestDays: 35}]}]}}}));
  const A = await openPage(S, {viewport: {width: 1100, height: 900}}); await login(A.p, S, 'boss@farm.com');
  await tab(A.p, 'pests'); await sleep(800);
  await A.p.evaluate(() => { const b = document.querySelector('.pest-plan-btn'); if(b) b.click(); }); await sleep(900);
  const txt = await A.p.$eval('#tp-pop', e => e.innerText.replace(/\s+/g, ' ')).catch(() => '');
  T.ok(/PHI 10 يوم/.test(txt), 'تحذير PHI: الحصاد المتوقع قبل ما المدة تخلص', txt.slice(0, 400));
  T.ok(/ممنوع دخول العمال 12 ساعة/.test(txt), 'REI 12 ساعة');
  T.ok(/عدد المعاملات \(3\) أكتر من الحد في الملصق \(2/.test(txt) || /أكتر من الحد في الملصق/.test(txt), 'أقصى عدد معاملات: عملنا مرتين وده تالت', txt.slice(0, 400));
  T.ok(/سام على النحل الطنان والأعداء الحيوية/.test(txt), 'تنبيه النحل والأعداء الحيوية');
  T.ok(/اتطلقت أعداء حيوية \(فيتوسيولس\) من \d+ يوم/.test(txt), 'أعداء حيوية اتطلقت في فترة الانتظار والمنتج سام عليها');
  T.ok(/PHI مش مكتوبة/.test(txt), 'منتج من غير PHI: تنبيه إنها مش مكتوبة');
  T.eq(A.errs, [], 'مفيش أخطاء في الصفحة');
});
