/* اختبار محرك HydroBuddy: نفس مدخلات عيّنة HydroBuddy 1.98 (الملفات hb_*.csv الأصلية) ونفس المخرجات */
const assert = require('assert'), fs = require('fs'), path = require('path');
const E = require('../hb-engine.js');
const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/hb-sample.json'), 'utf8'));
const targets = {N_NO3:190, N_NH4:0, P:47, K:350, Mg:60, Ca:200, S:60, Fe:2, Mn:0.55, Zn:0.33, B:0.4, Cu:0.05, Si:0, Mo:0.05, Na:0, Cl:0};
const water = {N_NO3:0.5, N_NH4:0.01, P:0.0326, K:1.1, Mg:5.09, Ca:3.56, S:3.4, Fe:0.04, Mn:0.02, Zn:0.02, B:0, Cu:0.01, Si:0.01, Mo:0, Na:11.8, Cl:16.1};
const inp = {subs:fx.subs, solve:true, targets, water, volumeL:60, factor:125, ab:true, dof:'S', siMode:'Si', ec:'lmc', weightErr:0.01, volumeErr:0.1};
const r = E.hbCompute(inp);
assert(!r.error, JSON.stringify(r.error));
const exp = {'Dissolvine Zn15':15.709,'Dissolvine Mn13':31.055,'MKP(Mono Potassium Phosphate)':1271.573,'Yara KRISTA k (Plus)':2701.588,'YaraLia(CALCINIT) Cacium nitrate':8615.789,'IN Blancer':25.654,'Cuper Amin':3,'YaraVita(Rexolin Q32)':245,'Agrowmore':27.582,'YaraTera MAG':1765.716,'Sanhory (Magnesium sulfate)':2657.631,'YaraTera(KRISTA SOP)':3584.994};
fx.subs.forEach((s, i) => { if(exp[s.name] != null) assert(Math.abs(r.dispAmounts[i] - exp[s.name]) < 0.0015 || Math.abs(r.dispAmounts[i] - exp[s.name]) / exp[s.name] < 2e-6, s.name + ' ' + r.dispAmounts[i] + ' vs ' + exp[s.name]); });
const ppm = {N_NO3:190, N_NH4:17.885, P:47, K:350, Mg:60, Ca:200, S:152.151, Fe:2, Mn:0.55, Zn:0.33, B:0.4, Cu:0.05, Si:0.01, Mo:0.002, Na:11.8, Cl:16.1};
E.HB_EL.forEach((e, j) => assert.strictEqual(r.ppm[j], ppm[e.k], e.k + ' ' + r.ppm[j] + ' vs ' + ppm[e.k]));
// الأخطاء GE / IE زي hb_ppm_results.csv
const ge = {S:153.6, B:0.1, Mo:-96.6}, ie = {Zn:0.1, Cu:0.3};
E.HB_EL.forEach((e, j) => {
  assert.strictEqual(E.hbRound(r.ge[j], 1), ge[e.k] || 0, 'GE ' + e.k + ' ' + r.ge[j]);
  assert.strictEqual(E.hbRound(r.ie[j], 1), ie[e.k] || 0, 'IE ' + e.k + ' ' + r.ie[j]);
});
assert.strictEqual(r.ec, 2.446, 'EC ' + r.ec);
assert.strictEqual(r.totalCost, 1381.9, 'cost ' + r.totalCost);
// النسب hb_ratios.csv
const rat = {}; r.ratios.forEach(x => rat[x.label] = x.v);
assert.strictEqual(rat['N: P2O5: K2O'], '1: 0.52: 2.03'); assert.strictEqual(rat['N: K'], '1: 1.68');
assert.strictEqual(rat['N (NO3-): N (NH4+)'], '1: 0.09'); assert.strictEqual(rat['Ca: Mg'], '1: 0.3'); assert.strictEqual(rat['K: Ca'], '1: 0.57');
// تحليل A/B hb_stockanalysis.csv
const stA = {}, stB = {}; r.stock.A.forEach(x => stA[x.name] = x.v); r.stock.B.forEach(x => stB[x.name] = x.v);
const wantA = {'N (NO3-)':1.86101,'N (NH4+)':0.14216,P2O5:0,K2O:0,Mg:0,Ca:2.4555,S:0,Fe:0.0245,Mn:0,Zn:0,B:0,Cu:0,Si:0,Mo:0,Na:0,Cl:0};
const wantB = {'N (NO3-)':0.50774,'N (NH4+)':0.08127,P2O5:1.345,K2O:5.254,Mg:0.68638,Ca:0,S:1.85939,Fe:0,Mn:0.00663,Zn:0.00387,B:0.005,Cu:0.0005,Si:0,Mo:0.00002,Na:0,Cl:0};
// قيمتين (Mn, Zn في B) بتقع بالظبط على نص خانة التقريب (٠٫٠٠٦٦٢٥ / ٠٫٠٠٣٨٧٥) فبيتفرق آخر خانة حسب ضجيج الفاصلة العائمة
Object.keys(wantA).forEach(k => { assert(Math.abs(stA[k] - wantA[k]) < 1.01e-5, 'A ' + k + ' ' + stA[k]); assert(Math.abs(stB[k] - wantB[k]) < 1.01e-5, 'B ' + k + ' ' + stB[k]); });
// تحليل كل سماد hb_persubstance.csv (عيّنة)
const ps = r.perSub.filter(x => x.name === 'YaraLia(CALCINIT) Cacium nitrate' && x.element === 'Ca')[0];
assert.strictEqual(ps.ppm, 196.44);
assert.strictEqual(r.perSub.filter(x => x.name === 'Dissolvine Zn15' && x.element === 'Zn')[0].ppm, 0.31);
// وضع التحليل (أوزان معلومة) بيرجّع نفس النتيجة
const an = E.hbCompute(Object.assign({}, inp, {solve:false, subs:fx.subs.map((s, i) => Object.assign({}, s, {amount:r.amounts[i]}))}));
E.HB_EL.forEach((e, j) => assert.strictEqual(an.ppm[j], r.ppm[j]));
assert.strictEqual(an.ec, 2.446);
// SVD أقل-معيار على نظام ناقص التحديد: A x = b متحقق، وأقل معيار
const x = E.hbLeastSquares([[1, 1, 0], [0, 1, 1]], [2, 2]);
assert(Math.abs(x[0] + x[1] - 2) < 1e-12 && Math.abs(x[1] + x[2] - 2) < 1e-12);
assert(Math.abs(x[0] - 2/3) < 1e-9 && Math.abs(x[1] - 4/3) < 1e-9);

