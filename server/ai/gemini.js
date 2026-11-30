/* O'Roots — المحلّل الذكي: Gemini بواجهة Google الأصلية (generateContent) — بتقبل المفاتيح الجديدة (AQ.…) والقديمة (AIza…)
   بالهيدر x-goog-api-key. بيتفعّل لوحده لما عنوان المزوّد ينتهي بـ /v1beta/openai (يعني حد حاط عنوان Gemini المتوافق مع OpenAI). */
'use strict';

/* اسم الموديل ممكن يكون قايمة مفصولة بفواصل (gemini-3.5-flash, gemini-flash-latest, gemini-3.1-flash-lite):
   لو الأول عليه ضغط (503/500) أو مش متاح (404) بنجرّب اللي بعده. */
async function generate(o){
  const models = String(o.model || '').split(',').map(x => x.trim()).filter(Boolean);
  let last = null;
  for(let i = 0; i < models.length; i++){
    try{ return await generateOne(Object.assign({}, o, {model: models[i], timeoutMs: o.timeoutMs || (models.length > 1 ? 75 * 1000 : 3 * 60 * 1000)})); }   // قايمة موديلات: مهلة أقصر لكل موديل عشان المعلّق ما يعطّلش اللي بعده
    catch(e){
      last = e;
      if(!(e.code === 'overloaded' || e.code === 'model' || e.code === 'quota' || e.code === 'rate' || e.code === 'timeout' || (o.search && e.code === 'bad-request')) || i === models.length - 1) throw e;
    }
  }
  throw last || Object.assign(new Error('model'), {code: 'model'});
}
async function generateOne(o){
  const root = String(o.baseUrl || '').replace(/\/+$/, '').replace(/\/openai$/, '');
  const model = String(o.model || '').replace(/^models\//, '');
  const url = root + '/models/' + encodeURIComponent(model) + ':generateContent';
  const parts = [{text: o.user}].concat((o.images || []).map(im => ({inline_data: {mime_type: im.mime, data: im.b64}})));
  const gen = {maxOutputTokens: o.maxTokens || 8192};
  if(o.json) gen.responseMimeType = 'application/json';
  if(/flash/i.test(model) && !/-lite/i.test(model) && /2\.5/.test(model)) gen.thinkingConfig = {thinkingBudget: 0};   // قراءة نصوص مش محتاجة تفكير طويل
  let r, raw = '', j = null;
  const payload = {systemInstruction: {parts: [{text: o.system}]}, contents: [{role: 'user', parts}], generationConfig: gen};
  if(o.search){ payload.tools = [{google_search: {}}]; delete gen.responseMimeType; }   // بحث جوجل (Grounding): بيرجّع مصادر
  const body = JSON.stringify(payload);
  /* ضغط مؤقت عند Google (503/500): نعيد المحاولة لحد 3 مرات (مرة واحدة في وضع الاختبار السريع).
     المهلة لكل محاولة لوحدها، فاتصال معلّق ما يوقّفش كل حاجة */
  const attempts = o.fast ? 1 : 3;
  for(let attempt = 0; attempt < attempts; attempt++){
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), o.timeoutMs || 3 * 60 * 1000);
    try{
      r = await fetch(url, {method: 'POST', signal: ctl.signal, headers: {'Content-Type': 'application/json', 'x-goog-api-key': o.apiKey || ''}, body});
      raw = await r.text();
    }catch(e){
      if(e.name === 'AbortError') throw Object.assign(new Error('Google ما ردّتش في ' + Math.round((o.timeoutMs || 180000) / 1000) + ' ثانية (اتصال السيرفر بالنت؟)'), {code: 'timeout'});
      const c = e.cause && (e.cause.code || e.cause.message) ? ' [' + (e.cause.code || e.cause.message) + ']' : '';
      throw Object.assign(new Error((e.message || 'network') + c), {code: 'network'});
    }finally{ clearTimeout(timer); }
    if(r.status === 429 && attempt < attempts - 1){
      /* حد «في الدقيقة»: Google بتقول استنى كام ثانية (RetryInfo). لو قصيرة نستنى ونعيد؛ حد «في اليوم» ما نستناش */
      let jj = null; try{ jj = JSON.parse(raw); }catch(e){}
      const ri = jj && jj.error && (jj.error.details || []).find(d => /RetryInfo/.test(String(d['@type'] || '')));
      const secs = ri && ri.retryDelay ? parseFloat(String(ri.retryDelay)) : NaN;
      if(isFinite(secs) && secs > 0 && secs <= (o.maxQuotaWaitSec || 40) && !/PerDay/i.test(raw)){ await new Promise(res => setTimeout(res, Math.ceil(secs * 1000) + 300)); continue; }
      break;
    }
    if(r.status !== 503 && r.status !== 500) break;
    if(attempt < attempts - 1) await new Promise(res => setTimeout(res, (o.retryMs || 4000) * (attempt + 1)));
  }
  try{ j = JSON.parse(raw); }catch(e){}
  if(!r.ok){
    const m = (j && j.error && (j.error.message || j.error.status)) || ('HTTP ' + r.status);
    const code = (r.status === 401 || r.status === 403) ? 'auth' : r.status === 429 ? (/quota|RESOURCE_EXHAUSTED|billing/i.test(String(m) + String(j && j.error && j.error.status || '')) ? 'quota' : 'rate') : (r.status === 503 || r.status === 500) ? 'overloaded' : r.status === 404 ? 'model' : r.status === 400 ? ('API_KEY_INVALID' === (j && j.error && j.error.details && j.error.details[0] && j.error.details[0].reason) ? 'auth' : 'bad-request') : 'http';
    throw Object.assign(new Error(String(m).slice(0, 300)), {code, status: r.status});
  }
  const c = j && j.candidates && j.candidates[0];
  const text = String(((c && c.content && c.content.parts) || []).map(p => p.text || '').join('')).trim();
  if(!text){
    const why = (j && j.promptFeedback && j.promptFeedback.blockReason) || (c && c.finishReason) || '';
    throw Object.assign(new Error('رد فاضي من Gemini' + (why ? ' (' + why + ')' : '')), {code: why ? 'refusal' : 'empty'});
  }
  const u = j.usageMetadata;
  const sources = ((c && c.groundingMetadata && c.groundingMetadata.groundingChunks) || []).map(g => g.web && g.web.uri ? {url: g.web.uri, title: g.web.title || ''} : null).filter(Boolean);
  return {sources, text, model: j.modelVersion || model, stop: c && c.finishReason, usage: u ? {input: u.promptTokenCount, output: u.candidatesTokenCount} : null};
}
module.exports = {generate};
