/* A private connection for Claude to the teacher's materials planner, a Google Apps Script app.
   This file holds no key and saves nothing. The private link carries the planner's address and key, and the planner itself checks the key.
   Apps Script cannot be a connector directly, because it answers every request with a redirect. */
const S = { type: 'string' }, N = { type: 'number' }, B = { type: 'boolean' }, L = { type: 'array', items: S };
const KINDS = 'worksheet, quiz, flashcards, graphic_organizer, lesson_notes, exit_ticket, discussion_cards, homework, rubric, listening_script';
const tool = (name, action, description, props, required, ro) => ({ action, d: { name, description, inputSchema: { type: 'object', properties: props, required }, annotations: { readOnlyHint: !!ro, destructiveHint: false } } });
const CHOICE = { from_week: N, weeks: { type: 'number', description: '1 to 4 weeks' }, forms: { type: 'array', items: S, description: 'Forms "1" to "5". Leave out for all.' }, lessons: { type: 'array', items: S, description: 'Only these lesson ids, such as L1002.' }, model: S };
const TOOLS = [
  tool('run_status', 'status', 'See how a run of materials is going: made, waiting, failed, cost and problems. Leave run out for the latest run.', { run: S }, [], true),
  tool('list_lessons', 'lessons', 'List lessons of the plan by form, week, status (Draft, Approved, Legacy) or words in the topic. At most 100.', { form: N, week: N, status: S, search: S }, [], true),
  tool('read_lesson', 'lesson', 'Read one lesson plan, such as L1002.', { lesson: S }, ['lesson'], true),
  tool('plan_materials', 'plan', 'Show which materials are still to be made for the chosen weeks and forms, and about what they cost in ringgit. Makes nothing.', CHOICE, ['from_week'], true),
  tool('start_materials', 'start', 'Start making the materials that plan_materials shows. This spends the teacher’s Gemini credit, so only when the teacher asked for it. max_rm is the most the teacher agreed to; the run is refused if it would cost more. It works in the background. pictures: none, photo (free) or ai (costs more).', Object.assign({ max_rm: N, pictures: S, style: { type: 'string', description: 'colour or plain' }, mandarin: B }, CHOICE), ['from_week', 'max_rm']),
  tool('control_run', 'control', 'Pause, resume, cancel or retry (the failed ones) a run. Leave run out for the latest run.', { action: { type: 'string', enum: ['pause', 'resume', 'cancel', 'retry'] }, run: S }, ['action']),
  tool('list_materials', 'materials', 'List the materials already made, with links to the document and to the lesson’s folder.', { form: N, week: N, lesson: S }, [], true),
  tool('read_guide', 'guide', 'Read the Guide for Gemini: the teacher’s own rules, sent with every request for materials.', {}, [], true),
  tool('save_rule', 'rule', 'Add a rule to the Guide for Gemini after a repeated mistake, or change one (give its id). on: false switches a rule off. material: all, or one of ' + KINDS + '. form: "1" to "5", or empty for all.', { id: S, rule: S, material: S, form: S, on: B }, [])
];
const out = (id, result, error) => new Response(JSON.stringify(Object.assign({ jsonrpc: '2.0', id }, error ? { error } : { result })), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
async function send(env, link, action, args) {
  let r, t; try { r = await fetch(`${env.TEST_PLANNER_BASE || 'https://script.google.com'}/macros/s/${link[1]}/exec`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: link[2], action, args }) }); t = await r.text(); } catch (e) { return { error: 'The planner did not answer. Try again in a minute.' }; }
  try { const d = JSON.parse(t); if (d && (d.error || 'ok' in d)) return d; } catch (e) { /* a page and not an answer */ }
  return { error: 'The planner did not answer as expected. Look at run_status before you try again.' };
}
export async function planner(req, env, token) {
  const link = /^(AKfycb[\w-]{40,120})\.([0-9a-f]{64})$/.exec(token); if (!link) return new Response('Not found.', { status: 404 }); if (req.method !== 'POST') return new Response(null, { status: 405 });
  let q; try { q = await req.json(); } catch (e) { return out(null, null, { code: -32700, message: 'Not readable' }); } if (Array.isArray(q) || !q || typeof q.method !== 'string') return out(null, null, { code: -32600, message: 'Send one request at a time' }); if (q.id === undefined) return new Response(null, { status: 202 });
  if (q.method === 'initialize') { const r = await send(env, link, 'guide', {}); if (r.error === 'refused') return new Response('This link is no longer active. Make a new one in the planner.', { status: 404 }); return out(q.id, { protocolVersion: (q.params || {}).protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'Materials planner', version: '1.0.0' }, instructions: 'Runs a Malaysian English teacher’s materials planner: worksheets and other handouts for each lesson, made by Gemini and saved in Google Drive. Making materials costs the teacher money: plan first, and start only what the teacher agreed to. After a run starts, look at run_status now and then. Read the new documents, and turn a repeated mistake into a rule with save_rule. Pupils’ names must never be used.' }); }
  if (q.method === 'ping') return out(q.id, {}); if (q.method === 'tools/list') return out(q.id, { tools: TOOLS.map(t => t.d) });
  if (q.method === 'tools/call') { const t = TOOLS.find(t => t.d.name === (q.params || {}).name); if (!t) return out(q.id, null, { code: -32602, message: 'Unknown tool' }); const r = await send(env, link, t.action, q.params.arguments || {}); return out(q.id, r.error ? { content: [{ type: 'text', text: r.error === 'refused' ? 'This link is no longer active. The teacher can make a new one in the planner, under Settings.' : r.error }], isError: true } : { content: [{ type: 'text', text: JSON.stringify(r.ok) }] }); }
  return out(q.id, null, { code: -32601, message: 'Not supported' });
}