// ===== NNLS (Lawson-Hanson): لما الحل العادي يطلّع سالب، الحل الأمثل مع شرط عدم السلبية أحسن من قصّ السالب لصفر =====
const resid = (A, b, v) => Math.sqrt(b.reduce((sum, bi, i) => { const a = A[i].reduce((q, c, j) => q + c * v[j], 0); return sum + (a - bi) ** 2; }, 0));
{
  const A = [[1, 1], [1, 2], [1, 3]], b = [3, 2, 1], u = E.hbLeastSquares(A, b), n = E.hbNnls(A, b);
  assert(Math.abs(u[0] - 4) < 1e-9 && Math.abs(u[1] + 1) < 1e-9, 'الحل العادي فيه سالب');
  assert(Math.abs(n[0] - 2) < 1e-9 && Math.abs(n[1]) < 1e-12, 'NNLS: [2, 0]');
  assert(resid(A, b, n) < resid(A, b, u.map(v => Math.max(0, v))) - 1, 'NNLS أحسن من قصّ السالب');
  // أنظمة عشوائية: x ≥ 0، مش أسوأ من القصّ، وشروط KKT (الميل ≤ 0 للأصفار و= 0 للموجب)
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for(let t = 0; t < 60; t++){
    const m = 3 + Math.floor(rnd() * 5), nn = 2 + Math.floor(rnd() * 5), AA = [], bb = [];
    for(let i = 0; i < m; i++){ AA.push(Array.from({length: nn}, () => rnd() < 0.3 ? 0 : rnd() * 3)); bb.push(rnd() * 10 - 2); }
    const x = E.hbNnls(AA, bb), ls = E.hbLeastSquares(AA, bb);
    assert(x.every(v => v >= 0), 'كل الكميات ≥ 0');
    assert(resid(AA, bb, x) <= resid(AA, bb, ls.map(v => Math.max(0, v))) + 1e-7, 'مش أسوأ من قصّ السالب');
    const r = bb.map((bi, i) => bi - AA[i].reduce((q, c, j) => q + c * x[j], 0));
    for(let j = 0; j < nn; j++){ const w = AA.reduce((q, row, i) => q + row[j] * r[i], 0); assert(w < 1e-6, 'KKT: ميل موجب لسماد مش مستخدم'); if(x[j] > 1e-9) assert(Math.abs(w) < 1e-6, 'KKT: ميل مش صفر لسماد مستخدم'); }
  }
}
// في الخلطة: الأسمدة اللي سالبة بتتحسب بـ NNLS (مع تنبيه)، والكميات كلها ≥ 0، والخلطة العادية (من غير سالب) زي ما هي من غير تنبيه
assert(!r.warnings.some(w => w.code === 'nnls'), 'عيّنة HydroBuddy: من غير تنبيه NNLS');
{
  const subsN = [{name:'نترات كالسيوم', comp:{N_NO3:15.5, Ca:19}, purity:1, cost:0, conc:'A', fixed:0, amount:0}, {name:'نترات بوتاسيوم', comp:{N_NO3:13, K:38}, purity:1, cost:0, conc:'A', fixed:0, amount:0},
    {name:'كبريتات ماغنسيوم', comp:{Mg:9.86, S:13}, purity:1, cost:0, conc:'B', fixed:0, amount:0}, {name:'MKP', comp:{P:22.7, K:28.2}, purity:1, cost:0, conc:'B', fixed:0, amount:0}];
  const run = (tg, w) => E.hbCompute({subs:subsN, solve:true, targets:tg, water:w, volumeL:100, factor:1, ab:false, dof:'S', siMode:'Si', ec:'lmc'});
  // ماية فيها كالسيوم أكتر من الهدف، فالحل العادي بيطلّع نترات الكالسيوم سالبة
  const rn = run({N_NO3:150, K:200, Ca:60, Mg:40, P:30}, {Ca:140, K:5, Mg:10});
  assert(!rn.error, JSON.stringify(rn.error));
  assert(rn.amounts.every(a => a >= 0), 'كل الكميات ≥ 0');
  assert(rn.warnings.some(w => w.code === 'nnls'), 'تنبيه إن الحل اتحسب بـ NNLS');
}
// مياه المصدر محققة الهدف أصلًا: مفيش سماد فيه الفوسفور ومش مشكلة (قبل كده: noSource)
{
  const subsK = [{name:'نترات كالسيوم', comp:{N_NO3:15.5, Ca:19}, purity:1, cost:0, conc:'', fixed:0, amount:0}, {name:'نترات بوتاسيوم', comp:{N_NO3:13, K:38}, purity:1, cost:0, conc:'', fixed:0, amount:0}];
  const base2 = {subs:subsK, solve:true, volumeL:100, factor:1, ab:false, dof:'S', siMode:'Si', ec:'lmc'};
  const ok2 = E.hbCompute(Object.assign({targets:{N_NO3:150, K:200, Ca:120, P:10}, water:{P:10, K:5}}, base2));
  assert(!ok2.error, 'الماية محققة الفوسفور: ' + JSON.stringify(ok2.error));
  assert.strictEqual(ok2.ppm[2], 10, 'الفوسفور من الماية بس = 10');
  const bad2 = E.hbCompute(Object.assign({targets:{N_NO3:150, K:200, Ca:120, P:10}, water:{P:2, K:5}}, base2));
  assert.deepStrictEqual(bad2.error, {code:'noSource', element:'P'}, 'عجز حقيقي في الفوسفور ومفيش مصدر: لسه خطأ');
}

