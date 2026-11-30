const apiOrigin = window.adminAPIOrigin
const content = document.querySelector('#content')
const status = document.querySelector('#workspace-status')
const authStatus = document.querySelector('#auth-status')
const signIn = document.querySelector('#sign-in')
const state = {token: '', view: 'list', lang: 'zh', filter: '', draft: null, dirty: false, job: null}
const verifierKey = 'terry-admin-login-verifier'

function showLogin(message = '') {
  Object.assign(state, {token: '', draft: null, job: null, dirty: false})
  content.replaceChildren()
  status.hidden = true
  document.querySelector('#workspace').hidden = true
  document.querySelector('#auth-view').hidden = false
  authStatus.textContent = message
  signIn.disabled = !apiOrigin
}

async function api(path, fields) {
  const headers = state.token ? {Authorization: 'Bearer ' + state.token} : {}
  const response = await fetch(apiOrigin + '/api/admin' + path, {
    method: fields ? 'POST' : 'GET', body: fields, headers, credentials: 'omit', cache: 'no-store',
  })
  if (!response.ok) {
    const message = (await response.text()).trim() || '请求失败。'
    if (response.status === 401 && state.token) showLogin('会话已失效，请重新登录。')
    throw new Error(message)
  }
  return response.status === 204 ? null : response.json()
}

function showStatus(message) {
  status.textContent = message
  status.hidden = !message
}

function render(template, title) {
  state.view = template
  showStatus('')
  content.replaceChildren(document.getElementById(template).content.cloneNode(true))
  document.querySelector('#page-title').textContent = title
  for (const item of document.querySelectorAll('.sidebar nav [data-view]')) {
    if (item.dataset.view === template || (item.dataset.view === 'list' && ['editor', 'build'].includes(template))) item.setAttribute('aria-current', 'page')
    else item.removeAttribute('aria-current')
  }
  document.querySelector('#workspace-main').focus()
}

function fieldsOf(form) {
  return new URLSearchParams(new FormData(form))
}

async function showArticles() {
  const query = new URLSearchParams({lang: state.lang, filter: state.filter})
  const articles = await api('/articles?' + query)
  render('list', '文章管理')
  content.querySelector('[name=lang]').value = state.lang
  content.querySelector('[name=filter]').value = state.filter
  const list = content.querySelector('.articles')
  for (const item of articles) {
    const row = document.createElement('li')
    const link = document.createElement('a')
    link.href = '#'
    link.dataset.slug = item.slug
    link.innerHTML = '<span><strong></strong><small></small></span><span class="badge"></span>'
    link.querySelector('strong').textContent = item.title
    link.querySelector('small').textContent = item.slug
    link.querySelector('.badge').textContent = item.status
    row.append(link)
    list.append(row)
  }
  if (!articles.length) list.innerHTML = '<li class="empty">当前筛选没有文章。</li>'
}

function addSection(heading = '', body = '') {
  const section = document.getElementById('section-template').content.cloneNode(true)
  section.querySelector('[name=heading]').value = heading
  section.querySelector('[name=body]').value = body
  content.querySelector('#sections').append(section)
}

function showEditor(draft) {
  state.draft = draft
  state.dirty = false
  render('editor', '编辑文章')
  content.querySelector('[data-slug]').textContent = draft.slug
  content.querySelector('[data-revision]').textContent = draft.revision ? '草稿 v' + draft.revision : '源文件'
  content.querySelector('[data-lang=' + state.lang + ']').setAttribute('aria-current', 'page')
  const article = draft.articles[state.lang] || {}
  for (const form of content.querySelectorAll('form')) {
    for (const [name, value] of Object.entries({slug: draft.slug, revision: draft.revision, lang: state.lang})) {
      form.elements[name].value = value
    }
  }
  const editor = content.querySelector('#article-form')
  for (const field of ['title', 'tag', 'intro', 'seoTitle', 'seoDescription']) editor.elements[field].value = article[field] || ''
  for (const section of article.sections?.length ? article.sections : [['', '']]) addSection(...section)
  const history = content.querySelector('.previous-builds')
  for (const job of draft.builds || []) {
    const item = document.createElement('li')
    const link = document.createElement('a')
    const label = document.createElement('small')
    link.href = '#'
    link.dataset.buildId = job.id
    link.textContent = (job.mode === 'candidate' ? '发布候选' : '文章预览') + ' · 草稿 v' + job.revision
    label.textContent = {ready: '已就绪', failed: '失败'}[job.state] || '构建中'
    item.append(link, ' ', label)
    history.querySelector('ul').append(item)
  }
  history.hidden = !draft.builds?.length
}

