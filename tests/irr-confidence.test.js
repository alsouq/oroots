/* ثقة تقدير الري (ET₀): بنسحب irrConfidence من index.html ونجرّبها على ملفات قراءات مختلفة. */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = src.match(/function irrConfidence\(prof, ?e, ?a\)\{[\s\S]*?\n  \}\n/);
assert(m, 'irrConfidence مش موجودة في index.html');
const irrConfidence = new Function(m[0] + '; return irrConfidence;')();
const hrs = (n) => Array.from({length: 24}, (_, i) => ({src: i < n ? 'today' : 'yest'}));

// أحسن حالة: قراءات كفاية + إشعاع من طقس برّه + سرعة هواء مكتوبة + Kc مكتوب
let r = irrConfidence({hours: hrs(12), nToday: 8, noRad: false, outdoor: true, tauFrom: 'today', tauN: 6}, {}, {wind: '1.2', kc: '0.9'});
assert.strictEqual(r.level, 'high', 'كل المدخلات كويسة = عالي'); assert.strictEqual(r.bad.length, 0);

// متوسط: Kc من الجدول العام بس الباقي كويس
r = irrConfidence({hours: hrs(12), nToday: 8, noRad: false, outdoor: true, tauFrom: 'today', tauN: 6}, {}, {wind: '1.2', kc: ''});
assert.strictEqual(r.level, 'mid', 'أي عنصر ناقص = متوسط'); assert(r.bad.some(x => /Kc/.test(x)), 'سبب Kc ظاهر');

// منخفض: مفيش قراءات النهارده ومفيش لوكس
r = irrConfidence({hours: hrs(0), nToday: 0, noRad: true, outdoor: false, tauFrom: null, tauN: 0}, {}, {kc: ''});
assert.strictEqual(r.level, 'low', 'مفيش قراءات ولا لوكس = منخفض');
assert(r.bad.some(x => /مفيش قراءات إضاءة/.test(x)) && r.bad.some(x => /مفيش قراءات النهارده/.test(x)), 'الأسباب واضحة', r.bad);

// متوسط: قراءات قليلة + إشعاع من شكل الشمس
r = irrConfidence({hours: hrs(3), nToday: 2, noRad: false, outdoor: false, tauFrom: null, tauN: 0}, {}, {kc: '0.9'});
assert.strictEqual(r.level, 'mid');
console.log('irr-confidence OK');
