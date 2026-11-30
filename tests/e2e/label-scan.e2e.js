/* صوّر الملصق: الصور بتروح للسيرفر (مزوّد وهمي بواجهة OpenAI) ← JSON بالبيانات المكتوبة ← الفورم بيتملا (PHI/REI/النحل/الشركة...) وانت بتراجع وتحفظ.
   البيانات الوهمية مأخوذة من ملصق حقيقي (Proxy Ace 31% DC — ستاركيم). */
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const {run, baseSeed} = require('./lib');
const LABEL = {name: 'Proxy Ace 31% DC', nameAr: 'بروكسي اسي 31% مركز قابل للانتشار في الماء', formulation: 'DC', type: 'insecticide',
  activeIngredients: [{name: 'اسيتامبريد (acetamiprid)', concentration: '18.6% (وزن/حجم)'}, {name: 'بيريبروكسيفين (pyriproxyfen)', concentration: '12.4% (وزن/حجم)'}],
  company: 'ستاركيم (Starchem)', racGroup: '4A + 7C', registrationNo: '5517', packSize: '500 سم3', productionDate: '06/2026', batchNo: 'XN030626/E', shelfLifeMonths: 36,
  uses: [{crops: ['الطماطم'], target: 'الذبابة البيضاء', dose: '50 سم3/100 لتر ماء', notes: null}, {crops: ['البطاطا'], target: 'الذبابة البيضاء', dose: '50 سم3/100 لتر ماء', notes: null},
    {crops: ['البامية'], target: 'الجاسيد', dose: '50 سم3/100 لتر ماء', notes: null}, {crops: ['السبانخ'], target: 'المن', dose: '50 سم3/100 لتر ماء', notes: null}],
  phi: [{crops: ['الطماطم', 'البطاطا', 'البامية'], days: 10}, {crops: ['السبانخ'], days: 7}], rei: [{crops: ['الطماطم', 'البطاطا', 'البامية', 'السبانخ'], hours: 12}], maxApplications: null,
  beeWarning: 'يجب مراعاة تجنب رش المبيد خلال فترة نشاط النحل أثناء فترة التزهير', otherWarnings: ['مادة سامة'], storage: 'لا يزيد عن 35 م°', confidence: {overall: 'high', unclear: ['أقصى عدد معاملات']}};