function markDirty() {
  state.dirty = true
  content.querySelector('#editor-status').textContent = '当前语言有未保存的修改。'
}

async function showThemes() {
  const theme = await api('/theme')
  render('themes', '主题管理')
  if (theme.remotePreview) content.querySelector('[data-preview-kind=theme]').dataset.previewKind = 'build-theme'
  content.querySelector('form').elements.preset.value = theme.preset
  content.querySelector('[data-preview-kind=archive]').hidden = !theme.snapshotPresent
  content.querySelector('[value=christmas]').closest('label').querySelector('strong').textContent = theme.christmasName
  if (theme.christmasVersion) {
    const label = content.querySelector('[value=christmas]').closest('label').querySelector('small')
    label.textContent = 'v' + theme.christmasVersion + ' · ' + label.textContent
  }
}

async function showBuild(job) {
  state.job = job
  render('build', {candidate: '发布候选', theme: '主题预览'}[job.mode] || '文章预览')
  content.querySelector('h1').textContent = document.querySelector('#page-title').textContent
  const summary = content.querySelector('[data-build-status]')
  const actions = content.querySelector('[data-build-actions]')
  actions.querySelector('[data-preview-kind=patch]').hidden = job.mode !== 'candidate'
  if (job.mode === 'theme') {
    content.querySelector('[data-return]').textContent = '返回主题管理'
    for (const button of actions.querySelectorAll('[data-preview-kind=article]')) button.dataset.previewKind = 'theme-build'
  }
  while (state.token && state.view === 'build' && state.job.id === job.id) {
    if (job.state === 'running') {
      summary.textContent = '正在用 Next.js 构建，请稍候。'
      await new Promise(resolve => setTimeout(resolve, 1200))
      if (!state.token || state.view !== 'build' || state.job.id !== job.id) return
      job = await api('/builds/' + encodeURIComponent(job.id))
      continue
    }
    summary.textContent = job.state === 'ready' ? '预览已就绪。' : '构建失败，草稿仍保留。' + (job.error ? ' ' + job.error : '')
    actions.hidden = job.state !== 'ready'
    return
  }
}

async function openPreview(button) {
  const newTab = 'terry-preview-' + crypto.randomUUID()
  const popup = window.open('about:blank', newTab)
  if (!popup) throw new Error('请允许打开新标签页，然后重试。')
  try {
    const kind = button.dataset.previewKind
    const {ticket} = await api('/preview-ticket', new URLSearchParams({kind, id: state.job?.id || '', lang: button.dataset.previewLang || state.lang}))
    const form = document.createElement('form')
    form.method = 'post'
    form.target = newTab
    form.action = apiOrigin + '/auth/preview'
    form.hidden = true
    const input = document.createElement('input')
    input.name = 'ticket'
    input.value = ticket
    form.append(input)
    document.body.append(form)
    form.submit()
    form.remove()
  } catch (error) {
    popup.close()
    throw error
  }
}

