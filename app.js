// AppSync GraphQL (API 키 인증). API 키는 페이지에 공개되는 값이라 쓰기 작업은 addGuestbook 하나만 열어 둠.
const API_URL = 'https://nr2epo7mwvbkhejlhqvvyodsje.appsync-api.ap-northeast-2.amazonaws.com/graphql';
const API_KEY = 'da2-gz4xvy3bzvhabjfanrbuqapnrm'; // 만료 2027-02-28
const EMAIL = 'h010508@gmail.com';

async function gql(query, variables = {}) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': API_KEY },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.errors) throw new Error(body.errors?.[0]?.message || `HTTP ${res.status}`);
  return body.data;
}

let PROJECTS = [];
const $ = (s) => document.querySelector(s);

// ---------- S03 프로젝트 ----------
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function renderProjects(tag) {
  const list = $('#project-list');
  list.replaceChildren();
  PROJECTS
    .filter((p) => tag === '전체' || p.tags.includes(tag))
    .sort((a, b) => a.sort_order - b.sort_order)
    .slice(0, 6)
    .forEach((p) => {
      const card = el('article', 'card');
      const tags = el('div', 'tags');
      p.tags.forEach((t) => tags.append(el('span', 'tag', t)));
      const btn = el('button', 'btn small', '자세히 보기');
      btn.type = 'button';
      btn.addEventListener('click', () => openDetail(p));
      card.append(el('h3', null, p.title), el('span', 'period', p.period), tags, el('p', null, p.summary), btn);
      list.append(card);
    });
}

document.querySelectorAll('.filters button').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.filters button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    renderProjects(b.dataset.tag);
  });
});

const dialog = $('#detail');
function openDetail(p) {
  const body = $('#detail-body');
  const dl = el('dl');
  [['목표', p.goal], ['담당 역할', p.role], ['사용 기술', p.tags.join(', ')], ['결과', p.result]]
    .forEach(([k, v]) => dl.append(el('dt', null, k), el('dd', null, v)));
  body.replaceChildren(el('h3', null, p.title), el('span', 'period', p.period), dl);
  if (p.link) {
    const a = el('a', null, 'GitHub 저장소');
    a.href = p.link; a.target = '_blank'; a.rel = 'noopener';
    body.append(el('p'), a);
  }
  dialog.showModal(); // ESC 닫기는 <dialog> 기본 동작, 스크롤 위치 유지
}
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

// ---------- S04 연락처 ----------
const emailLink = $('#email-link');
emailLink.textContent = EMAIL;
emailLink.href = `mailto:${EMAIL}`;
$('#copy-email').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(EMAIL); $('#copy-msg').textContent = '복사되었습니다'; }
  catch { $('#copy-msg').textContent = '복사하지 못했습니다'; }
});

// ---------- S05 방명록 (AppSync listGuestbook / addGuestbook) ----------
const RULES = { name: [1, 20, '이름을', '이름은'], message: [1, 200, '메시지를', '메시지는'] };
const gbForm = $('#gb-form');
const gbList = $('#gb-list');
const gbMore = $('#gb-more');
let entries = [];
let nextToken = null;
let lastPost = 0;

const LIST_GB = `query($nextToken: String) {
  listGuestbook(limit: 10, nextToken: $nextToken) { items { id name message created_at } nextToken }
}`;
const ADD_GB = `mutation($name: String!, $message: String!) {
  addGuestbook(name: $name, message: $message) { id name message created_at }
}`;

function validate(data) {
  const errors = {};
  for (const [k, [min, max, obj, subj]] of Object.entries(RULES)) {
    const len = data[k].length;
    if (len < min) errors[k] = `${obj} 입력해 주세요.`;
    else if (len > max) errors[k] = `${subj} ${max}자 이하로 입력해 주세요.`;
  }
  return errors;
}

function fmt(iso) { // 서버는 UTC로 저장, 화면은 방문자 현지 시각
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function renderGuestbook() {
  gbList.replaceChildren();
  if (!entries.length) gbList.append(el('li', 'meta', '첫 방명록을 남겨 주세요'));
  entries.forEach((g) => {
    const li = el('li');
    li.append(el('div', 'meta', `${g.name} · ${fmt(g.created_at)}`), el('div', null, g.message)); // textContent: XSS 방지
    gbList.append(li);
  });
  gbMore.hidden = !nextToken;
}

async function loadGuestbook(more = false) {
  gbMore.disabled = true;
  try {
    const { listGuestbook: page } = await gql(LIST_GB, { nextToken: more ? nextToken : null });
    entries = more ? entries.concat(page.items) : page.items;
    nextToken = page.nextToken;
    renderGuestbook();
  } catch (err) {
    gbList.replaceChildren(el('li', 'meta', '방명록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'));
    console.error('listGuestbook', err);
  } finally {
    gbMore.disabled = false;
  }
}
gbMore.addEventListener('click', () => loadGuestbook(true));

gbForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = gbForm.elements; // gbForm.name은 form의 name 속성이라 elements로 접근
  const data = { name: f.name.value.trim(), message: f.message.value.trim() };
  const errors = validate(data);
  gbForm.querySelectorAll('.err').forEach((s) => { s.textContent = errors[s.dataset.for] || ''; });
  if (Object.keys(errors).length) return;
  if (Date.now() - lastPost < 30_000) { $('#gb-msg').textContent = '30초 후에 다시 등록할 수 있습니다.'; return; }

  const btn = gbForm.querySelector('button[type=submit]');
  btn.disabled = true; // 중복 클릭으로 같은 글이 두 번 저장되지 않게
  $('#gb-msg').textContent = '등록 중...';
  try {
    const { addGuestbook: saved } = await gql(ADD_GB, data);
    entries.unshift(saved);
    lastPost = Date.now();
    gbForm.reset();
    $('#gb-msg').textContent = '등록되었습니다';
    renderGuestbook();
  } catch (err) {
    $('#gb-msg').textContent = `등록하지 못했습니다: ${err.message}`; // 입력값은 지우지 않음
  } finally {
    btn.disabled = false;
  }
});

// ---------- 초기 로딩 ----------
async function loadProjects() {
  try {
    PROJECTS = (await gql('{ listProjects { project_id title period tags summary goal role result link sort_order } }'))
      .listProjects.map((p) => ({ ...p, tags: p.tags || [] })); // tags는 스키마상 null 가능
    renderProjects('전체');
  } catch (err) {
    $('#project-list').replaceChildren(el('p', 'meta', '프로젝트를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'));
    console.error('listProjects', err);
  }
}

loadProjects();
loadGuestbook();