run('المخزن: صوّر الملصق', async ({T, startServer, openPage, login, tab, sleep}) => {
  const got = [];
  const fake = http.createServer((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => {
    got.push(JSON.parse(b || '{}'));
    res.writeHead(200, {'Content-Type': 'application/json'}); res.end(JSON.stringify({model: 'fake-vision', choices: [{message: {content: '```json\n' + JSON.stringify(LABEL) + '\n```'}, finish_reason: 'stop'}]}));
  }); });
  await new Promise(r => fake.listen(0, '127.0.0.1', r));
  const S = await startServer(baseSeed({}));
  try{
    const A = await openPage(S, {viewport: {width: 1100, height: 1000}}); await login(A.p, S, 'boss@farm.com'); const a = A.p;
    await a.evaluate((u) => firebase.__api('POST', '/ai/config', {providers: {local: {baseUrl: u, model: 'fake-vision'}}}), 'http://127.0.0.1:' + fake.address().port + '/v1');
    const png = await a.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; const x = c.getContext('2d'); x.fillStyle = '#ddc'; x.fillRect(0, 0, 600, 400); x.fillStyle = '#000'; x.fillText('label', 20, 40); return c.toDataURL('image/png'); });
    const f = path.join(os.tmpdir(), 'oroots-label-test.png'); fs.writeFileSync(f, Buffer.from(png.split(',')[1], 'base64'));
    // مزوّد افتراضي نصّي بس (بيرفض الصور) + مزوّد رؤية مخصوص للملصقات: القراءة لازم تروح للمزوّد التاني
    const text = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => { r.writeHead(400, {'Content-Type': 'application/json'}); r.end(JSON.stringify({error: {message: 'Multimodal data provided, but model does not support multimodal requests.'}})); }); });
    await new Promise(r => text.listen(0, '127.0.0.1', r));
    await a.evaluate((u) => firebase.__api('POST', '/ai/config', {default: 'custom', providers: {custom: {baseUrl: u, model: 'text-only', label: 'نصي'}}}), 'http://127.0.0.1:' + text.address().port + '/v1');
    const r1 = await a.evaluate((img) => firebase.__api('POST', '/ai/label', {images: [img]}), png);
    T.ok(r1.ok === false && r1.error === 'no-vision', 'نموذج نصّي: رسالة «مش بيقرا الصور»', r1);
    const t1 = await a.evaluate(() => firebase.__api('POST', '/ai/test', {provider: 'custom'}));
    T.ok(t1.ok === false && /multimodal/i.test(t1.detail || ''), 'زرار الاختبار بيرجّع رد المزوّد الأصلي (للتشخيص)', t1);
    const kk = await a.evaluate((u) => firebase.__api('POST', '/ai/config', {providers: {custom: {baseUrl: u, model: 'm', apiKey: 'AQ.abcdefghijklmnop'}}}).then(() => firebase.__api('POST', '/ai/test', {provider: 'custom'})), 'http://127.0.0.1:1/v1');
    T.ok(!/abcdefghijklmnop/.test(JSON.stringify(kk)), 'المفتاح مش بيتسرّب في رسالة الخطأ');
    await a.evaluate(() => firebase.__api('POST', '/ai/config', {labelProvider: 'local'}));
    text.close();
    // Gemini بالواجهة الأصلية (عنوان ينتهي بـ /v1beta/openai): مفتاح AQ. بيتبعت في x-goog-api-key والصورة inline_data
    const gem = []; const gsrv = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => { gem.push({url: q.url, key: q.headers['x-goog-api-key'], auth: q.headers.authorization || '', body: JSON.parse(b || '{}')});
      r.writeHead(200, {'Content-Type': 'application/json'}); r.end(JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(LABEL)}]}, finishReason: 'STOP'}], modelVersion: 'gemini-2.5-flash', usageMetadata: {promptTokenCount: 10, candidatesTokenCount: 5}})); }); });
    await new Promise(r => gsrv.listen(0, '127.0.0.1', r));
    await a.evaluate((u) => firebase.__api('POST', '/ai/config', {labelProvider: 'custom', providers: {custom: {baseUrl: u, model: 'gemini-2.5-flash', label: 'Gemini', apiKey: 'AQ.fake-key'}}}), 'http://127.0.0.1:' + gsrv.address().port + '/v1beta/openai');
    const r2 = await a.evaluate((img) => firebase.__api('POST', '/ai/label', {images: [img]}), png);
    T.ok(r2.ok && r2.data && r2.data.racGroup === '4A + 7C', 'Gemini الأصلي: القراءة نجحت', r2);
    T.ok(gem.length === 1 && /\/v1beta\/models\/gemini-2\.5-flash:generateContent$/.test(gem[0].url), 'عنوان generateContent الصح', gem[0] && gem[0].url);
    T.ok(gem[0].key === 'AQ.fake-key' && gem[0].auth === '', 'المفتاح في x-goog-api-key (مش Bearer)');
    T.ok(gem[0].body.contents[0].parts.some(p => p.inline_data && p.inline_data.mime_type === 'image/png') && gem[0].body.generationConfig.responseMimeType === 'application/json', 'الصورة inline_data + JSON');
    const t2 = await a.evaluate(() => firebase.__api('POST', '/ai/test', {provider: 'custom'}));
    // ضغط مؤقت (503): نفس الطلب بيتعاد لوحده ويعدّي
    let n503 = 0; const busy = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => { n503++;
      if(n503 < 3){ r.writeHead(503, {'Content-Type': 'application/json'}); return r.end(JSON.stringify({error: {message: 'This model is currently experiencing high demand.', status: 'UNAVAILABLE'}})); }
      r.writeHead(200, {'Content-Type': 'application/json'}); r.end(JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(LABEL)}]}, finishReason: 'STOP'}]})); }); });
    await new Promise(r => busy.listen(0, '127.0.0.1', r));
    await a.evaluate((u) => firebase.__api('POST', '/ai/config', {providers: {custom: {baseUrl: u}}}), 'http://127.0.0.1:' + busy.address().port + '/v1beta/openai');
    const t3 = await a.evaluate((img) => firebase.__api('POST', '/ai/label', {images: [img]}, {timeoutMs: 6 * 60 * 1000}), png);
    T.ok(t3.ok && n503 === 3, '503 مرتين ثم نجاح: إعادة المحاولة التلقائية في قراءة الملصق', {ok: t3.ok, n503});
    n503 = 0; const t3b = await a.evaluate(() => firebase.__api('POST', '/ai/test', {provider: 'custom'}));
    T.ok(t3b.ok === false && t3b.error === 'overloaded' && n503 === 1, 'زرار «اختبار»: محاولة واحدة وفشل سريع بدل ما يعلّق', {t3b, n503}); busy.close();
    // قايمة موديلات: الأول عليه ضغط دايم (503) والتاني متاح ← بيكمّل على التاني
    const seen = []; const fb = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => { seen.push(q.url);
      if(/gemini-busy/.test(q.url)){ r.writeHead(503, {'Content-Type': 'application/json'}); return r.end(JSON.stringify({error: {message: 'high demand'}})); }
      r.writeHead(200, {'Content-Type': 'application/json'}); r.end(JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(LABEL)}]}, finishReason: 'STOP'}]})); }); });
    await new Promise(r => fb.listen(0, '127.0.0.1', r));
    await a.evaluate((u) => firebase.__api('POST', '/ai/config', {providers: {custom: {baseUrl: u, model: 'gemini-busy, gemini-ok'}}}), 'http://127.0.0.1:' + fb.address().port + '/v1beta/openai');
    const t5 = await a.evaluate((img) => firebase.__api('POST', '/ai/label', {images: [img]}, {timeoutMs: 6 * 60 * 1000}), png);
    T.ok(t5.ok && seen.some(u => /gemini-ok/.test(u)), 'قايمة موديلات: الأول مشغول فاتجرّب التاني ونجح', {t5: t5.ok, seen}); fb.close();
    // مزوّد بطيء (22 ثانية: أطول من مهلة 20 ثانية القديمة للمتصفح): قراءة الملصق من الواجهة لازم تكمّل مش تقول «network»
    const slow = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => setTimeout(() => { r.writeHead(200, {'Content-Type': 'application/json'}); r.end(JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(LABEL)}]}, finishReason: 'STOP'}]})); }, 22000)); });
    await new Promise(r => slow.listen(0, '127.0.0.1', r));
    await a.evaluate((u) => firebase.__api('POST', '/ai/config', {providers: {custom: {baseUrl: u}}}), 'http://127.0.0.1:' + slow.address().port + '/v1beta/openai');
    const t4 = await a.evaluate((img) => firebase.__api('POST', '/ai/label', {images: [img]}, {timeoutMs: 6 * 60 * 1000}).then(r => r, e => ({fail: e.code + ':' + e.message})), png);
    T.ok(t4.ok === true, 'مزوّد بطيء (22ث): القراءة بتكمّل ومفيش «network»', t4); slow.close();
    T.ok(t2.ok, 'زرار «اختبار» شغّال على Gemini', t2); gsrv.close();
    await a.evaluate(() => firebase.__api('POST', '/ai/config', {labelProvider: 'local'}));
    await tab(a, 'inventory'); await sleep(800);
    await a.evaluate(() => document.getElementById('btn-new-inventory').click()); await sleep(500);
    await a.setInputFiles('#inv-label-file', [f]); await sleep(2500);
    const v = id => a.$eval('#' + id, e => e.value);
    T.eq(got.length, 1, 'طلب واحد للمزوّد');
    const parts = got[0].messages[1].content;
    T.ok(Array.isArray(parts) && parts.some(p => p.type === 'image_url' && /^data:image\/jpeg;base64,/.test(p.image_url.url)), 'الصورة اتبعتت للمزوّد (base64)');
    T.eq(await v('inv-type'), 'pesticide', 'النوع مبيد');
    T.ok(/Proxy Ace/.test(await v('inv-name')) && /بروكسي/.test(await v('inv-name')), 'الاسم', await v('inv-name'));
    T.ok(/acetamiprid 18\.6|18\.6/.test(await v('inv-active')) && /pyriproxyfen/.test(await v('inv-active')), 'المادة الفعالة بتركيزها', await v('inv-active'));
    T.eq(await v('inv-company'), 'ستاركيم (Starchem)', 'الشركة');
    T.eq(await v('inv-rac'), '4A + 7C', 'مجموعة المقاومة');
    T.eq(await v('inv-regno'), '5517', 'رقم التسجيل');
    T.ok(/الذبابة البيضاء/.test(await v('inv-targets')) && /الجاسيد/.test(await v('inv-targets')) && /المن/.test(await v('inv-targets')), 'الآفات المستهدفة', await v('inv-targets'));
    T.eq(await v('inv-dose'), '50 سم3/100 لتر ماء', 'الجرعة زي ما هي مكتوبة');
    T.eq(await v('inv-phi'), '10', 'PHI = الأطول (10 أيام) للأمان');
    T.eq(await v('inv-rei'), '12', 'REI 12 ساعة');
    T.eq(await v('inv-maxapps'), '', 'أقصى عدد معاملات فاضي (مش مكتوب على الملصق)');
    T.eq(await v('inv-bee'), 'toxic', 'تحذير النحل ← سام');
    const note = await v('inv-note');
    T.ok(/السبانخ 7 يوم/.test(note), 'ملاحظة PHI لكل محصول (السبانخ 7)', note);
    const out = await a.$eval('#inv-label-out', e => e.innerText + '||' + e.innerHTML.slice(0, 120));
    T.ok(/راجع كل خانة/.test(out) && /مش واضح/.test(out), 'تنبيه المراجعة + الحقول الغير واضحة', out);
    T.ok(!/registrationNo|activeIngredients/.test(out), 'أسماء الحقول الغير واضحة بالعربي مش بالإنجليزي', out);
    await a.click('#inventory-form button[type="submit"]'); await sleep(1200);
    const saved = ((await S.api('boss@farm.com', '/api/db/query', {coll: 'inventory'})).j.docs || []).map(d => d.data);
    const it = saved.find(x => /Proxy/.test(x.name || ''));
    T.ok(it && it.phiDays === 10 && it.reiHours === 12 && it.beeRisk === 'toxic' && it.company && it.racGroup === '4A + 7C', 'اتحفظ بالحقول الجديدة', it);
    // عدّاد وقت + إلغاء: مزوّد بطيء (8 ثواني) من الواجهة
    const slow2 = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => setTimeout(() => { try{ ok2(r); }catch(e){} }, 8000)); });
    const ok2 = (r) => { r.writeHead(200, {'Content-Type': 'application/json'}); r.end(JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(LABEL)}]}, finishReason: 'STOP'}]})); };
    await new Promise(r => slow2.listen(0, '127.0.0.1', r));
    await a.evaluate((u) => firebase.__api('POST', '/ai/config', {labelProvider: 'custom', providers: {custom: {baseUrl: u, model: 'gemini-x'}}}), 'http://127.0.0.1:' + slow2.address().port + '/v1beta/openai');
    await tab(a, 'inventory'); await sleep(500);
    await a.evaluate(() => document.getElementById('btn-new-inventory').click()); await sleep(400);
    await a.setInputFiles('#inv-label-file', [f]); await sleep(2500);
    const prog = await a.$eval('#inv-label-out', e => e.innerText);
    T.ok(/\d+ ثانية/.test(prog) && /إلغاء/.test(prog), 'عدّاد الوقت وزرار الإلغاء ظاهرين أثناء القراءة', prog);
    await a.evaluate(() => document.getElementById('inv-label-cancel').click()); await sleep(300);
    T.ok(/اتلغت/.test(await a.$eval('#inv-label-out', e => e.innerText)), 'الإلغاء بيوقف العرض');
    await sleep(7000); T.eq(await a.$eval('#inv-name', e => e.value), '', 'نتيجة القراءة بعد الإلغاء ما بتملاش الفورم'); slow2.close();
    // ===== بحث النت (Gemini + بحث جوجل): بيملا الفاضي بس، ويعلّم اللي جه من النت، ومعاه مصادر =====
    const web = []; const wsrv = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => { web.push(JSON.parse(b || '{}'));
      r.writeHead(200, {'Content-Type': 'application/json'}); r.end(JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify({registrationNo: '5517', uses: [{crops: ['الطماطم'], target: 'الذبابة البيضاء', dose: '50 سم3/100 لتر', source: 'https://example.org/a'}], phi: [{crops: ['الطماطم'], days: 7, source: 'https://example.org/a'}], rei: [{crops: ['الطماطم'], hours: 24}], maxApplications: 2, beeInfo: 'سام على النحل', notes: 'من موقع شركة', matchedProduct: 'Proxy Ace 31% DC'})}]}, finishReason: 'STOP', groundingMetadata: {groundingChunks: [{web: {uri: 'https://example.org/a', title: 'موقع الشركة'}}, {web: {uri: 'javascript:alert(1)', title: 'bad'}}]}}]})); }); });
    await new Promise(r => wsrv.listen(0, '127.0.0.1', r));
    await a.evaluate((u) => firebase.__api('POST', '/ai/config', {labelProvider: 'custom', providers: {custom: {baseUrl: u, model: 'gemini-x'}}}), 'http://127.0.0.1:' + wsrv.address().port + '/v1beta/openai');
    await tab(a, 'inventory'); await sleep(500);
    await a.evaluate(() => document.getElementById('btn-new-inventory').click()); await sleep(400);
    await a.fill('#inv-name', 'Proxy Ace 31% DC'); await a.fill('#inv-active', 'Acetamiprid + Pyriproxyfen'); await a.selectOption('#inv-type', 'pesticide');
    await a.fill('#inv-phi', '10');   // قيمة جاية من الملصق: لازم النت ما يغيّرهاش
    await a.evaluate(() => document.getElementById('inv-web-btn').click()); await sleep(2500);
    const v2 = id => a.$eval('#' + id, e => e.value);
    T.ok(web.length === 1 && web[0].tools && web[0].tools[0].google_search, 'الطلب فيه أداة بحث جوجل');
    T.eq(await v2('inv-phi'), '10', 'PHI اللي من الملصق ما اتغيّرش (النت بيملا الفاضي بس)');
    T.eq(await v2('inv-regno'), '5517', 'رقم التسجيل اتملا من النت');
    T.ok(/الذبابة البيضاء/.test(await v2('inv-targets')) && (await v2('inv-dose')) === '50 سم3/100 لتر', 'الآفات والجرعة اتملت');
    T.eq(await v2('inv-rei'), '24', 'REI من النت');
    T.ok(await a.$eval('#inv-regno', e => /orange|tank|rgb/.test(e.style.outline) || e.style.outline !== ''), 'الخانة اللي من النت متعلّمة');
    T.ok(!await a.$eval('#inv-phi', e => e.style.outline), 'الخانة اللي من الملصق مش متعلّمة');
    const wo = await a.$eval('#inv-web-out', e => e.innerText + '||' + [...e.querySelectorAll('a')].map(x => x.getAttribute('href')).join(','));
    T.ok(/مش من الملصق/.test(wo) && /موقع الشركة/.test(wo) && /https:\/\/example\.org\/a/.test(wo) && !/javascript:/.test(wo), 'المصادر روابط http(s) بس وتحذير إنها مش من الملصق', wo);
    wsrv.close();
    // مزوّد مش Gemini: رسالة واضحة
    await a.evaluate(() => firebase.__api('POST', '/ai/config', {labelProvider: 'local', providers: {custom: {baseUrl: 'http://127.0.0.1:9/v1', model: 'x'}}}));
    const ns = await a.evaluate(() => firebase.__api('POST', '/ai/lookup', {name: 'x'}));
    T.ok(ns.ok === false && ns.error === 'no-search', 'من غير Gemini: no-search', ns);
    T.eq(A.errs, [], 'مفيش أخطاء في الصفحة');
  } finally { fake.close(); }
});