document.querySelector('#workspace').addEventListener('click', async event => {
  const action = event.target.closest('[data-build-id], [data-view], [data-slug], [data-lang], [data-return], [data-preview-kind], #sign-out, #add-section, .remove-section')
  if (!action || action.matches('span')) return
  event.preventDefault()
  try {
    if (action.matches('#add-section, .remove-section')) {
      if (action.id === 'add-section') {
        if (content.querySelector('#sections').children.length >= 24) return
        addSection()
        content.querySelector('#sections fieldset:last-child input').focus()
      } else {
        action.closest('fieldset').remove()
        content.querySelector('#add-section').focus()
      }
      markDirty()
      return
    }
    if (action.dataset.previewKind === 'build-theme') {
      action.disabled = true
      try { await showBuild(await api('/theme/build', new URLSearchParams())) }
      finally { action.disabled = false }
      return
    }
    if (action.dataset.previewKind) {
      await openPreview(action)
      return
    }
    if (state.dirty && !window.confirm('当前语言有未保存的修改。要离开吗？')) return
    if (action.id === 'sign-out') {
      await api('/logout', new URLSearchParams())
      showLogin('已退出登录。')
    } else if (action.dataset.view === 'create') render('create', '新建草稿')
    else if (action.dataset.view === 'themes') await showThemes()
    else if (action.dataset.view === 'list') await showArticles()
    else if (action.dataset.buildId) await showBuild(await api('/builds/' + encodeURIComponent(action.dataset.buildId)))
    else if (action.dataset.slug) showEditor(await api('/articles/' + encodeURIComponent(action.dataset.slug)))
    else if (action.hasAttribute('data-return') && state.job?.mode === 'theme') await showThemes()
    else if (action.dataset.lang || action.hasAttribute('data-return')) {
      const lang = action.dataset.lang || state.lang
      const draft = await api('/articles/' + encodeURIComponent(state.draft.slug))
      state.lang = lang
      showEditor(draft)
    }
    state.dirty = false
  } catch (error) { showStatus(error.message) }
})

content.addEventListener('input', event => { if (event.target.form?.id === 'article-form') markDirty() })
content.addEventListener('submit', async event => {
  event.preventDefault()
  const form = event.target
  const fields = fieldsOf(form)
  const buttons = Array.from(content.querySelectorAll('button[type=submit]')).filter(button => !button.disabled)
  buttons.forEach(button => { button.disabled = true })
  try {
    if (state.view === 'create') {
      fields.set('lang', state.lang)
      showEditor(await api('/drafts', fields))
    } else if (state.view === 'list') {
      state.lang = fields.get('lang')
      state.filter = fields.get('filter')
      await showArticles()
    } else if (state.view === 'themes') {
      await api('/theme', fields)
      await showThemes()
      showStatus('已保存后台工作区主题。')
    } else if (form.id === 'article-form') {
      showEditor(await api('/drafts/save', fields))
      showStatus('当前语言已保存。')
    } else if (form.id === 'build-form') {
      if (state.dirty) {
        showStatus('请先保存当前语言，再预览或生成候选。')
        return
      }
      fields.set('mode', event.submitter?.value || 'preview')
      await showBuild(await api('/builds', fields))
    }
  } catch (error) { showStatus(error.message) }
  finally { buttons.forEach(button => { button.disabled = false }) }
})
window.addEventListener('beforeunload', event => {
  if (state.dirty) { event.preventDefault(); event.returnValue = '' }
})
window.addEventListener('pageshow', event => {
  if (event.persisted && state.token) api('/session').catch(() => showLogin('请重新登录。'))
})
signIn.addEventListener('click', async () => {
  try {
    signIn.disabled = true
    const bytes = crypto.getRandomValues(new Uint8Array(32))
    const encode = value => btoa(String.fromCharCode(...value)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
    const verifier = encode(bytes)
    sessionStorage.setItem(verifierKey, verifier)
    const challenge = encode(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))))
    location.assign(apiOrigin + '/auth/github/pages?challenge=' + encodeURIComponent(challenge))
  } catch { showLogin('无法启动登录，请重试。') }
})

const params = new URLSearchParams(location.hash.slice(1))
if (params.has('code') || params.has('error')) history.replaceState(null, '', location.pathname + location.search)
if (!apiOrigin) showLogin('缺少后台 API 地址。')
else if (params.has('error')) {
  sessionStorage.removeItem(verifierKey)
  showLogin(params.get('error') === 'forbidden' ? '此 GitHub 账号没有后台访问权限。' : '登录暂时不可用。')
} else if (params.has('code')) {
  try {
    authStatus.textContent = '正在验证登录…'
    const verifier = sessionStorage.getItem(verifierKey) || ''
    sessionStorage.removeItem(verifierKey)
    const result = await api('/auth/exchange', new URLSearchParams({code: params.get('code'), verifier}))
    state.token = result.token
    document.querySelector('#auth-view').hidden = true
    document.querySelector('#workspace').hidden = false
    await showArticles()
  } catch (error) { showLogin(error.message) }
} else showLogin()