// EC: الكلوريد والبيكربونات (خيار extraIons). من غير الخيار = مطابق لـ HydroBuddy بالظبط (2.446)، ومعاه الـEC أعلى بقدر موصّلية الكلوريد والبيكربونات
{
  const base2 = Object.assign({}, inp, {extraIons:false}), withCl = Object.assign({}, inp, {extraIons:true, hco3:0}), withH = Object.assign({}, inp, {extraIons:true, hco3:200});
  assert.strictEqual(E.hbCompute(base2).ec, 2.446, 'من غير extraIons: زي HydroBuddy');
  const e1 = E.hbCompute(withCl).ec, e2 = E.hbCompute(withH).ec;
  assert(e1 > 2.446 && e1 - 2.446 < 0.06, 'الكلوريد (16 ppm) بيزوّد EC شوية: ' + e1);
  assert(e2 - e1 > 0.08 && e2 - e1 < 0.2, '200 ppm بيكربونات بتزوّد EC حوالي 0.1: ' + (e2 - e1));
  const hiCl = E.hbCompute(Object.assign({}, inp, {extraIons:true, water:Object.assign({}, water, {Cl:250})})).ec - E.hbCompute(Object.assign({}, inp, {water:Object.assign({}, water, {Cl:250})})).ec;
  assert(hiCl > 0.3 && hiCl < 0.6, 'كلوريد 250 ppm: الفرق عن مرجع HydroBuddy حوالي 0.4–0.5 dS/m: ' + hiCl);
}
// تطابق النسخة المضمّنة في index.html
const eng = fs.readFileSync(path.join(__dirname, '../hb-engine.js'), 'utf8'), idx = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const blk = s => s.slice(s.indexOf('/*HB-BEGIN*/'), s.indexOf('/*HB-END*/') + 10);
assert.strictEqual(blk(idx), blk(eng), 'نسخة المحرك في index.html مختلفة عن hb-engine.js');
const dat = fs.readFileSync(path.join(__dirname, '../hb-data.js'), 'utf8');
const blk2 = s => s.slice(s.indexOf('/*HBDATA-BEGIN*/'), s.indexOf('/*HBDATA-END*/') + 14);
assert.strictEqual(blk2(idx), blk2(dat), 'بيانات HydroBuddy في index.html مختلفة عن hb-data.js');
console.log('hb-engine OK');
