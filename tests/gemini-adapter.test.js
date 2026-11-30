/* Gemini (الواجهة الأصلية): مهلة لكل محاولة (اتصال معلّق ما يوقّفش للأبد)، إعادة المحاولة عند 503، وقايمة موديلات. */
'use strict';
const assert = require('assert'), http = require('http');
const G = require('../server/ai/gemini');
const listen = (h) => new Promise(r => { const s = http.createServer(h); s.listen(0, '127.0.0.1', () => r(s)); });
const url = (s) => 'http://127.0.0.1:' + s.address().port + '/v1beta/openai';
const ok = (r, t) => { r.writeHead(200, {'Content-Type': 'application/json'}); r.end(JSON.stringify({candidates: [{content: {parts: [{text: t}]}, finishReason: 'STOP'}]})); };
(async () => {
  // 1) سيرفر معلّق: لازم يفشل بـ timeout سريع (مش يستنى 30 دقيقة)
  const hang = await listen(() => {});
  const t0 = Date.now();
  await assert.rejects(G.generate({baseUrl: url(hang), model: 'm', apiKey: 'k', system: 's', user: 'u', timeoutMs: 400, fast: true}), e => e.code === 'timeout' && /ثانية/.test(e.message));
  assert(Date.now() - t0 < 3000, 'المهلة اشتغلت بسرعة');
  hang.close(); hang.closeAllConnections && hang.closeAllConnections();
  // 2) 503 مرتين ثم نجاح (وضع عادي) / وضع fast من غير إعادة
  let n = 0; const busy = await listen((q, r) => { n++; q.resume(); q.on('end', () => n < 3 ? (r.writeHead(503, {'Content-Type': 'application/json'}), r.end('{"error":{"message":"high demand"}}')) : ok(r, 'OK')); });
  const r1 = await G.generate({baseUrl: url(busy), model: 'm', apiKey: 'k', system: 's', user: 'u', retryMs: 10});
  assert.strictEqual(r1.text, 'OK'); assert.strictEqual(n, 3);
  n = 0; await assert.rejects(G.generate({baseUrl: url(busy), model: 'm', apiKey: 'k', system: 's', user: 'u', fast: true}), e => e.code === 'overloaded'); assert.strictEqual(n, 1, 'fast: محاولة واحدة');
  busy.close();
  // 3) اتصال مرفوض: رسالة فيها سبب الشبكة
  const dead = await listen(() => {}); const deadUrl = url(dead); await new Promise(r => dead.close(r));
  await assert.rejects(G.generate({baseUrl: deadUrl, model: 'm', apiKey: 'k', system: 's', user: 'u', fast: true}), e => e.code === 'network' && /ECONNREFUSED/.test(e.message));
  // 4) قايمة موديلات
  const seen = []; const fb = await listen((q, r) => { seen.push(q.url); q.resume(); q.on('end', () => /busy/.test(q.url) ? (r.writeHead(503), r.end('{}')) : ok(r, 'FB')); });
  const r4 = await G.generate({baseUrl: url(fb), model: 'busy-1, good-2', apiKey: 'k', system: 's', user: 'u', fast: true});
  assert.strictEqual(r4.text, 'FB'); assert(/busy-1/.test(seen[0]) && /good-2/.test(seen[1]));
  fb.close();
  // 5) حد الاستخدام (429 quota): بنجرّب الموديل اللي بعده، ولو الكل quota الرسالة code=quota
  const qs = []; const qsrv = await listen((q, r) => { qs.push(q.url); q.resume(); q.on('end', () => /free-1/.test(q.url) ? (r.writeHead(429, {'Content-Type': 'application/json'}), r.end(JSON.stringify({error: {message: 'You exceeded your current quota, please check your plan and billing details.', status: 'RESOURCE_EXHAUSTED'}}))) : ok(r, 'Q')); });
  const r5 = await G.generate({baseUrl: url(qsrv), model: 'free-1, free-2', apiKey: 'k', system: 's', user: 'u', fast: true});
  assert.strictEqual(r5.text, 'Q'); assert(/free-1/.test(qs[0]) && /free-2/.test(qs[1]));
  await assert.rejects(G.generate({baseUrl: url(qsrv), model: 'free-1', apiKey: 'k', system: 's', user: 'u', fast: true}), e => e.code === 'quota');
  qsrv.close();
  // 6) حد «في الدقيقة»: RetryInfo قصيرة (1 ث) ← بنستنى ونعيد ونعدّي. حد «في اليوم» ← من غير انتظار
  let m = 0; const rl = await listen((q, r) => { q.resume(); q.on('end', () => { m++; if(m === 1){ r.writeHead(429, {'Content-Type': 'application/json'}); return r.end(JSON.stringify({error: {message: 'quota', status: 'RESOURCE_EXHAUSTED', details: [{'@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '1s'}]}})); } ok(r, 'RL'); }); });
  const t6 = Date.now(); const r6 = await G.generate({baseUrl: url(rl), model: 'm', apiKey: 'k', system: 's', user: 'u'});
  assert.strictEqual(r6.text, 'RL'); assert(Date.now() - t6 >= 1000 && m === 2); rl.close();
  let dcount = 0; const dl = await listen((q, r) => { q.resume(); q.on('end', () => { dcount++; r.writeHead(429, {'Content-Type': 'application/json'}); r.end(JSON.stringify({error: {message: 'Quota exceeded for metric ...PerDay... limit: 0', status: 'RESOURCE_EXHAUSTED', details: [{'@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '5s'}]}})); }); });
  await assert.rejects(G.generate({baseUrl: url(dl), model: 'm', apiKey: 'k', system: 's', user: 'u'}), e => e.code === 'quota'); assert.strictEqual(dcount, 1, 'حد يومي: من غير إعادة'); dl.close();
  // 7) موديل معلّق (مفيش رد): بعد المهلة بنجرّب اللي بعده بدل ما نفشل
  const hh = await listen((q, r) => { q.resume(); q.on('end', () => { if(/hang-1/.test(q.url)) return; ok(r, 'HG'); }); });
  const r7 = await G.generate({baseUrl: url(hh), model: 'hang-1, fine-2', apiKey: 'k', system: 's', user: 'u', timeoutMs: 400, fast: true});
  assert.strictEqual(r7.text, 'HG'); hh.close(); hh.closeAllConnections && hh.closeAllConnections();
  console.log('gemini-adapter OK');
})().catch(e => { console.error(e); process.exit(1); });
