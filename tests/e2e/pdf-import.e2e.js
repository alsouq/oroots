/* استيراد طلبات من PDF: pdf.js بيتحمّل من vendor/ والنص بيتقرا ويتحلّل لطلبات. */
const {run, baseSeed} = require('./lib');
const path = require('path');
run('الجودة: استيراد طلبات من PDF', async ({T, startServer, openPage, login, tab, sleep}) => {
  const S = await startServer(baseSeed({}));
  const A = await openPage(S, {viewport: {width: 1100, height: 900}}); await login(A.p, S, 'boss@farm.com');
  await tab(A.p, 'quality'); await sleep(800);
  await A.p.evaluate(() => { var d = document.getElementById('q-imp-det'); if(d) d.open = true; });
  await A.p.setInputFiles('#q-imp-file', process.env.PDF_SAMPLE || path.join(__dirname, 'fixtures', 'order-invoice.pdf'));
  await A.p.waitForFunction(() => !/بقرا ملف/.test((document.getElementById('q-imp-det') || {}).innerText || ''), null, {timeout: 20000});
  await sleep(500);
  const txt = await A.p.$eval('#q-imp-det', e => e.innerText);
  console.log(txt.slice(0, 600));
  T.ok(!/مش مدعوم/.test(txt), 'PDF بقى مدعوم');
  T.ok(/Aurora Restaurant/.test(txt), 'اسم العميل اتقرا من الـ PDF', txt.slice(0, 300));
  T.ok(/باتافيا خضراء|سلق أحمر|6223000123456/.test(txt), 'الأصناف اتقرت', txt.slice(0, 300));
  T.eq(A.errs, [], 'مفيش أخطاء في الصفحة');
});
