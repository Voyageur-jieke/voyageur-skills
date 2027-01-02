// Voyageur Prompt Workshop — DSH web client entry.
// Registers the composer buttons / dialogs, the template library page and its
// sidebar entry. All model, storage and skill work stays in workshop.js (Host).
window.__ModuleLoader__.load({
  id: 'dsh-voyageur-skills',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement
    const { useSyncExternalStore, useState, useEffect, useRef } = React
    const { createPortal } = ReactDOM
    const API = '/voyageur-workshop/api'
    const PANEL_ID = 'voyageur-workshop'

    // ------------------------------------------------------------------ store
    const store = {
      state: {
        library: null,
        libraryLoading: false,
        libraryError: '',
        stats: null,
        statsError: '',
        backgrounds: {
          loading: false,
          busy: false,
          error: '',
          current: 'snow',
          items: [],
        },
        outputMode: 'auto',
        busy: false,
        busySession: null,
        activeRequest: null,
        result: null,
        clarify: null,
        picker: null,
        saveDialog: null,
        pending: null,
        toast: null,
        studio: {
          text: '',
          outputMode: 'auto',
          busy: false,
          activeRequest: null,
          request: null,
          result: null,
          clarify: null,
          error: '',
          showResult: false,
        },
      },
      listeners: new Set(),
      set(patch) {
        const next = typeof patch === 'function' ? patch(this.state) : patch
        this.state = { ...this.state, ...next }
        for (const listener of this.listeners) listener()
      },
      subscribe(listener) {
        this.listeners.add(listener)
        return () => this.listeners.delete(listener)
      },
    }
    function useStore(selector) {
      // useSyncExternalStore calls subscribe as a plain function (no `this`),
      // so keep the store receiver bound explicitly.
      return useSyncExternalStore(store.subscribe.bind(store), () => (selector ? selector(store.state) : store.state))
    }
    function stateValue() { return store.state }
    function setStudio(patch) {
      const next = typeof patch === 'function' ? patch(store.state.studio) : patch
      store.set({ studio: { ...store.state.studio, ...next } })
    }

    let toastTimer = null
    function showToast(kind, text, undo = null) {
      if (toastTimer) clearTimeout(toastTimer)
      const toast = { kind, text, undo }
      store.set({ toast })
      toastTimer = setTimeout(() => {
        if (store.state.toast === toast) store.set({ toast: null })
        toastTimer = null
      }, undo ? 9000 : kind === 'error' ? 6500 : 3500)
      if (typeof toastTimer.unref === 'function') toastTimer.unref()
    }

    // -------------------------------------------------------------- host calls
    async function api(pathname, options = {}) {
      const response = await fetch(`${API}${pathname}`, {
        method: options.method || 'GET',
        credentials: 'same-origin',
        headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
        body: options.body ? JSON.stringify(options.body) : undefined,
      })
      let data = null
      try { data = await response.json() } catch { data = null }
      if (!response.ok || !data || data.ok !== true) {
        const error = new Error((data && typeof data.error === 'string' && data.error) || `请求失败（HTTP ${response.status}）`)
        error.status = response.status
        throw error
      }
      return data
    }

    let libraryPromise = null
    function ensureLibrary(force = false) {
      if (store.state.library && !force) return Promise.resolve(store.state.library)
      if (libraryPromise) return libraryPromise
      store.set({ libraryLoading: true, libraryError: '' })
      libraryPromise = api('/templates')
        .then((data) => {
          store.set({ library: data, libraryLoading: false })
          return data
        })
        .catch((error) => {
          store.set({ libraryLoading: false, libraryError: error.message || '模板库加载失败' })
          throw error
        })
        .finally(() => { libraryPromise = null })
      return libraryPromise
    }

    async function loadStats() {
      try {
        const data = await api('/stats')
        store.set({ stats: data.stats, statsError: '' })
      } catch (error) {
        store.set({ statsError: error.message || '统计加载失败' })
      }
    }

    function setBackgrounds(patch) {
      store.set({ backgrounds: { ...store.state.backgrounds, ...patch } })
    }
    function applyBackgroundPayload(data) {
      setBackgrounds({
        loading: false,
        busy: false,
        error: '',
        current: typeof data.current === 'string' ? data.current : 'snow',
        items: Array.isArray(data.items) ? data.items : [],
      })
    }
    async function loadBackgrounds() {
      setBackgrounds({ loading: true, error: '' })
      try {
        const data = await api('/backgrounds')
        applyBackgroundPayload(data)
        return data
      } catch (error) {
        setBackgrounds({ loading: false, error: error.message || '背景加载失败' })
        throw error
      }
    }
    async function chooseWorkshopBackground(id) {
      if (!id || store.state.backgrounds.busy) return false
      setBackgrounds({ busy: true, error: '' })
      try {
        const data = await api('/backgrounds/select', { method: 'POST', body: { id } })
        applyBackgroundPayload(data)
        const item = (data.items || []).find((entry) => entry.id === data.current)
        showToast('success', `已切换背景：${item ? item.name : id}`)
        return true
      } catch (error) {
        const message = error.message || '切换背景失败'
        setBackgrounds({ busy: false, error: message })
        showToast('error', message)
        return false
      }
    }
    function readBackgroundFile(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('读取图片失败，请重试或换一张图片'))
        reader.readAsDataURL(file)
      })
    }
    async function uploadWorkshopBackground(file) {
      if (!file || store.state.backgrounds.busy) return false
      const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
      if (!allowed.includes(file.type)) {
        const message = '仅支持 JPG、PNG、WebP 或 GIF 图片'
        setBackgrounds({ error: message })
        showToast('error', message)
        return false
      }
      if (file.size > 5 * 1024 * 1024) {
        const message = '背景图片不能超过 5MB，请压缩后再导入'
        setBackgrounds({ error: message })
        showToast('error', message)
        return false
      }
      setBackgrounds({ busy: true, error: '' })
      try {
        const dataUrl = await readBackgroundFile(file)
        const data = await api('/backgrounds/upload', {
          method: 'POST',
          body: { name: String(file.name || '').replace(/\.[^.]+$/, ''), dataUrl },
        })
        applyBackgroundPayload(data)
        showToast('success', '已导入并切换为你的自定义背景')
        return true
      } catch (error) {
        const message = error.message || '导入背景失败'
        setBackgrounds({ busy: false, error: message })
        showToast('error', message)
        return false
      }
    }
    async function deleteWorkshopBackground(item) {
      if (!item || item.builtin || store.state.backgrounds.busy) return false
      if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        if (!window.confirm(`删除自定义背景「${item.name}」？删除后无法恢复。`)) return false
      }
      setBackgrounds({ busy: true, error: '' })
      try {
        const data = await api('/backgrounds/delete', { method: 'POST', body: { id: item.id } })
        applyBackgroundPayload(data)
        showToast('success', `已删除自定义背景「${item.name}」`)
        return true
      } catch (error) {
        const message = error.message || '删除背景失败'
        setBackgrounds({ busy: false, error: message })
        showToast('error', message)
        return false
      }
    }

    function replaceUserTemplate(item) {
      const library = store.state.library
      if (!library) return
      const userTemplates = [item, ...library.userTemplates.filter((template) => template.id !== item.id)]
      store.set({ library: { ...library, userTemplates } })
    }
    function removeUserTemplate(id) {
      const library = store.state.library
      if (!library) return
      store.set({ library: { ...library, userTemplates: library.userTemplates.filter((template) => template.id !== id) } })
    }

    async function recordTemplateUse(templateId) {
      if (!templateId) return
      try {
        const data = await api('/template-use', { method: 'POST', body: {} })
        if (data && data.stats) store.set({ stats: data.stats })
      } catch { /* stats failures never block the user */ }
    }

    async function deleteUserTemplate(template) {
      if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        if (!window.confirm(`删除模板「${template.name}」？删除后无法恢复。`)) return
      }
      try {
        await api('/user-templates/delete', { method: 'POST', body: { id: template.id } })
        removeUserTemplate(template.id)
        showToast('success', `已删除模板「${template.name}」`)
      } catch (error) {
        showToast('error', error.message || '删除模板失败')
      }
    }

    async function duplicateUserTemplate(template) {
      try {
        const data = await api('/user-templates/duplicate', { method: 'POST', body: { id: template.id } })
        replaceUserTemplate(data.item)
        showToast('success', `已复制模板「${template.name}」`)
        return data.item
      } catch (error) {
        showToast('error', error.message || '复制模板失败')
        return null
      }
    }

    async function runOptimize(options) {
      const sessionId = options.sessionId
      const request = {
        text: options.text,
        skill: options.skill || 'auto',
        outputMode: options.outputMode || store.state.outputMode || 'auto',
        templateName: options.templateName || '',
        templateContent: options.templateContent || '',
        templateId: options.templateId || '',
        answers: Array.isArray(options.answers) ? options.answers : [],
      }
      store.set({
        busy: true,
        busySession: sessionId,
        activeRequest: request,
        ...(options.keepResult ? {} : { result: null }),
        ...(options.keepClarify ? {} : { clarify: null }),
      })
      try {
        const data = await api('/optimize', {
          method: 'POST',
          body: { text: request.text, skill: request.skill, outputMode: request.outputMode, templateName: request.templateName, templateContent: request.templateContent, answers: request.answers },
        })
        if (request.templateId) recordTemplateUse(request.templateId)
        if (data.needsClarification) {
          store.set({
            busy: false,
            busySession: null,
            result: null,
            clarify: { ...data, sessionId, request },
          })
          return
        }
        store.set({
          busy: false,
          busySession: null,
          clarify: null,
          result: { ...data, sessionId, request },
        })
      } catch (error) {
        store.set({ busy: false, busySession: null })
        showToast('error', error.message || '优化失败，输入框内容没有被改动')
      }
    }

    let studioRequestSeq = 0
    async function runStudioOptimize(options) {
      const request = {
        text: options.text,
        skill: options.skill || 'auto',
        outputMode: options.outputMode || store.state.studio.outputMode || 'auto',
        templateName: options.templateName || '',
        templateContent: options.templateContent || '',
        templateId: options.templateId || '',
        answers: Array.isArray(options.answers) ? options.answers : [],
      }
      const seq = ++studioRequestSeq
      setStudio({
        busy: true,
        activeRequest: request,
        error: '',
        ...(options.keepResult ? {} : { result: null, request: null, showResult: false }),
        ...(options.keepClarify ? {} : { clarify: null }),
      })
      try {
        const data = await api('/optimize', {
          method: 'POST',
          body: { text: request.text, skill: request.skill, outputMode: request.outputMode, templateName: request.templateName, templateContent: request.templateContent, answers: request.answers },
        })
        if (seq !== studioRequestSeq) return
        if (data.needsClarification) {
          setStudio({
            busy: false,
            result: null,
            request: null,
            showResult: false,
            clarify: { ...data, request },
          })
          return
        }
        setStudio({
          busy: false,
          clarify: null,
          request,
          result: { ...data, request },
          showResult: true,
        })
        loadStats().catch(() => {})
      } catch (error) {
        if (seq !== studioRequestSeq) return
        const message = error.message || '生成预案失败，输入框内容没有被改动'
        setStudio({ busy: false, error: message })
        showToast('error', message)
      }
    }

    function mergeAnswers(previous, additions) {
      const merged = []
      for (const item of [...(Array.isArray(previous) ? previous : []), ...(Array.isArray(additions) ? additions : [])]) {
        if (!item || typeof item.question !== 'string' || typeof item.answer !== 'string') continue
        const question = item.question.trim()
        const answer = item.answer.trim()
        if (!question || !answer) continue
        const existing = merged.findIndex((entry) => entry.question === question)
        if (existing >= 0) merged[existing] = { question, answer }
        else merged.push({ question, answer })
      }
      return merged
    }

    async function copyText(text) {
      if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text)
        return
      }
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      if (!ok) throw new Error('copy rejected')
    }

    function formatDuration(ms) {
      const value = Number(ms) || 0
      if (value < 1000) return `${Math.max(0, Math.round(value))} ms`
      return `${(value / 1000).toFixed(1)} s`
    }
    function formatNumber(value) {
      const number = Number(value) || 0
      return number.toLocaleString('zh-CN')
    }
    function templateSummary(template) {
      if (template.description) return template.description
      const clean = String(template.content || '').replace(/^#{1,6}\s*/gm, '').replace(/\s+/g, ' ').trim()
      return clean.length > 150 ? `${clean.slice(0, 150)}…` : clean
    }

    // ------------------------------------------------------------------- styles
    const CSS = `
    .vw-tools{display:inline-flex;align-items:center;gap:2px;flex-wrap:nowrap}
    .vw-tool-btn{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 8px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);font:inherit;font-size:12px;line-height:1;cursor:pointer;white-space:nowrap;transition:background .12s ease,color .12s ease}
    .vw-tool-btn:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#3b82f6) 10%,transparent);color:var(--dsw-alias-label-primary,#111827)}
    .vw-tool-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#3b82f6);outline-offset:1px}
    .vw-tool-btn:disabled{opacity:.5;cursor:default}
    .vw-tool-star{color:var(--dsw-alias-brand-primary,#3b82f6);font-size:13px;line-height:1}
    .vw-tool-select{height:26px;max-width:112px;padding:0 5px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);font:inherit;font-size:11.5px;line-height:1;cursor:pointer;box-sizing:border-box}
    .vw-tool-select:hover{border-color:var(--dsw-alias-border-l1,rgba(148,163,184,.3));color:var(--dsw-alias-label-primary,#111827)}
    .vw-tool-select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#3b82f6);outline-offset:1px}
    .vw-tool-select:disabled{opacity:.5;cursor:default}
    .vw-backdrop{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(15,23,42,.42);backdrop-filter:blur(3px);box-sizing:border-box}
    .vw-modal{width:min(1040px,100%);max-height:min(88vh,920px);display:flex;flex-direction:column;background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1,#ffffff));color:var(--dsw-alias-label-primary,#111827);border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.3));border-radius:16px;box-shadow:0 24px 80px rgba(15,23,42,.28);overflow:hidden;box-sizing:border-box;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
    .vw-modal-sm{width:min(560px,100%)}
    .vw-modal-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:18px 22px 14px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.24))}
    .vw-modal-title{font-size:17px;font-weight:650;letter-spacing:.01em;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .vw-modal-sub{margin-top:5px;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-close{flex:0 0 auto;width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);font-size:20px;line-height:1;cursor:pointer}
    .vw-close:hover{background:var(--dsw-alias-bg-layer-2,rgba(148,163,184,.16));color:var(--dsw-alias-label-primary,#111827)}
    .vw-close:disabled{opacity:.35;cursor:default}
    .vw-modal-body{padding:18px 22px;overflow:auto;flex:1 1 auto;min-height:0;box-sizing:border-box}
    .vw-modal-foot{padding:14px 22px;border-top:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.24));display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}
    .vw-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 14px;border:1px solid var(--dsw-alias-border-l2,rgba(148,163,184,.45));border-radius:9px;background:var(--dsw-alias-bg-layer-1,transparent);color:var(--dsw-alias-label-primary,#111827);font:inherit;font-size:13px;line-height:1;cursor:pointer;white-space:nowrap;transition:background .12s ease,border-color .12s ease,transform .08s ease}
    .vw-btn:hover{border-color:var(--dsw-alias-brand-primary,#3b82f6);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#3b82f6) 8%,transparent)}
    .vw-btn:active{transform:translateY(1px)}
    .vw-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#3b82f6);outline-offset:1px}
    .vw-btn:disabled{opacity:.5;cursor:default;transform:none}
    .vw-btn-primary{background:var(--dsw-alias-brand-primary,#2563eb);border-color:var(--dsw-alias-brand-primary,#2563eb);color:#fff}
    .vw-btn-primary:hover{background:var(--dsw-alias-brand-primary,#2563eb);filter:brightness(1.08)}
    .vw-btn-danger{color:var(--dsw-alias-state-error-primary,#dc2626)}
    .vw-btn-sm{height:29px;padding:0 10px;font-size:12px;border-radius:8px}
    .vw-btn-ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-btn-ghost:hover{background:var(--dsw-alias-bg-layer-2,rgba(148,163,184,.14));color:var(--dsw-alias-label-primary,#111827)}
    .vw-badge{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 11%,transparent);color:var(--dsw-alias-brand-primary,#2563eb);font-size:11px;font-weight:600;letter-spacing:.02em;white-space:nowrap}
    .vw-badge-muted{background:var(--dsw-alias-bg-layer-2,rgba(148,163,184,.16));color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-spinner{display:inline-block;width:15px;height:15px;border:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 25%,transparent);border-top-color:var(--dsw-alias-brand-primary,#2563eb);border-radius:50%;animation:vw-spin .8s linear infinite;flex:0 0 auto}
    @keyframes vw-spin{to{transform:rotate(360deg)}}
    @media (prefers-reduced-motion:reduce){.vw-spinner{animation-duration:2s}.vw-btn{transition:none}}
    .vw-loading{display:flex;align-items:center;gap:14px;padding:18px 2px}
    .vw-loading-title{font-size:14px;font-weight:600}
    .vw-loading-sub{margin-top:5px;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-result-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;padding:8px 11px;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.28));border-radius:11px;background:var(--dsw-alias-bg-layer-1,rgba(148,163,184,.04))}
    .vw-result-bar-left{display:flex;align-items:center;gap:9px;flex-wrap:wrap;min-width:0}
    .vw-result-bar-label{font-size:12px;font-weight:650;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-seg{display:inline-flex;padding:2px;border-radius:9px;background:var(--dsw-alias-bg-layer-2,rgba(148,163,184,.16))}
    .vw-seg-btn{height:27px;padding:0 11px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);font:inherit;font-size:12px;line-height:1;cursor:pointer}
    .vw-seg-btn-active{background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#111827);font-weight:650;box-shadow:0 1px 4px rgba(15,23,42,.1)}
    .vw-seg-btn:disabled{opacity:.5;cursor:default}
    .vw-result-layout{display:grid;grid-template-columns:minmax(215px,275px) minmax(0,1fr);gap:14px;align-items:start}
    .vw-side{display:flex;flex-direction:column;gap:9px;min-width:0}
    .vw-side-card{min-width:0;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.28));border-radius:11px;background:var(--dsw-alias-bg-layer-1,rgba(148,163,184,.04));box-sizing:border-box}
    .vw-side-card-confirm{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 36%,var(--dsw-alias-border-l1,transparent));background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 5%,transparent)}
    .vw-side-text{font-size:12.5px;line-height:1.68;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere}
    .vw-answer-list{display:flex;flex-direction:column;gap:6px}
    .vw-answer-item{font-size:12px;line-height:1.6;word-break:break-word}
    .vw-answer-q{color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-answer-a{font-weight:600}
    .vw-output{min-width:0;display:flex;flex-direction:column;gap:10px}
    .vw-output-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:0 2px}
    .vw-output-title{font-size:13px;font-weight:700}
    .vw-prompt-card{min-width:0;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.28));border-radius:12px;background:var(--dsw-alias-bg-layer-1,rgba(148,163,184,.035));overflow:hidden}
    .vw-prompt-card-primary{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 42%,var(--dsw-alias-border-l1,transparent));box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 9%,transparent)}
    .vw-prompt-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 12px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.2));background:color-mix(in srgb,var(--dsw-alias-bg-layer-2,rgba(148,163,184,.1)) 55%,transparent)}
    .vw-prompt-label{font-size:12px;font-weight:700;letter-spacing:.01em;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .vw-prompt-body{margin:0;padding:11px 12px;font-family:inherit;font-size:13px;line-height:1.75;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere;max-height:35vh;overflow:auto}
    .vw-prompt-body-doc{max-height:42vh;font-size:12.5px}
    .vw-keywords{display:flex;flex-wrap:wrap;gap:6px;padding:11px 12px}
    .vw-keyword{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:var(--dsw-alias-bg-layer-2,rgba(148,163,184,.15));font-size:12px;line-height:1.5;word-break:break-word}
    .vw-details{padding:10px 12px}
    .vw-details summary{cursor:pointer;font-size:12px;font-weight:650;color:var(--dsw-alias-label-secondary,#6b7280);line-height:1.6}
    .vw-details summary:hover{color:var(--dsw-alias-label-primary,#111827)}
    .vw-details-body{margin-top:9px;padding-top:9px;border-top:1px dashed var(--dsw-alias-border-l1,rgba(148,163,184,.3))}
    .vw-confirm-panel{margin-bottom:12px;padding:11px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l1,transparent));border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 5%,transparent)}
    .vw-confirm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}
    .vw-confirm-title{font-size:13px;font-weight:700;line-height:1.5}
    .vw-confirm-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:9px}
    .vw-block-title{font-size:11px;font-weight:700;letter-spacing:.04em;color:var(--dsw-alias-label-secondary,#6b7280);margin-bottom:5px}
    .vw-list{margin:0;padding:0 0 0 18px;font-size:12.5px;line-height:1.7}
    .vw-list li{margin:2px 0;word-break:break-word}
    .vw-defaults{display:flex;flex-direction:column;gap:5px}
    .vw-default{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.55}
    .vw-default-key{flex:0 0 auto;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-question{border-left:3px solid var(--dsw-alias-state-warn-primary,#d97706);padding:8px 10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent);border-radius:7px;font-size:12.5px;line-height:1.6;margin-top:8px}
    .vw-question-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px}
    .vw-question-card{display:flex;flex-direction:column;gap:7px;min-width:0;padding:9px 10px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 28%,var(--dsw-alias-border-l1,transparent));border-radius:10px;background:var(--dsw-alias-bg-layer-1,rgba(255,255,255,.35))}
    .vw-question-text{font-size:12px;font-weight:650;line-height:1.55;word-break:break-word}
    .vw-choice-row{display:flex;flex-wrap:wrap;gap:5px}
    .vw-choice{display:inline-flex;align-items:center;min-height:25px;padding:3px 8px;border:1px solid var(--dsw-alias-border-l2,rgba(148,163,184,.45));border-radius:999px;background:var(--dsw-alias-bg-layer-1,transparent);color:var(--dsw-alias-label-primary,#111827);font:inherit;font-size:11.5px;line-height:1.35;text-align:left;cursor:pointer}
    .vw-choice:hover{border-color:var(--dsw-alias-brand-primary,#2563eb)}
    .vw-choice:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#2563eb);outline-offset:1px}
    .vw-choice:disabled{opacity:.5;cursor:default}
    .vw-choice-active{border-color:var(--dsw-alias-brand-primary,#2563eb);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 14%,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-brand-primary,#2563eb);font-weight:650}
    .vw-question-input{height:30px;padding:0 9px;font-size:12px}
    .vw-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:14px}
    .vw-option{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;padding:11px 12px;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.3));border-radius:10px;background:var(--dsw-alias-bg-layer-1,transparent);color:var(--dsw-alias-label-primary,#111827);font:inherit;cursor:pointer}
    .vw-option:hover{border-color:var(--dsw-alias-brand-primary,#2563eb);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 7%,transparent)}
    .vw-option:disabled{opacity:.5;cursor:default}
    .vw-option-title{font-size:13px;font-weight:600}
    .vw-option-desc{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-tabs{display:flex;gap:4px;padding:3px;background:var(--dsw-alias-bg-layer-2,rgba(148,163,184,.13));border-radius:10px;width:fit-content;max-width:100%}
    .vw-tab{height:29px;padding:0 13px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);font:inherit;font-size:12.5px;cursor:pointer}
    .vw-tab-active{background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base,#fff));color:var(--dsw-alias-label-primary,#111827);font-weight:600;box-shadow:0 1px 4px rgba(15,23,42,.09)}
    .vw-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px}
    .vw-search{flex:1 1 220px;min-width:160px;height:34px;padding:0 11px;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.35));border-radius:9px;background:var(--dsw-alias-bg-layer-1,transparent);color:var(--dsw-alias-label-primary,#111827);font:inherit;font-size:13px;box-sizing:border-box}
    .vw-search::placeholder{color:var(--dsw-alias-label-secondary,#6b7280);opacity:.75}
    .vw-select{height:34px;padding:0 9px;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.35));border-radius:9px;background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-overlay,#fff));color:var(--dsw-alias-label-primary,#111827);font:inherit;font-size:12.5px;max-width:200px}
    .vw-count{font-size:12px;color:var(--dsw-alias-label-secondary,#6b7280);margin-bottom:9px}
    .vw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(255px,1fr));gap:10px}
    .vw-card{display:flex;flex-direction:column;gap:7px;min-width:0;padding:12px 13px;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.28));border-radius:12px;background:var(--dsw-alias-bg-layer-1,rgba(148,163,184,.035));box-sizing:border-box}
    .vw-card:hover{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 45%,var(--dsw-alias-border-l1,transparent))}
    .vw-card-top{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-height:22px}
    .vw-card-title{font-size:13.5px;font-weight:650;line-height:1.4;color:var(--dsw-alias-label-primary,#111827);word-break:break-word}
    .vw-card-code{font-size:10.5px;color:var(--dsw-alias-label-secondary,#6b7280);letter-spacing:.02em;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;word-break:break-all}
    .vw-card-desc{font-size:12px;line-height:1.62;color:var(--dsw-alias-label-secondary,#6b7280);word-break:break-word;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
    .vw-card-actions{display:flex;gap:5px;flex-wrap:wrap;margin-top:auto;padding-top:4px}
    .vw-empty{padding:32px 16px;text-align:center;border:1px dashed var(--dsw-alias-border-l2,rgba(148,163,184,.45));border-radius:12px;color:var(--dsw-alias-label-secondary,#6b7280);font-size:13px;line-height:1.7}
    .vw-error-box{padding:12px 13px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 35%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 7%,transparent);border-radius:10px;color:var(--dsw-alias-state-error-primary,#b91c1c);font-size:12.5px;line-height:1.6}
    .vw-page{height:100%;overflow:auto;background:var(--dsw-alias-bg-base,#f8fafc);color:var(--dsw-alias-label-primary,#111827);box-sizing:border-box}
    .vw-page-inner{max-width:1120px;margin:0 auto;padding:30px 28px 72px;box-sizing:border-box;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
    .vw-hero{position:relative;overflow:hidden;padding:24px 26px 22px;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.3));border-radius:18px;background:linear-gradient(135deg,color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 16%,var(--dsw-alias-bg-layer-1,#fff)),var(--dsw-alias-bg-layer-1,#fff) 62%)}
    .vw-hero-kicker{font-size:11px;font-weight:700;letter-spacing:.14em;color:var(--dsw-alias-brand-primary,#2563eb);margin-bottom:8px}
    .vw-hero-title{font-size:28px;font-weight:750;letter-spacing:.01em;line-height:1.25;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .vw-hero-star{color:var(--dsw-alias-brand-primary,#2563eb);font-size:24px;line-height:1}
    .vw-hero-desc{margin-top:9px;font-size:13px;line-height:1.7;color:var(--dsw-alias-label-secondary,#6b7280);max-width:720px}
    .vw-hero-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:14px}
    .vw-studio-card{margin-top:16px;padding:17px 18px 18px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 35%,var(--dsw-alias-border-l1,transparent));border-radius:15px;background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 4%,var(--dsw-alias-bg-layer-1,rgba(148,163,184,.025)))}
    .vw-studio-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px}
    .vw-studio-title{font-size:15px;font-weight:700}
    .vw-studio-sub{margin-top:3px;font-size:12px;line-height:1.65;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-studio-input{min-height:86px;max-height:220px}
    .vw-studio-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px}
    .vw-studio-mode{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .vw-studio-mode .vw-select{max-width:180px}
    .vw-studio-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .vw-studio-pending{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;padding:9px 11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 35%,var(--dsw-alias-border-l1,transparent));border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 5%,transparent);font-size:12px;line-height:1.6}
    .vw-studio-error{margin-top:10px}
    .vw-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:16px 0 20px}
    .vw-stat{padding:13px 14px;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.26));border-radius:12px;background:var(--dsw-alias-bg-layer-1,rgba(148,163,184,.035));min-width:0}
    .vw-stat-value{font-size:21px;font-weight:700;letter-spacing:-.01em;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .vw-stat-label{margin-top:4px;font-size:11.5px;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-panel-card{border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.28));border-radius:15px;background:var(--dsw-alias-bg-layer-1,rgba(148,163,184,.025));padding:17px 18px 20px}
    .vw-panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px}
    .vw-panel-title{font-size:15px;font-weight:700}
    .vw-panel-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .vw-footnote{margin-top:14px;font-size:11.5px;line-height:1.65;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-toast-wrap{position:fixed;z-index:11000;right:22px;bottom:24px;max-width:min(460px,calc(100vw - 32px));pointer-events:none}
    .vw-toast{pointer-events:auto;display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:11px;background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary,#111827);border:1px solid var(--dsw-alias-border-l2,rgba(148,163,184,.4));box-shadow:0 10px 35px rgba(15,23,42,.22);font-size:12.5px;line-height:1.55}
    .vw-toast-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 45%,transparent)}
    .vw-toast-success{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 40%,transparent)}
    .vw-toast-text{flex:1 1 auto;word-break:break-word}
    .vw-toast-undo{flex:0 0 auto;border:0;background:transparent;color:var(--dsw-alias-brand-primary,#2563eb);font:inherit;font-weight:700;cursor:pointer;padding:2px 4px}
    .vw-field{display:flex;flex-direction:column;gap:6px;margin-bottom:12px}
    .vw-label{font-size:12px;font-weight:650;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-input,.vw-textarea{width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.38));border-radius:9px;background:var(--dsw-alias-bg-layer-1,transparent);color:var(--dsw-alias-label-primary,#111827);font:inherit;font-size:13px;line-height:1.6}
    .vw-textarea{resize:vertical;min-height:170px}
    .vw-input:focus,.vw-textarea:focus,.vw-search:focus,.vw-select:focus{outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 55%,transparent);outline-offset:1px}
    .vw-small{font-size:11.5px;color:var(--dsw-alias-label-secondary,#6b7280);line-height:1.6}
    .vw-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
    @media (max-width:720px){.vw-result-layout{grid-template-columns:1fr}.vw-options{grid-template-columns:1fr}.vw-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.vw-page-inner{padding:18px 14px 60px}.vw-hero{padding:18px 16px}.vw-hero-title{font-size:23px}.vw-modal-head,.vw-modal-body,.vw-modal-foot{padding-left:16px;padding-right:16px}.vw-backdrop{padding:10px}.vw-prompt-body{max-height:30vh}.vw-question-list{grid-template-columns:1fr}}

    /* ---- v0.2.2 glass theme (scoped to the workshop panel) ---- */
    .vw-backdrop{background:rgba(8,20,27,.34);backdrop-filter:blur(5px) saturate(1.05);-webkit-backdrop-filter:blur(5px) saturate(1.05)}
    .vw-modal{background:color-mix(in srgb,var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1,#fff)) 92%,transparent);border-color:rgba(255,255,255,.45);box-shadow:0 30px 90px rgba(5,17,24,.34);backdrop-filter:blur(24px) saturate(1.15);-webkit-backdrop-filter:blur(24px) saturate(1.15)}
    .vw-page{
      --vw-ink:#1a2c2f;--vw-ink-soft:#405658;--vw-muted:#607679;
      --vw-gold:#a77c42;--vw-gold-bright:#d8b57c;--vw-gold-soft:rgba(190,155,95,.18);
      --vw-glass:rgba(248,251,250,.48);--vw-glass-strong:rgba(248,251,250,.66);--vw-glass-soft:rgba(248,251,250,.28);--vw-glass-border:rgba(255,255,255,.66);
      --vw-field:rgba(255,255,255,.42);--vw-field-focus:rgba(255,255,255,.62);--vw-chip:rgba(255,255,255,.32);--vw-chip-active:rgba(255,255,255,.70);
      --vw-card:rgba(255,255,255,.34);--vw-card-hover:rgba(255,255,255,.50);
      --vw-shadow:0 20px 56px rgba(28,54,62,.14);--vw-shadow-soft:0 8px 24px rgba(28,54,62,.09);
      --vw-danger:#9f3d33;--vw-pending-bg:rgba(231,244,235,.55);--vw-pending-border:rgba(98,150,121,.55);
      position:relative;height:100%;overflow:auto;box-sizing:border-box;color:var(--vw-ink);
      background-color:#dfeaf0;background-image:linear-gradient(180deg,rgba(245,250,251,.46),rgba(237,244,247,.25) 40%,rgba(233,242,245,.44)),var(--vw-bg-url);
      background-size:cover;background-position:center;background-repeat:no-repeat;background-attachment:fixed;
    }
    .vw-page[data-bg-tone="dark"]{
      --vw-ink:#f5f0e3;--vw-ink-soft:#dde4df;--vw-muted:#b9c8c6;
      --vw-gold:#e2c486;--vw-gold-bright:#f3dba8;--vw-gold-soft:rgba(226,196,134,.14);
      --vw-glass:rgba(17,30,40,.50);--vw-glass-strong:rgba(19,33,44,.68);--vw-glass-soft:rgba(19,33,44,.30);--vw-glass-border:rgba(255,235,200,.20);
      --vw-field:rgba(255,255,255,.08);--vw-field-focus:rgba(255,255,255,.13);--vw-chip:rgba(255,255,255,.08);--vw-chip-active:rgba(255,255,255,.16);
      --vw-card:rgba(255,255,255,.055);--vw-card-hover:rgba(255,255,255,.10);
      --vw-shadow:0 22px 60px rgba(2,8,14,.38);--vw-shadow-soft:0 8px 24px rgba(2,8,14,.26);
      --vw-danger:#f0a59b;--vw-pending-bg:rgba(45,85,71,.42);--vw-pending-border:rgba(139,190,157,.46);
      background-image:linear-gradient(180deg,rgba(6,14,23,.42),rgba(8,20,30,.24) 44%,rgba(5,13,22,.50)),var(--vw-bg-url);
    }
    .vw-page[data-bg-custom="true"]{background-image:linear-gradient(180deg,rgba(244,248,249,.56),rgba(240,246,248,.42) 48%,rgba(233,241,244,.58)),var(--vw-bg-url)}
    .vw-page .vw-page-inner{max-width:1180px;padding:34px 32px 86px;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
    .vw-page .vw-hero{
      padding:28px 34px 30px;border:1px solid var(--vw-glass-border);border-radius:24px;
      background:radial-gradient(560px 240px at 92% -12%,var(--vw-gold-soft),transparent 70%),linear-gradient(135deg,var(--vw-glass-strong),var(--vw-glass) 54%,var(--vw-glass-soft));
      box-shadow:var(--vw-shadow);backdrop-filter:blur(22px) saturate(1.25);-webkit-backdrop-filter:blur(22px) saturate(1.25);
    }
    .vw-page .vw-hero-top{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:8px}
    .vw-page .vw-hero-kicker{margin-bottom:0;font-size:10.5px;font-weight:700;letter-spacing:.24em;color:var(--vw-gold);font-family:Georgia,"Times New Roman",serif}
    .vw-page .vw-hero-title{font-family:"Songti SC","STSong","Noto Serif SC","Source Han Serif SC","SimSun",serif;font-size:38px;font-weight:700;letter-spacing:.08em;line-height:1.24;gap:12px;color:var(--vw-ink);text-shadow:0 1px 0 rgba(255,255,255,.24)}
    .vw-page[data-bg-tone="dark"] .vw-hero-title{text-shadow:0 2px 12px rgba(0,0,0,.35)}
    .vw-page .vw-hero-star{color:var(--vw-gold);font-size:21px;line-height:1}
    .vw-page .vw-hero-desc{margin-top:12px;max-width:830px;color:var(--vw-ink-soft);font-size:13.5px;line-height:1.85}
    .vw-page .vw-hero-meta{margin-top:17px;gap:8px}
    .vw-page .vw-badge{border:1px solid var(--vw-glass-border);background:var(--vw-chip);color:var(--vw-ink);height:24px;padding:0 10px;font-size:11px;font-weight:600;letter-spacing:.02em;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
    .vw-page .vw-badge-muted{background:var(--vw-glass-soft);color:var(--vw-ink-soft)}
    .vw-bg-trigger{display:inline-flex;align-items:center;gap:9px;height:38px;padding:0 14px 0 6px;border:1px solid var(--vw-glass-border);border-radius:999px;background:var(--vw-glass-strong);color:var(--vw-ink);font:inherit;font-size:12px;line-height:1;cursor:pointer;box-shadow:var(--vw-shadow-soft);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);transition:transform .18s ease,border-color .18s ease,background .18s ease}
    .vw-bg-trigger:hover{border-color:var(--vw-gold);background:var(--vw-field-focus);transform:translateY(-1px)}
    .vw-bg-trigger:focus-visible{outline:2px solid var(--vw-gold);outline-offset:2px}
    .vw-bg-trigger-swatch{width:36px;height:26px;border-radius:999px;background-size:cover;background-position:center;border:1px solid rgba(255,255,255,.55);box-shadow:inset 0 0 0 1px rgba(15,40,44,.08)}
    .vw-bg-trigger-name{color:var(--vw-ink-soft);font-weight:600}
    .vw-page .vw-btn{border:1px solid var(--vw-glass-border);border-radius:12px;background:var(--vw-chip);color:var(--vw-ink);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 2px 8px rgba(28,55,58,.06);transition:background .16s ease,border-color .16s ease,transform .12s ease,box-shadow .16s ease}
    .vw-page .vw-btn:hover{border-color:var(--vw-gold);background:var(--vw-chip-active);color:var(--vw-ink);box-shadow:0 5px 14px rgba(28,55,58,.10)}
    .vw-page .vw-btn:focus-visible{outline:2px solid var(--vw-gold);outline-offset:2px}
    .vw-page .vw-btn-primary{border-color:rgba(255,255,255,.24);background:linear-gradient(135deg,#2e5d58,#1d3f3e);color:#f8f4e8;box-shadow:0 10px 24px rgba(18,50,48,.25)}
    .vw-page .vw-btn-primary:hover{border-color:var(--vw-gold-bright);background:linear-gradient(135deg,#386e68,#244b49);color:#fff;filter:none;box-shadow:0 12px 28px rgba(18,50,48,.32)}
    .vw-page .vw-btn-ghost{border-color:transparent;background:transparent;box-shadow:none;color:var(--vw-ink-soft)}
    .vw-page .vw-btn-ghost:hover{border-color:var(--vw-glass-border);background:var(--vw-chip);color:var(--vw-ink);box-shadow:none}
    .vw-page .vw-btn-danger{color:var(--vw-danger)}
    .vw-page .vw-btn-danger:hover{color:var(--vw-danger);border-color:color-mix(in srgb,var(--vw-danger) 45%,transparent)}
    .vw-page .vw-input,.vw-page .vw-textarea,.vw-page .vw-select,.vw-page .vw-search{border:1px solid var(--vw-glass-border);background:var(--vw-field);color:var(--vw-ink);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:inset 0 1px 0 rgba(255,255,255,.22)}
    .vw-page .vw-textarea{border-radius:15px;padding:14px 16px;font-size:13.5px;line-height:1.8;resize:vertical}
    .vw-page .vw-input::placeholder,.vw-page .vw-textarea::placeholder,.vw-page .vw-search::placeholder{color:var(--vw-muted);opacity:.82}
    .vw-page .vw-input:focus,.vw-page .vw-textarea:focus,.vw-page .vw-select:focus,.vw-page .vw-search:focus{outline:0;border-color:var(--vw-gold);background:var(--vw-field-focus);box-shadow:0 0 0 3px var(--vw-gold-soft),inset 0 1px 0 rgba(255,255,255,.24)}
    .vw-page .vw-select,.vw-page .vw-search{border-radius:12px}
    .vw-page .vw-select{padding:0 12px}
    .vw-page .vw-select option{background:#f5f7f4;color:#1d2c2f}
    .vw-page[data-bg-tone="dark"] .vw-select option{background:#172733;color:#f2eee3}
    .vw-page .vw-studio-card{
      margin-top:22px;padding:24px 26px 23px;border:1px solid var(--vw-glass-border);border-radius:22px;
      background:linear-gradient(142deg,var(--vw-glass-strong),var(--vw-glass));box-shadow:var(--vw-shadow);
      backdrop-filter:blur(22px) saturate(1.2);-webkit-backdrop-filter:blur(22px) saturate(1.2);
    }
    .vw-page .vw-studio-head{margin-bottom:13px}
    .vw-page .vw-studio-title,.vw-page .vw-panel-title{font-family:"Songti SC","STSong","Noto Serif SC","SimSun",serif;font-size:20px;font-weight:700;letter-spacing:.07em;color:var(--vw-ink)}
    .vw-page .vw-studio-sub{color:var(--vw-ink-soft);font-size:12.5px;line-height:1.75;margin-top:5px}
    .vw-page .vw-studio-input{min-height:100px;max-height:240px}
    .vw-page .vw-studio-bar{margin-top:12px;align-items:flex-end}
    .vw-page .vw-label{color:var(--vw-ink-soft);font-size:12px;letter-spacing:.03em}
    .vw-page .vw-small,.vw-page .vw-footnote,.vw-page .vw-count{color:var(--vw-ink-soft)}
    .vw-page .vw-footnote{line-height:1.75}
    .vw-page .vw-studio-pending{border:1px solid var(--vw-pending-border);border-radius:13px;background:var(--vw-pending-bg);color:var(--vw-ink);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
    .vw-page .vw-stats{gap:14px;margin:20px 0 22px}
    .vw-page .vw-stat{
      padding:18px 19px 16px;border:1px solid var(--vw-glass-border);border-radius:19px;
      background:linear-gradient(145deg,var(--vw-glass-strong),var(--vw-glass));box-shadow:var(--vw-shadow-soft);
      backdrop-filter:blur(18px) saturate(1.2);-webkit-backdrop-filter:blur(18px) saturate(1.2);
      transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease;
    }
    .vw-page .vw-stat:hover{transform:translateY(-2px);border-color:var(--vw-gold);box-shadow:0 12px 30px rgba(28,54,62,.15)}
    .vw-page .vw-stat-value{font-family:Georgia,"Times New Roman",serif;font-size:29px;font-weight:600;letter-spacing:-.01em;color:var(--vw-ink);line-height:1.15}
    .vw-page .vw-stat-label{margin-top:7px;color:var(--vw-ink-soft);font-size:12px;letter-spacing:.02em}
    .vw-page .vw-panel-card{
      padding:23px 25px 25px;border:1px solid var(--vw-glass-border);border-radius:22px;
      background:linear-gradient(145deg,var(--vw-glass-strong),var(--vw-glass));box-shadow:var(--vw-shadow);
      backdrop-filter:blur(22px) saturate(1.2);-webkit-backdrop-filter:blur(22px) saturate(1.2);
    }
    .vw-page .vw-panel-head{margin-bottom:17px}
    .vw-page .vw-tabs{border:1px solid var(--vw-glass-border);border-radius:13px;padding:4px;background:var(--vw-chip);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
    .vw-page .vw-tab{height:30px;border-radius:9px;color:var(--vw-ink-soft)}
    .vw-page .vw-tab:hover{color:var(--vw-ink)}
    .vw-page .vw-tab-active{background:var(--vw-chip-active);color:var(--vw-ink);font-weight:650;box-shadow:0 3px 10px rgba(24,48,54,.10)}
    .vw-page .vw-toolbar{gap:9px;margin-bottom:15px}
    .vw-page .vw-card{
      padding:15px 15px 14px;border:1px solid var(--vw-glass-border);border-radius:17px;
      background:linear-gradient(155deg,var(--vw-card),transparent);box-shadow:0 4px 16px rgba(32,60,68,.06);
      backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px);
      transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease,background .18s ease;
    }
    .vw-page .vw-card:hover{transform:translateY(-2px);border-color:var(--vw-gold);background:var(--vw-card-hover);box-shadow:0 14px 30px rgba(28,54,62,.15)}
    .vw-page .vw-card-title{color:var(--vw-ink);font-size:14px;letter-spacing:.01em}
    .vw-page .vw-card-desc{color:var(--vw-ink-soft);font-size:12.5px;line-height:1.7}
    .vw-page .vw-card-code{color:var(--vw-muted)}
    .vw-page .vw-card .vw-badge{height:22px;background:var(--vw-chip);border-color:var(--vw-glass-border);color:var(--vw-ink-soft);backdrop-filter:none;-webkit-backdrop-filter:none}
    .vw-page .vw-empty{border:1px dashed var(--vw-glass-border);background:var(--vw-glass-soft);color:var(--vw-ink-soft)}
    .vw-page .vw-loading-title{color:var(--vw-ink)}
    .vw-page .vw-loading-sub{color:var(--vw-ink-soft)}
    .vw-page .vw-spinner{border-color:var(--vw-gold-soft);border-top-color:var(--vw-gold)}
    .vw-page .vw-error-box{background:rgba(159,61,51,.10);border-color:rgba(159,61,51,.42);color:var(--vw-danger);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
    .vw-page[data-bg-tone="dark"] .vw-error-box{background:rgba(120,39,31,.30);border-color:rgba(240,165,155,.42);color:#ffd2ca}
    .vw-bg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px}
    .vw-bg-card{position:relative;padding:7px 7px 9px;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.32));border-radius:15px;background:var(--dsw-alias-bg-layer-2,rgba(148,163,184,.06));transition:border-color .16s ease,box-shadow .16s ease,transform .16s ease}
    .vw-bg-card:hover{transform:translateY(-2px);border-color:var(--dsw-alias-brand-primary,#3b82f6)}
    .vw-bg-card[data-selected="true"]{border-color:var(--dsw-alias-brand-primary,#2563eb);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 22%,transparent)}
    .vw-bg-card-main{display:block;width:100%;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
    .vw-bg-card-main:disabled{opacity:.65;cursor:default}
    .vw-bg-card-main:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#2563eb);outline-offset:3px;border-radius:11px}
    .vw-bg-thumb{display:block;width:100%;aspect-ratio:16/9;border-radius:10px;background-size:cover;background-position:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25),0 6px 16px rgba(15,23,42,.15)}
    .vw-bg-name{display:block;margin-top:8px;padding:0 3px;font-size:12.5px;font-weight:650;line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .vw-bg-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:2px;padding:0 3px;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-bg-remove{position:absolute;top:12px;right:12px;height:25px;padding:0 9px;border:1px solid rgba(255,255,255,.42);border-radius:999px;background:rgba(13,24,32,.58);color:#fff;font:inherit;font-size:11px;line-height:1;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
    .vw-bg-remove:hover{background:rgba(140,45,38,.86)}
    .vw-bg-remove:disabled{opacity:.5;cursor:default}
    .vw-bg-upload{display:flex;align-items:center;gap:13px;margin-top:15px;padding:14px 16px;border:1px dashed var(--dsw-alias-border-l2,rgba(148,163,184,.55));border-radius:15px;background:var(--dsw-alias-bg-layer-2,rgba(148,163,184,.05));cursor:pointer;transition:border-color .16s ease,background .16s ease}
    .vw-bg-upload:hover{border-color:var(--dsw-alias-brand-primary,#2563eb);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 6%,transparent)}
    .vw-bg-upload[data-disabled="true"]{opacity:.55;cursor:default}
    .vw-bg-upload-plus{flex:0 0 auto;width:38px;height:38px;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 12%,transparent);color:var(--dsw-alias-brand-primary,#2563eb);font-size:21px;line-height:1}
    .vw-bg-upload-title{display:block;font-size:13px;font-weight:650;line-height:1.5}
    .vw-bg-dialog-note{margin-top:13px}
    @media (max-width:820px){
      .vw-page .vw-page-inner{padding:22px 18px 66px}
      .vw-page .vw-hero{padding:22px 22px 24px;border-radius:20px}
      .vw-page .vw-hero-title{font-size:31px}
      .vw-page .vw-studio-card,.vw-page .vw-panel-card{padding:18px 17px;border-radius:19px}
      .vw-page .vw-stats{gap:10px}
      .vw-page .vw-stat{padding:15px 14px 14px;border-radius:16px}
      .vw-page .vw-stat-value{font-size:25px}
    }
    @media (max-width:720px){
      .vw-page .vw-page-inner{padding:16px 12px 58px}
      .vw-page .vw-hero{padding:18px 16px 20px}
      .vw-page .vw-hero-title{font-size:27px}
      .vw-page .vw-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
      .vw-page .vw-panel-head{align-items:flex-start}
    }
    @media (max-width:480px){
      .vw-page .vw-hero-top{align-items:flex-start}
      .vw-bg-trigger{height:34px;font-size:11.5px}
      .vw-bg-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
    }
    @media (prefers-reduced-motion:reduce){.vw-page .vw-stat,.vw-page .vw-card,.vw-bg-card,.vw-bg-trigger{transition:none}.vw-page .vw-stat:hover,.vw-page .vw-card:hover,.vw-bg-card:hover,.vw-bg-trigger:hover{transform:none}}
    `

    // ------------------------------------------------------------- shared bits
    function Modal({ title, subtitle, onClose, children, footer, small, busy, zIndex }) {
      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape' && !busy && onClose) { event.stopPropagation(); onClose() }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [onClose, busy])
      const style = zIndex ? { zIndex } : undefined
      return createPortal(
        h('div', {
          className: 'vw-backdrop',
          style,
          onMouseDown: (event) => { if (event.target === event.currentTarget && !busy && onClose) onClose() },
        }, h('div', { className: `vw-modal${small ? ' vw-modal-sm' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
          h('div', { className: 'vw-modal-head' },
            h('div', { style: { minWidth: 0 } },
              h('div', { className: 'vw-modal-title' }, title),
              subtitle ? h('div', { className: 'vw-modal-sub' }, subtitle) : null),
            onClose ? h('button', { type: 'button', className: 'vw-close', 'aria-label': '关闭', disabled: busy, onClick: onClose }, '×') : null),
          h('div', { className: 'vw-modal-body' }, children),
          footer ? h('div', { className: 'vw-modal-foot' }, footer) : null)),
        document.body,
      )
    }

    function StarIcon({ size = 14 }) {
      return h('span', { className: 'vw-tool-star', 'aria-hidden': 'true', style: { fontSize: size } }, '✦')
    }

    function PanelIcon({ size = 22, active }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true', style: { display: 'block' } },
        h('path', { d: 'M5 4.5h11.5A2.5 2.5 0 0 1 19 7v10a2.5 2.5 0 0 1-2.5 2.5H5z', stroke: 'currentColor', strokeWidth: active ? 1.9 : 1.6, strokeLinejoin: 'round' }),
        h('path', { d: 'M8 8.5h6M8 12h6M8 15.5h3.5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
        h('path', { d: 'M19 12l1.2-2.4L22 12l-1.8 1.6z', fill: 'currentColor', opacity: .85 }))
    }

    function ToastHost({ sessionId, inputActions, draft, simple }) {
      const toast = useStore((s) => s.toast)
      if (!toast) return null
      const undo = !simple && toast.undo && sessionId && inputActions && toast.undo.sessionId === sessionId ? toast.undo : null
      const onUndo = () => {
        if (!undo) return
        if (draft !== undo.applied) {
          showToast('error', '输入框已有新的改动，无法撤销。原文仍保留在输入框中，请手动恢复。')
          return
        }
        inputActions.setDraft(undo.previous)
        inputActions.persistDraft()
        showToast('success', '已撤销，恢复优化前的内容')
      }
      return createPortal(
        h('div', { className: 'vw-toast-wrap' },
          h('div', { className: `vw-toast vw-toast-${toast.kind}`, role: toast.kind === 'error' ? 'alert' : 'status' },
            h('span', { className: 'vw-toast-text' }, toast.text),
            undo ? h('button', { type: 'button', className: 'vw-toast-undo', onClick: onUndo }, '撤销') : null)),
        document.body,
      )
    }

    function SaveTemplateDialog({ initial, onClose, onSaved, sessionId }) {
      const [name, setName] = useState(initial.name || '')
      const [content, setContent] = useState(initial.content || '')
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const editing = Boolean(initial.id)
      const save = async () => {
        if (!name.trim()) { setError('请填写模板名称'); return }
        if (!content.trim()) { setError('模板内容不能为空'); return }
        setBusy(true); setError('')
        try {
          const data = await api('/user-templates/save', { method: 'POST', body: { id: initial.id || undefined, name, content } })
          replaceUserTemplate(data.item)
          showToast('success', editing ? '模板已更新' : '模板已保存到「我的模板」')
          if (onSaved) onSaved(data.item)
          onClose()
        } catch (err) {
          setError(err.message || '保存模板失败')
        } finally { setBusy(false) }
      }
      return h(Modal, {
        title: editing ? '编辑模板' : '保存为我的模板',
        subtitle: '保存在 DSH 主机侧的插件存储中，不写入浏览器 localStorage。',
        onClose: busy ? null : onClose, small: true, busy, zIndex: 10050,
      }, h('div', null,
        error ? h('div', { className: 'vw-error-box', style: { marginBottom: 12 } }, error) : null,
        h('div', { className: 'vw-field' },
          h('label', { className: 'vw-label', htmlFor: 'vw-template-name' }, '模板名称'),
          h('input', { id: 'vw-template-name', className: 'vw-input', value: name, maxLength: 120, placeholder: '例如：我的赛博朋克角色模板', onChange: (e) => setName(e.target.value), autoFocus: true })),
        h('div', { className: 'vw-field' },
          h('label', { className: 'vw-label', htmlFor: 'vw-template-content' }, '模板内容'),
          h('textarea', { id: 'vw-template-content', className: 'vw-textarea', value: content, maxLength: 50000, placeholder: '在这里写提示词模板或从输入框保存的草稿…', onChange: (e) => setContent(e.target.value) })),
        h('div', { className: 'vw-small' }, `模板只保存在你自己的 DSH 数据目录（${sessionId ? '同一主机' : '主机侧'}），不会上传到任何仓库。`)),
        h('div', { className: 'vw-modal-foot', style: { margin: '14px -22px -18px', paddingLeft: 22, paddingRight: 22 } },
          h('button', { type: 'button', className: 'vw-btn vw-btn-ghost', onClick: onClose, disabled: busy }, '取消'),
          h('button', { type: 'button', className: 'vw-btn vw-btn-primary', onClick: save, disabled: busy }, busy ? '保存中…' : editing ? '保存修改' : '保存模板')))
    }

    function TemplateCard({ template, onInject, onOptimize, onEdit, onDelete, onDuplicate }) {
      const kindLabel = template.kind === 'skill' ? '技能入口' : template.kind === 'card' ? (template.categoryLabel || '提示词卡') : '我的模板'
      return h('div', { className: 'vw-card' },
        h('div', { className: 'vw-card-top' },
          h('span', { className: `vw-badge${template.kind === 'user' ? ' vw-badge-muted' : ''}` }, kindLabel),
          template.code ? h('span', { className: 'vw-card-code' }, template.code) : null,
          template.kind === 'user' ? h('span', { className: 'vw-badge vw-badge-muted' }, '自定义') : null),
        h('div', { className: 'vw-card-title' }, template.title || template.name || '(未命名模板)'),
        h('div', { className: 'vw-card-desc' }, templateSummary(template)),
        h('div', { className: 'vw-card-actions' },
          h('button', { type: 'button', className: 'vw-btn vw-btn-primary vw-btn-sm', onClick: () => onInject(template) }, '注入'),
          h('button', { type: 'button', className: 'vw-btn vw-btn-sm', onClick: () => onOptimize(template) }, '优化'),
          template.kind === 'user' && onEdit ? h('button', { type: 'button', className: 'vw-btn vw-btn-sm vw-btn-ghost', onClick: () => onEdit(template) }, '编辑') : null,
          template.kind === 'user' && onDuplicate ? h('button', { type: 'button', className: 'vw-btn vw-btn-sm vw-btn-ghost', onClick: () => onDuplicate(template) }, '复制') : null,
          template.kind === 'user' && onDelete ? h('button', { type: 'button', className: 'vw-btn vw-btn-sm vw-btn-ghost vw-btn-danger', onClick: () => onDelete(template) }, '删除') : null))
    }

    function TemplateBrowser({ onInject, onOptimize, onEdit, onDelete, onDuplicate, onSaveCurrent, onNew, compact }) {
      const library = useStore((s) => s.library)
      const loading = useStore((s) => s.libraryLoading)
      const error = useStore((s) => s.libraryError)
      const [tab, setTab] = useState('builtin')
      const [search, setSearch] = useState('')
      const [category, setCategory] = useState('all')
      useEffect(() => { ensureLibrary().catch(() => {}) }, [])
      const skills = library ? library.skills || [] : []
      const cards = library ? library.cards || [] : []
      const userTemplates = library ? library.userTemplates || [] : []
      const builtins = [...skills, ...cards]
      const source = tab === 'builtin' ? builtins : userTemplates
      const categoryMap = new Map()
      for (const template of builtins) categoryMap.set(template.category, template.categoryLabel || template.category)
      const categories = Array.from(categoryMap.entries())
      const tokens = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
      const filtered = source.filter((template) => {
        if (tab === 'builtin' && category !== 'all' && template.category !== category) return false
        if (tokens.length === 0) return true
        const haystack = [template.title, template.name, template.code, template.description, template.categoryLabel, (template.tags || []).join(' '), String(template.content || '').slice(0, 3000)].filter(Boolean).join('\n').toLowerCase()
        return tokens.every((token) => haystack.includes(token))
      })
      if (loading && !library) {
        return h('div', { className: 'vw-loading' }, h('span', { className: 'vw-spinner' }), h('div', null, h('div', { className: 'vw-loading-title' }, '正在读取模板库…'), h('div', { className: 'vw-loading-sub' }, '从插件内置内容中加载技能入口与提示词卡。')))
      }
      if (error && !library) {
        return h('div', { className: 'vw-error-box' },
          h('div', null, error),
          h('div', { style: { marginTop: 9 } }, h('button', { type: 'button', className: 'vw-btn vw-btn-sm', onClick: () => ensureLibrary(true).catch(() => {}) }, '重试')))
      }
      return h('div', null,
        h('div', { className: 'vw-toolbar' },
          h('div', { className: 'vw-tabs' },
            h('button', { type: 'button', className: `vw-tab${tab === 'builtin' ? ' vw-tab-active' : ''}`, onClick: () => setTab('builtin') }, `内置模板（${builtins.length}）`),
            h('button', { type: 'button', className: `vw-tab${tab === 'my' ? ' vw-tab-active' : ''}`, onClick: () => setTab('my') }, `我的模板（${userTemplates.length}）`)),
          h('input', { className: 'vw-search', type: 'search', value: search, placeholder: '搜索标题、编号、标签或内容…', 'aria-label': '搜索模板', onChange: (e) => setSearch(e.target.value) }),
          tab === 'builtin' ? h('select', { className: 'vw-select', value: category, 'aria-label': '按分类筛选', onChange: (e) => setCategory(e.target.value) },
            h('option', { value: 'all' }, '全部分类'),
            categories.map(([value, label]) => h('option', { key: value, value }, label))) : null,
          onNew ? h('button', { type: 'button', className: 'vw-btn vw-btn-sm', onClick: onNew }, '＋ 新建模板') : null),
        h('div', { className: 'vw-count' }, `显示 ${filtered.length} 个模板${tab === 'builtin' ? `：${skills.length} 个技能入口 + ${cards.length} 张提示词卡` : ''}`),
        filtered.length === 0
          ? h('div', { className: 'vw-empty' },
            tab === 'my' && userTemplates.length === 0 ? '还没有自己的模板。把常用提示词保存下来，下次就能一键注入输入框。' : '没有找到匹配的模板，换一个关键词或分类试试。',
            tab === 'my' && onSaveCurrent ? h('div', { style: { marginTop: 10 } }, h('button', { type: 'button', className: 'vw-btn vw-btn-primary vw-btn-sm', onClick: onSaveCurrent }, '保存当前草稿为模板')) : null)
          : h('div', { className: 'vw-grid' },
            filtered.map((template) => h(TemplateCard, {
              key: `${tab}-${template.id}`, template,
              onInject, onOptimize,
              onEdit: tab === 'my' ? onEdit : null,
              onDelete: tab === 'my' ? onDelete : null,
              onDuplicate: tab === 'my' ? onDuplicate : null,
            }))),
        compact && onSaveCurrent ? h('div', { className: 'vw-modal-foot', style: { margin: '14px -22px -18px', paddingLeft: 22, paddingRight: 22 } },
          h('button', { type: 'button', className: 'vw-btn vw-btn-ghost', onClick: onSaveCurrent }, '保存当前草稿为模板')) : null)
    }

    // ---------------------------------------------------------- composer tools
    function InputTools({ sessionId, inputActions, useInput }) {
      const draft = useInput((s) => s.draft)
      const draftRef = useRef(draft)
      draftRef.current = draft
      const actionsRef = useRef(inputActions)
      actionsRef.current = inputActions
      const pending = useStore((s) => s.pending)
      const busyForThis = useStore((s) => s.busy && s.busySession === sessionId)
      const outputMode = useStore((s) => s.outputMode)
      const toolsRef = useRef(null)

      // Consume work queued by the main panel once the conversation composer is mounted.
      useEffect(() => {
        if (!pending) return
        let cancelled = false
        let timer = null
        let attempts = 0
        const tryConsume = () => {
          if (cancelled) return
          const work = store.state.pending
          if (!work) return
          const root = toolsRef.current
          const visible = root && (typeof root.getClientRects !== 'function' || root.getClientRects().length > 0)
          if (!visible && attempts < 15) {
            attempts += 1
            timer = setTimeout(tryConsume, 200)
            return
          }
          if (!visible) return
          const actions = actionsRef.current
          const currentDraft = draftRef.current
          if (work.type === 'fill') {
            store.set({ pending: null })
            const content = typeof work.content === 'string' ? work.content.trim() : ''
            if (!content) {
              showToast('error', '没有可填入的内容，请回到工坊重新生成预案。')
              return
            }
            const append = Boolean(work.append)
            const next = append && currentDraft.trim() ? `${currentDraft.replace(/\s+$/, '')}\n\n${content}` : content
            // Notify before touching the composer draft: switching from the
            // workshop panel can replace the composer instance immediately, so
            // any toast registered afterwards could be lost with that instance.
            showToast(
              'success',
              append && currentDraft.trim() ? `已追加${work.label || '内容'}到输入框` : `已把${work.label || '内容'}填入输入框`,
              { sessionId, previous: currentDraft, applied: next },
            )
            actions.setDraft(next)
            actions.persistDraft()
            return
          }
          if (work.type === 'inject') {
            store.set({ pending: null })
            actions.setDraft(work.content)
            actions.persistDraft()
            if (work.templateId) recordTemplateUse(work.templateId)
            showToast('success', `已注入模板「${work.templateName || '未命名'}」`, { sessionId, previous: currentDraft, applied: work.content })
            return
          }
          if (work.type === 'optimize') {
            store.set({ pending: null })
            const text = work.useCurrentDraft ? currentDraft : work.text
            if (!text || !text.trim()) {
              showToast('error', '请先在输入框写一句需求，再选择这个技能进行优化。')
              return
            }
            runOptimize({
              text, skill: work.skill || 'auto', templateName: work.templateName, templateContent: work.templateContent,
              templateId: work.templateId, sessionId, inputActions: actions,
            })
          }
        }
        timer = setTimeout(tryConsume, 120)
        return () => { cancelled = true; if (timer) clearTimeout(timer) }
      }, [pending, sessionId])

      const onOptimize = () => {
        if (!draft.trim()) { showToast('error', '请先在输入框写入提示词；优化不会修改输入框原文，除非你点击替换或追加。'); return }
        runOptimize({ text: draft, skill: 'auto', sessionId, inputActions })
      }
      const openTemplates = () => store.set({ picker: { sessionId } })

      return h('div', { className: 'vw-tools', ref: toolsRef, 'data-voyageur-workshop': 'tools' },
        h('button', { type: 'button', className: 'vw-tool-btn', title: '调用 Voyageur 技能优化输入框中的提示词', onClick: onOptimize, disabled: busyForThis }, h(StarIcon), '提示词优化'),
        h('select', {
          className: 'vw-tool-select',
          value: outputMode,
          disabled: busyForThis,
          'aria-label': '优化模式',
          title: '自动：默认输出简单生图提示词；包含“设定表/三视图/完整方案”等需求时生成完整方案。也可以手动指定。',
          onChange: (event) => store.set({ outputMode: event.target.value }),
        },
          h('option', { value: 'auto' }, '自动'),
          h('option', { value: 'simple' }, '简单生图'),
          h('option', { value: 'sheet' }, '完整设定表')),
        h('button', { type: 'button', className: 'vw-tool-btn', title: '打开模板库，注入或优化提示词', onClick: openTemplates }, '模板'))
    }

    // ---------------------------------------------------------- composer dialog
    function TemplatePicker({ picker, draft, onClose, onInject, onOptimize, onSaveCurrent, onEdit, onDelete, onDuplicate }) {
      const library = useStore((s) => s.library)
      return h(Modal, {
        title: '从模板开始',
        subtitle: '内置模板来自 9 个 Voyageur 技能入口与 73 张提示词卡；也可以使用你自己的模板。注入会替换输入框，优化会读取当前草稿并用对应规则生成候选结果。',
        onClose, busy: false,
      }, h(TemplateBrowser, {
        compact: true,
        onInject, onOptimize, onEdit, onDelete, onDuplicate,
        onSaveCurrent,
      }))
    }

    function ResultDialog({ result, busy, draft, onClose, onReplace, onAppend, onRetry, onCopy, onRegenerate, onModeChange, surface = 'composer' }) {
      const [responses, setResponses] = useState({})
      useEffect(() => { setResponses({}) }, [result])
      const studio = surface === 'studio'
      const outputMode = result.outputMode === 'sheet' ? 'sheet' : 'simple'
      const isSheet = outputMode === 'sheet'
      const modeLabel = isSheet ? '完整设定表' : '简单生图'
      const expansionLabel = result.mode === 'expand' ? '短句扩写' : '结构整理'
      const skillTitle = result.skill && (result.skill.title || result.skill.name) || result.skill && result.skill.name || '通用'
      const totalTokens = result.usage ? (result.usage.totalTokens || ((result.usage.inputTokens || 0) + (result.usage.outputTokens || 0))) : 0
      const modelText = result.provider && result.model ? `${result.provider} / ${result.model}` : ''
      const original = String(result.original || draft || '')
      const promptZh = typeof result.promptZh === 'string' ? result.promptZh.trim() : ''
      const promptEn = typeof result.promptEn === 'string' ? result.promptEn.trim() : ''
      const negativePrompt = typeof result.negativePrompt === 'string' ? result.negativePrompt.trim() : ''
      const keywords = Array.isArray(result.keywords) ? result.keywords.map((item) => typeof item === 'string' ? item.trim() : '').filter(Boolean) : []
      const documentText = isSheet && typeof result.document === 'string' ? result.document.trim() : ''
      const fallbackRaw = result.parseFallback ? String(result.optimized || '').trim() : ''
      const hasStructured = Boolean(promptZh || promptEn || negativePrompt || keywords.length > 0 || documentText)
      const allText = [promptZh, promptEn ? `English Prompt:\n${promptEn}` : '', negativePrompt ? `负面提示词：${negativePrompt}` : '', keywords.length > 0 ? `关键词：${keywords.join(' / ')}` : '', documentText].filter(Boolean).join('\n\n')
      const questions = (Array.isArray(result.questions) ? result.questions : []).map((item) => {
        if (typeof item === 'string') return { question: item, options: [] }
        const question = item && typeof item.question === 'string' ? item.question : ''
        const rawOptions = item && Array.isArray(item.options) ? item.options : []
        const options = rawOptions.map((option) => {
          if (typeof option === 'string') return option
          if (option && typeof option === 'object') return option.label || option.value || option.text || ''
          return ''
        }).map((option) => String(option).trim()).filter(Boolean)
        return { question, options }
      }).filter((item) => item.question)
      const answerPayload = questions.map((item, index) => ({
        question: item.question,
        answer: String(responses[index] || '').trim(),
      })).filter((item) => item.answer)
      const answerCount = answerPayload.length
      const previousAnswers = Array.isArray(result.answers) ? result.answers : []
      const anchors = Array.isArray(result.anchors) ? result.anchors : []
      const defaults = Array.isArray(result.defaults) ? result.defaults : []
      const setResponse = (index, value) => setResponses((previous) => ({ ...previous, [index]: value }))
      const copySection = (text, label) => { if (text && !busy) onCopy(text, label) }
      const promptCard = (key, label, text, options = {}) => h('section', { key, className: `vw-prompt-card${options.primary ? ' vw-prompt-card-primary' : ''}` },
        h('div', { className: 'vw-prompt-head' },
          h('div', { className: 'vw-prompt-label' }, label, options.badge ? h('span', { className: 'vw-badge vw-badge-muted' }, options.badge) : null),
          options.copy === false ? null : h('button', { type: 'button', className: 'vw-btn vw-btn-sm vw-btn-ghost', onClick: () => copySection(text, label), disabled: busy, title: `只复制${label}` }, '复制')),
        h('pre', { className: `vw-prompt-body${options.doc ? ' vw-prompt-body-doc' : ''}` }, text))
      return h(Modal, {
        title: [
          h('span', { key: 't' }, studio ? '提示词预案预览' : '提示词优化结果'),
          h('span', { key: 's', className: 'vw-badge' }, result.skill && result.skill.title ? result.skill.title : skillTitle),
          h('span', { key: 'm', className: 'vw-badge vw-badge-muted' }, modeLabel),
          studio ? h('span', { key: 'p', className: 'vw-badge' }, '待确认') : null,
        ],
        subtitle: `${expansionLabel} · ${modelText}${modelText ? ' · ' : ''}${formatDuration(result.durationMs)}${totalTokens ? ` · ${formatNumber(totalTokens)} tokens` : ''}`,
        onClose: busy ? null : onClose, busy,
        footer: studio ? [
          h('button', { key: 'close', type: 'button', className: 'vw-btn vw-btn-ghost', onClick: onClose, disabled: busy }, '返回修改'),
          h('button', { key: 'append', type: 'button', className: 'vw-btn', onClick: onAppend, disabled: busy }, isSheet ? '确认追加完整方案' : '确认追加提示词'),
          h('button', { key: 'replace', type: 'button', className: 'vw-btn vw-btn-primary', onClick: onReplace, disabled: busy }, isSheet ? '确认填入完整方案' : '确认填入提示词'),
        ] : [
          h('button', { key: 'close', type: 'button', className: 'vw-btn vw-btn-ghost', onClick: onClose, disabled: busy }, '关闭'),
          h('button', { key: 'append', type: 'button', className: 'vw-btn', onClick: onAppend, disabled: busy }, isSheet ? '追加完整方案' : '追加提示词'),
          h('button', { key: 'replace', type: 'button', className: 'vw-btn vw-btn-primary', onClick: onReplace, disabled: busy }, isSheet ? '替换为完整方案' : '替换为提示词'),
        ],
      }, h('div', null,
        h('div', { className: 'vw-result-bar' },
          h('div', { className: 'vw-result-bar-left' },
            h('span', { className: 'vw-result-bar-label' }, '输出类型'),
            h('div', { className: 'vw-seg', role: 'group', 'aria-label': '输出类型' },
              h('button', { type: 'button', className: `vw-seg-btn${!isSheet ? ' vw-seg-btn-active' : ''}`, 'aria-pressed': !isSheet, disabled: busy, onClick: () => { if (isSheet) onModeChange('simple') } }, '简单生图'),
              h('button', { type: 'button', className: `vw-seg-btn${isSheet ? ' vw-seg-btn-active' : ''}`, 'aria-pressed': isSheet, disabled: busy, onClick: () => { if (!isSheet) onModeChange('sheet') } }, '完整设定表')),
            h('span', { className: 'vw-small' }, isSheet ? '方案正文与生图提示词分开显示。' : '只生成可复制提示词，不展开设定表或验收清单。')),
          h('button', { type: 'button', className: 'vw-btn vw-btn-sm', onClick: onRetry, disabled: busy }, busy ? [h('span', { key: 'sp', className: 'vw-spinner', style: { width: 12, height: 12 } }), '重新生成中…'] : '重新生成')),
        questions.length > 0 ? h('div', { className: 'vw-confirm-panel' },
          h('div', { className: 'vw-confirm-head' },
            h('div', { className: 'vw-confirm-title' }, `还需确认 ${questions.length} 项`),
            h('span', { className: 'vw-badge' }, `${answerCount}/${questions.length} 已填写`)),
          h('div', { className: 'vw-question-list' }, questions.map((item, index) => h('div', { key: index, className: 'vw-question-card' },
            h('div', { className: 'vw-question-text' }, item.question),
            item.options.length > 0 ? h('div', { className: 'vw-choice-row' }, item.options.map((option, optionIndex) => {
              const selected = responses[index] === option
              return h('button', {
                key: optionIndex, type: 'button', className: `vw-choice${selected ? ' vw-choice-active' : ''}`,
                'aria-pressed': selected, disabled: busy,
                onClick: () => setResponse(index, selected ? '' : option),
              }, option)
            })) : null,
            h('input', {
              type: 'text', className: 'vw-input vw-question-input', value: responses[index] || '',
              placeholder: item.options.length > 0 ? '或者输入你自己的回答…' : '输入你的回答…',
              disabled: busy, 'aria-label': `回答：${item.question}`,
              onChange: (event) => setResponse(index, event.target.value),
            })))),
          h('div', { className: 'vw-confirm-actions' },
            h('span', { className: 'vw-small', style: { flex: '1 1 220px' } }, answerCount > 0
              ? '点右侧按钮后，你的回答会作为已确认要求交给辅助模型，结果仍先显示在预览里。'
              : '点选选项或自行填写；未回答的问题不会自动替你决定。'),
            h('button', {
              type: 'button', className: `vw-btn vw-btn-sm${answerCount > 0 ? ' vw-btn-primary' : ''}`,
              onClick: () => onRegenerate(answerPayload), disabled: busy || answerCount === 0,
              title: answerCount === 0 ? '请先选择一个选项或输入回答' : '把已填写的回答作为已确认要求重新生成',
            }, busy ? '正在重新生成…' : answerCount > 0 ? `按回答重新生成（${answerCount}）` : '按回答重新生成'))) : null,
        result.parseFallback ? h('div', { className: 'vw-error-box', style: { marginBottom: 10 } }, '模型没有返回约定的结构化结果，下面是原始返回。可以重新生成。') : null,
        result.promptMetaLeak ? h('div', { className: 'vw-error-box', style: { marginBottom: 10 } }, '模型仍把部分任务说明混进了提示词区块；这通常不是可直接使用的纯提示词。建议重新生成，或切到「完整设定表」查看完整方案。') : null,
        (result.partial || result.truncated) && !result.parseFallback ? h('div', { className: 'vw-error-box', style: { marginBottom: 10 } }, result.truncated ? '模型输出达到上限，已保留完整返回的部分；可重新生成，或在「完整设定表」模式下查看方案正文。' : '模型输出在中途结束，已保留完整返回的区块。') : null,
        h('div', { className: 'vw-result-layout' },
          h('div', { className: 'vw-side' },
            h('div', { className: 'vw-side-card' },
              h('div', { className: 'vw-block-title' }, `你的原文（${original.length} 字符）`),
              h('div', { className: 'vw-side-text' }, original || '（无）')),
            previousAnswers.length > 0 ? h('div', { className: 'vw-side-card vw-side-card-confirm' },
              h('div', { className: 'vw-block-title' }, '你已确认的回答'),
              h('div', { className: 'vw-answer-list' }, previousAnswers.map((item, index) => h('div', { key: index, className: 'vw-answer-item' },
                h('div', { className: 'vw-answer-q' }, item.question || '问题'),
                h('div', { className: 'vw-answer-a' }, `你的回答：${item.answer || ''}`))))) : null,
            anchors.length > 0 ? h('div', { className: 'vw-side-card' },
              h('div', { className: 'vw-block-title' }, '原文中的明确要求'),
              h('ul', { className: 'vw-list' }, anchors.map((item, index) => h('li', { key: index }, item)))) : null,
            defaults.length > 0 ? h('div', { className: 'vw-side-card' },
              h('div', { className: 'vw-block-title' }, 'AI 默认补全项'),
              h('div', { className: 'vw-small', style: { marginBottom: 6 } }, '这些是 AI 的建议，可替换，不属于你的原意。'),
              h('div', { className: 'vw-defaults' }, defaults.map((item, index) => h('div', { key: index, className: 'vw-default' },
                h('span', { className: 'vw-default-key' }, `${item.item || '补全'}：`), h('span', null, item.value))))) : null),
          h('div', { className: 'vw-output' },
            h('div', { className: 'vw-output-head' },
              h('div', { className: 'vw-output-title' }, isSheet ? '完整设定表方案' : '生图提示词'),
              h('button', { type: 'button', className: 'vw-btn vw-btn-sm', disabled: busy || !allText, onClick: () => copySection(allText, '全部结果') }, '复制全部')),
            fallbackRaw ? promptCard('fallback', '模型原始返回', fallbackRaw, { badge: '未结构化' }) : null,
            promptZh ? promptCard('zh', '中文提示词', promptZh, { primary: true }) : null,
            promptEn ? promptCard('en', 'English Prompt', promptEn) : null,
            negativePrompt ? promptCard('negative', '负面提示词', negativePrompt) : null,
            keywords.length > 0 ? h('section', { key: 'keywords', className: 'vw-prompt-card' },
              h('div', { className: 'vw-prompt-head' },
                h('div', { className: 'vw-prompt-label' }, '形象关键词', h('span', { className: 'vw-badge vw-badge-muted' }, `${keywords.length} 个`)),
                h('button', { type: 'button', className: 'vw-btn vw-btn-sm vw-btn-ghost', disabled: busy, onClick: () => copySection(keywords.join(' / '), '形象关键词') }, '复制')),
              h('div', { className: 'vw-keywords' }, keywords.map((item, index) => h('span', { key: index, className: 'vw-keyword' }, item)))) : null,
            documentText ? h('section', { key: 'document', className: 'vw-prompt-card' },
              h('div', { className: 'vw-prompt-head' },
                h('div', { className: 'vw-prompt-label' }, '完整方案正文', h('span', { className: 'vw-badge vw-badge-muted' }, '不属于生图提示词')),
                h('button', { type: 'button', className: 'vw-btn vw-btn-sm vw-btn-ghost', disabled: busy, onClick: () => copySection(documentText, '完整方案正文') }, '复制方案')),
              h('div', { className: 'vw-details' },
                h('details', { open: true },
                  h('summary', null, '展开 / 收起方案正文'),
                  h('pre', { className: 'vw-prompt-body vw-prompt-body-doc', style: { padding: 0, marginTop: 8 } }, documentText)))) : null,
            !hasStructured && !fallbackRaw ? h('div', { className: 'vw-empty' }, '模型没有返回可显示的内容，请重新生成。') : null)),
        h('div', { className: 'vw-footnote' }, studio
          ? (isSheet
            ? '当前只是预案预览，尚未写入输入框。点「确认填入完整方案」或「确认追加完整方案」后才会回到会话并写入；不会自动发送，写入后 9 秒内可撤销。'
            : '当前只是预案预览，尚未写入输入框。点「确认填入提示词」或「确认追加提示词」后才会回到会话并写入；不会自动发送，写入后 9 秒内可撤销。')
          : (isSheet
            ? '完整设定表模式下，替换/追加只写入「完整方案正文」，方便交给后续 AI；方案正文不是生图提示词。输入框不会自动发送，替换后 9 秒内可撤销。'
            : '简单生图模式下，替换/追加只写入纯生图提示词，不会把原文、方案或确认记录一起塞进去。输入框不会自动发送，替换后 9 秒内可撤销。'))))
    }

    function ClarifyDialog({ clarify, busy, activeRequest, onPick, onClose }) {
      const skillTitle = activeRequest && activeRequest.skill && activeRequest.skill !== 'auto' ? (activeRequest.skill) : ''
      return h(Modal, {
        title: '请选择要调用的技能',
        subtitle: clarify.question || '这个需求比较短或比较模糊，请选择一个技能来处理。',
        onClose: busy ? null : onClose, busy,
      }, h('div', null,
        busy ? h('div', { className: 'vw-loading' }, h('span', { className: 'vw-spinner' }), h('div', null, h('div', { className: 'vw-loading-title' }, '正在用所选技能生成优化结果…'), h('div', { className: 'vw-loading-sub' }, '结果先显示在预览中，输入框原文不会被改动。'))) : null,
        h('div', { className: 'vw-small', style: { marginTop: 2 } }, '如果你只是想让文字变整齐，可以选择「通用整理」；不确定就选一个最接近的，之后可以重新生成。'),
        h('div', { className: 'vw-options' },
          (clarify.options || []).map((option) => h('button', {
            key: option.skill, type: 'button', className: 'vw-option', disabled: busy,
            onClick: () => onPick(option),
          }, h('span', { className: 'vw-option-title' }, option.label || option.skill), option.description ? h('span', { className: 'vw-option-desc' }, option.description) : null))),
        h('div', { className: 'vw-footnote' }, '原文已保留。选择技能后会调用辅助模型，结果先显示在预览窗口中，只有你确认后才会回填输入框。')))
    }

    function InputOverlay({ sessionId, inputActions, useInput }) {
      const draft = useInput((s) => s.draft)
      const busyAll = useStore((s) => s.busy)
      const busySession = useStore((s) => s.busySession)
      const activeRequest = useStore((s) => s.activeRequest)
      const rawResult = useStore((s) => s.result)
      const rawClarify = useStore((s) => s.clarify)
      const rawPicker = useStore((s) => s.picker)
      const rawSave = useStore((s) => s.saveDialog)
      const result = rawResult && rawResult.sessionId === sessionId ? rawResult : null
      const clarify = rawClarify && rawClarify.sessionId === sessionId ? rawClarify : null
      const picker = rawPicker && rawPicker.sessionId === sessionId ? rawPicker : null
      const saveDialog = rawSave && rawSave.sessionId === sessionId ? rawSave : null
      const busy = busyAll && busySession === sessionId
      const applying = (text) => { inputActions.setDraft(text); inputActions.persistDraft() }
      const resultText = () => {
        if (!result) return ''
        if (result.outputMode === 'sheet') return result.document || result.promptZh || result.optimized || ''
        return result.promptZh || result.optimized || ''
      }
      const closeResult = () => { if (!busy) store.set({ result: null }) }
      const replace = () => {
        if (!result) return
        const previous = draft
        const text = resultText()
        if (!text) { showToast('error', '没有可替换的内容，请重新生成。'); return }
        applying(text)
        store.set({ result: null })
        showToast('success', result.outputMode === 'sheet' ? '已替换为完整方案' : '已替换输入框内容', { sessionId, previous, applied: text })
      }
      const append = () => {
        if (!result) return
        const previous = draft
        const text = resultText()
        if (!text) { showToast('error', '没有可追加的内容，请重新生成。'); return }
        const next = draft.trim() ? `${draft.replace(/\s+$/, '')}\n\n${text}` : text
        applying(next)
        store.set({ result: null })
        showToast('success', result.outputMode === 'sheet' ? '已追加完整方案' : '已追加到输入框末尾', { sessionId, previous, applied: next })
      }
      const retry = () => {
        if (!result || busy) return
        runOptimize({ ...result.request, sessionId, inputActions, keepResult: true })
      }
      const regenerateWithAnswers = (answers) => {
        if (!result || busy) return
        const merged = mergeAnswers(result.request.answers, answers)
        if (merged.length === 0) return
        runOptimize({ ...result.request, answers: merged, sessionId, inputActions, keepResult: true })
      }
      const copy = async (text, label) => {
        if (!result) return
        const value = typeof text === 'string' && text ? text : result.optimized
        try { await copyText(value); showToast('success', label ? `已复制${label}` : '已复制优化结果') }
        catch { showToast('error', '复制失败，请手动选择文本复制') }
      }
      const changeMode = (outputMode) => {
        if (!result || busy || result.outputMode === outputMode) return
        store.set({ outputMode })
        runOptimize({ ...result.request, outputMode, sessionId, inputActions, keepResult: true })
      }
      const pickSkill = (option) => {
        if (!clarify || busy) return
        runOptimize({ ...clarify.request, skill: option.skill, sessionId, inputActions, keepClarify: true })
      }
      const closeClarify = () => { if (!busy) store.set({ clarify: null }) }
      const closePicker = () => store.set({ picker: null })
      const pickerInject = (template) => {
        const previous = draft
        applying(template.content)
        recordTemplateUse(template.id)
        store.set({ picker: null })
        showToast('success', `已注入模板「${template.title || template.name || '未命名'}」`, { sessionId, previous, applied: template.content })
      }
      const pickerOptimize = (template) => {
        const isSkill = template.kind === 'skill'
        let text
        if (isSkill) {
          if (!draft.trim()) { showToast('error', '请先在输入框写一句需求，再选择这个技能进行优化。'); return }
          text = draft
        } else {
          text = draft.trim() ? draft : template.content
        }
        store.set({ picker: null })
        runOptimize({
          text, skill: isSkill ? template.skill : 'auto', templateName: template.title || template.name || '',
          templateContent: template.content, templateId: template.id, sessionId, inputActions,
        })
      }
      const pickerSave = () => {
        if (!draft.trim()) { showToast('error', '输入框为空，请先写入内容后再保存为模板。'); return }
        store.set({ picker: null, saveDialog: { sessionId, id: '', name: '', content: draft } })
      }
      const pickerEdit = (template) => store.set({ picker: null, saveDialog: { sessionId, id: template.id, name: template.name, content: template.content } })
      const closeSave = () => store.set({ saveDialog: null })

      return h(React.Fragment, null,
        h(ToastHost, { sessionId, inputActions, draft }),
        busy && !result && !clarify ? h(Modal, {
          title: '正在优化提示词…', subtitle: 'Voyageur 提示词工坊', small: true, busy: true,
        }, h('div', { className: 'vw-loading' }, h('span', { className: 'vw-spinner' }),
          h('div', null,
            h('div', { className: 'vw-loading-title' }, activeRequest && activeRequest.skill && activeRequest.skill !== 'auto' ? `正在按 ${activeRequest.skill} 的规则生成…` : '正在判断适用技能并生成优化结果…'),
            h('div', { className: 'vw-loading-sub' }, '只读取你输入框中的草稿。完成前不会改动输入框，也不会自动发送消息。')))) : null,
        result ? h(ResultDialog, { result, busy, draft, onClose: closeResult, onReplace: replace, onAppend: append, onRetry: retry, onCopy: copy, onRegenerate: regenerateWithAnswers, onModeChange: changeMode }) : null,
        clarify ? h(ClarifyDialog, { clarify, busy, activeRequest, onPick: pickSkill, onClose: closeClarify }) : null,
        picker ? h(TemplatePicker, {
          picker, draft, onClose: closePicker, onInject: pickerInject, onOptimize: pickerOptimize, onSaveCurrent: pickerSave,
          onEdit: pickerEdit, onDelete: deleteUserTemplate, onDuplicate: duplicateUserTemplate,
        }) : null,
        saveDialog ? h(SaveTemplateDialog, { initial: saveDialog, sessionId, onClose: closeSave }) : null)
    }

    // ------------------------------------------------------------- main panel
    class PanelErrorBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }
      static getDerivedStateFromError(error) {
        return { error }
      }
      componentDidCatch(error, info) {
        try { console.error('[voyageur-workshop] panel render failed', error, info) } catch { /* console may be unavailable */ }
        if (typeof window !== 'undefined') window.__VW_PANEL_ERROR__ = String((error && error.stack) || error)
      }
      render() {
        if (this.state.error) {
          const error = this.state.error
          return h('div', { className: 'vw-page', style: { padding: 24 } },
            h('div', { className: 'vw-error-box' },
              h('div', { style: { fontWeight: 600, marginBottom: 8 } }, '提示词工坊面板渲染失败，请把下面的信息反馈给维护者。'),
              h('div', null, String((error && error.message) || error)),
              h('pre', { style: { whiteSpace: 'pre-wrap', fontSize: 12, marginTop: 8, maxHeight: '45vh', overflow: 'auto' } }, String((error && error.stack) || error)),
              h('button', { type: 'button', className: 'vw-btn vw-btn-sm', style: { marginTop: 10 }, onClick: () => this.setState({ error: null }) }, '重试')))
        }
        return this.props.children
      }
    }

    function BackgroundDialog({ backgrounds, onClose, onChoose, onUpload, onDelete }) {
      const busy = Boolean(backgrounds.busy)
      const items = Array.isArray(backgrounds.items) ? backgrounds.items : []
      const error = backgrounds.error || ''
      const onChangeFile = (event) => {
        const file = event.target.files && event.target.files[0]
        event.target.value = ''
        if (file) onUpload(file)
      }
      return h(Modal, {
        title: '工坊背景',
        subtitle: '选一张内置国风山水，或导入自己的图片。背景保存在本机 DSH 插件存储中，只作用于提示词工坊。',
        onClose: busy ? null : onClose,
        busy,
        zIndex: 10040,
        footer: h('button', { type: 'button', className: 'vw-btn', onClick: onClose, disabled: busy }, '关闭'),
      },
        error ? h('div', { className: 'vw-error-box', style: { marginBottom: 12 } }, error) : null,
        h('div', { className: 'vw-bg-grid' },
          items.map((item) => {
            const selected = item.id === backgrounds.current
            return h('div', { key: item.id, className: 'vw-bg-card', 'data-selected': selected ? 'true' : 'false' },
              h('button', {
                type: 'button',
                className: 'vw-bg-card-main',
                disabled: busy,
                'aria-pressed': selected,
                'aria-label': `使用背景：${item.name}${selected ? '（当前）' : ''}`,
                onClick: () => onChoose(item),
              },
                h('span', { className: 'vw-bg-thumb', style: { backgroundImage: `url("${item.url}")` }, 'aria-hidden': 'true' }),
                h('span', { className: 'vw-bg-name' }, item.name),
                h('span', { className: 'vw-bg-meta' },
                  h('span', null, item.builtin ? '内置背景' : '我的图片'),
                  h('span', null, selected ? '使用中' : '点击使用'))),
              item.builtin ? null : h('button', {
                type: 'button',
                className: 'vw-bg-remove',
                disabled: busy,
                'aria-label': `删除自定义背景：${item.name}`,
                onClick: () => onDelete(item),
              }, '移除'))
          })),
        h('label', {
          className: 'vw-bg-upload',
          'data-disabled': busy ? 'true' : 'false',
        },
          h('input', {
            type: 'file',
            className: 'vw-sr-only',
            accept: 'image/jpeg,image/png,image/webp,image/gif',
            disabled: busy,
            'aria-label': '导入自定义背景图片',
            onChange: onChangeFile,
          }),
          h('span', { className: 'vw-bg-upload-plus', 'aria-hidden': 'true' }, '＋'),
          h('span', null,
            h('span', { className: 'vw-bg-upload-title' }, busy ? '正在处理背景…' : '导入自己的图片作为背景'),
            h('span', { className: 'vw-small' }, 'JPG / PNG / WebP / GIF · 最大 5MB · 导入后立即切换'))),
        h('div', { className: 'vw-small vw-bg-dialog-note' }, '自定义背景只保存在这台电脑的 DSH 存储目录中，不会上传到 GitHub，也不会同步给其他用户。最多可保存 12 张。'))
    }

    function MainPanel({ getLayout }) {
      const library = useStore((s) => s.library)
      const stats = useStore((s) => s.stats)
      const statsError = useStore((s) => s.statsError)
      const studio = useStore((s) => s.studio)
      const backgrounds = useStore((s) => s.backgrounds)
      const [editor, setEditor] = useState(null)
      const [backgroundDialog, setBackgroundDialog] = useState(false)
      useEffect(() => {
        ensureLibrary().catch(() => {})
        loadStats()
        loadBackgrounds().catch(() => {})
      }, [])
      const activeBackground = (backgrounds.items || []).find((item) => item.id === backgrounds.current) || {
        id: 'snow', name: '雪霁松岚', tone: 'light', builtin: true,
        url: `${API}/backgrounds/file?id=snow`,
      }
      const openBackgroundDialog = () => {
        setBackgroundDialog(true)
        setBackgrounds({ error: '' })
        if (!backgrounds.items.length) loadBackgrounds().catch(() => {})
      }
      const chooseBackground = async (item) => {
        const ok = await chooseWorkshopBackground(item.id)
        if (ok) setBackgroundDialog(false)
      }
      const uploadBackground = async (file) => {
        const ok = await uploadWorkshopBackground(file)
        if (ok) setBackgroundDialog(false)
      }
      const removeBackground = async (item) => { await deleteWorkshopBackground(item) }
      const changeStudioText = (value) => {
        const current = store.state.studio
        const hasOutput = Boolean(current.result || current.clarify || current.error)
        setStudio({
          text: value,
          ...(hasOutput ? { result: null, request: null, clarify: null, error: '', showResult: false } : {}),
        })
      }
      const changeStudioMode = (value) => {
        const current = store.state.studio
        const hasOutput = Boolean(current.result || current.clarify || current.error)
        setStudio({
          outputMode: value,
          ...(hasOutput ? { result: null, request: null, clarify: null, error: '', showResult: false } : {}),
        })
      }
      const startStudio = () => {
        const current = store.state.studio
        if (current.busy) return
        const text = String(current.text || '').trim()
        if (!text) {
          showToast('error', '请先在工坊里输入一句需求或草稿。')
          return
        }
        if (text.length > 12000) {
          showToast('error', '输入内容过长（最多 12000 字符）。')
          return
        }
        runStudioOptimize({ text, skill: 'auto', outputMode: current.outputMode })
      }
      const closeStudioResult = () => setStudio({ showResult: false })
      const viewStudioResult = () => {
        if (store.state.studio.result) setStudio({ showResult: true })
      }
      const clearStudioResult = () => setStudio({ result: null, request: null, showResult: false, error: '' })
      const retryStudioResult = () => {
        const current = store.state.studio
        if (!current.result || current.busy) return
        runStudioOptimize({ ...current.result.request, keepResult: true })
      }
      const regenerateStudioResult = (answers) => {
        const current = store.state.studio
        if (!current.result || current.busy) return
        const merged = mergeAnswers(current.result.request.answers, answers)
        if (merged.length === 0) return
        runStudioOptimize({ ...current.result.request, answers: merged, keepResult: true })
      }
      const changeStudioResultMode = (outputMode) => {
        const current = store.state.studio
        if (!current.result || current.busy || current.result.outputMode === outputMode) return
        setStudio({ outputMode })
        runStudioOptimize({ ...current.result.request, outputMode, keepResult: true })
      }
      const pickStudioSkill = (option) => {
        const current = store.state.studio
        if (!current.clarify || current.busy) return
        runStudioOptimize({ ...current.clarify.request, skill: option.skill, keepClarify: true })
      }
      const closeStudioClarify = () => {
        if (!store.state.studio.busy) setStudio({ clarify: null })
      }
      const copyStudio = async (text, label) => {
        const current = store.state.studio
        const value = typeof text === 'string' && text ? text : current.result ? current.result.optimized || '' : ''
        try {
          await copyText(value)
          showToast('success', label ? `已复制${label}` : '已复制预案')
        } catch {
          showToast('error', '复制失败，请手动选择文本复制')
        }
      }
      const confirmStudio = (append) => {
        const current = store.state.studio
        const result = current.result
        if (!result) return
        const isSheet = result.outputMode === 'sheet'
        const content = isSheet
          ? String(result.document || result.promptZh || result.optimized || '').trim()
          : String(result.promptZh || result.optimized || '').trim()
        if (!content) {
          showToast('error', '没有可填入的内容，请重新生成预案。')
          return
        }
        const layout = getLayout ? getLayout() : null
        if (!layout) {
          showToast('error', '无法切换回会话，预案尚未写入输入框；请先复制或稍后重试。')
          return
        }
        store.set({
          pending: {
            type: 'fill',
            content,
            append: Boolean(append),
            label: isSheet ? '完整方案' : '提示词',
          },
        })
        setStudio({ result: null, request: null, clarify: null, showResult: false, error: '' })
        layout.selectPanel(null)
      }
      const queue = (action, template) => {
        if (action === 'inject') {
          store.set({ pending: { type: 'inject', content: template.content, templateId: template.id, templateName: template.title || template.name || '' } })
        } else {
          const isSkill = template.kind === 'skill'
          store.set({ pending: {
            type: 'optimize', skill: isSkill ? template.skill : 'auto', text: isSkill ? '' : template.content,
            useCurrentDraft: isSkill, templateName: template.title || template.name || '', templateContent: template.content,
            templateId: template.id,
          } })
        }
        const layout = getLayout ? getLayout() : null
        if (layout) layout.selectPanel(null)
      }
      const openEditor = (template) => setEditor({ id: template.id, name: template.name, content: template.content })
      const skillsCount = library ? (library.skills || []).length : 9
      const cardsCount = library ? (library.cards || []).length : 73
      const s = stats || { optimizations: 0, templateUses: 0, tokensIn: 0, tokensOut: 0, averageDurationMs: 0 }
      const totalTokens = (s.tokensIn || 0) + (s.tokensOut || 0)
      const snapshot = library && library.snapshot
      const snapshotText = snapshot && snapshot.fetchedAt ? snapshot.fetchedAt.replace('T', ' ').replace(/\+\d\d:\d\d$/, '') : '内置快照'
      return h('div', {
        className: 'vw-page',
        'data-voyageur-workshop': 'page',
        'data-bg-tone': activeBackground.tone || 'light',
        'data-bg-custom': activeBackground.builtin === false ? 'true' : 'false',
        style: { '--vw-bg-url': `url("${activeBackground.url}")` },
      },
        h('div', { className: 'vw-page-inner' },
          h('div', { className: 'vw-hero' },
            h('div', { className: 'vw-hero-top' },
              h('div', { className: 'vw-hero-kicker' }, 'VOYAGEUR · PROMPT WORKSHOP'),
              h('button', {
                type: 'button',
                className: 'vw-bg-trigger',
                title: '切换内置背景，或导入自己的图片作为背景',
                onClick: openBackgroundDialog,
              },
                h('span', { className: 'vw-bg-trigger-swatch', style: { backgroundImage: `url("${activeBackground.url}")` }, 'aria-hidden': 'true' }),
                h('span', null, '更换背景'),
                h('span', { className: 'vw-bg-trigger-name' }, activeBackground.name || '雪霁松岚'))),
            h('div', { className: 'vw-hero-title' }, h('span', { className: 'vw-hero-star', 'aria-hidden': 'true' }, '✦'), 'Voyageur 提示词工坊'),
            h('div', { className: 'vw-hero-desc' }, '在工坊里输入需求直接生成提示词预案，也可以在 DSH 输入框旁一键优化。简单生图与完整设定表分开，中英提示词分开展示；规则来自技能原文，确认前不会改动输入框，也不会自动发送。'),
            h('div', { className: 'vw-hero-meta' },
              h('span', { className: 'vw-badge' }, `${skillsCount} 个技能入口`),
              h('span', { className: 'vw-badge' }, `${cardsCount} 张提示词卡`),
              h('span', { className: 'vw-badge vw-badge-muted' }, `内容快照 ${snapshotText}`),
              h('span', { className: 'vw-badge vw-badge-muted' }, 'v0.2.2'))),
          h('div', { className: 'vw-studio-card', 'data-voyageur-workshop': 'studio' },
            h('div', { className: 'vw-studio-head' },
              h('div', null,
                h('div', { className: 'vw-studio-title' }, '直接生成提示词预案'),
                h('div', { className: 'vw-studio-sub' }, '在工坊里输入需求并选择输出类型，先生成预案。预案不会自动发送；只有你点确认，才会回到会话并填入输入框。')),
              studio.busy ? h('span', { className: 'vw-badge' }, '正在生成预案…') : null),
            h('textarea', {
              className: 'vw-textarea vw-studio-input',
              value: studio.text,
              placeholder: '例如：一个动漫女性角色，站在雪地里… 也可以粘贴很长的草稿',
              onChange: (event) => changeStudioText(event.target.value),
              disabled: studio.busy,
              rows: 3,
              'aria-label': '要生成的提示词需求',
            }),
            h('div', { className: 'vw-studio-bar' },
              h('div', { className: 'vw-studio-mode' },
                h('span', { className: 'vw-label' }, '输出类型'),
                h('select', {
                  className: 'vw-select',
                  value: studio.outputMode,
                  disabled: studio.busy,
                  'aria-label': '工坊输出类型',
                  onChange: (event) => changeStudioMode(event.target.value),
                },
                  h('option', { value: 'auto' }, '自动判断'),
                  h('option', { value: 'simple' }, '简单生图提示词'),
                  h('option', { value: 'sheet' }, '完整设定表方案')),
                h('span', { className: 'vw-small' }, studio.outputMode === 'sheet'
                  ? '生成完整方案正文，并单独附生图提示词。'
                  : studio.outputMode === 'simple'
                    ? '只生成可直接复制的中文 / 英文生图提示词。'
                    : '按需求自动选择简单生图或完整设定表。')),
              h('div', { className: 'vw-studio-actions' },
                h('button', {
                  type: 'button',
                  className: 'vw-btn vw-btn-primary',
                  onClick: startStudio,
                  disabled: studio.busy || !studio.text.trim() || studio.text.length > 12000,
                }, studio.busy
                  ? [h('span', { key: 'sp', className: 'vw-spinner', style: { width: 13, height: 13 } }), '正在生成预案…']
                  : '生成预案'))),
            studio.error ? h('div', { className: 'vw-error-box vw-studio-error' }, studio.error) : null,
            h('div', { className: 'vw-small', style: { marginTop: 8 } }, `输入 ${studio.text.length} / 12000 字符 · 先生成预案，确认前不会改动输入框，也不会自动发送。`),
            studio.result && !studio.showResult ? h('div', { className: 'vw-studio-pending' },
              h('div', null, `上次生成的${studio.result.outputMode === 'sheet' ? '完整设定表' : '简单生图'}预案还在，尚未写入输入框。`),
              h('div', { className: 'vw-studio-actions' },
                h('button', { type: 'button', className: 'vw-btn vw-btn-sm', onClick: viewStudioResult, disabled: studio.busy }, '查看预案'),
                h('button', { type: 'button', className: 'vw-btn vw-btn-sm vw-btn-ghost', onClick: clearStudioResult, disabled: studio.busy }, '清空'))) : null),
          h('div', { className: 'vw-stats' },
            h('div', { className: 'vw-stat' }, h('div', { className: 'vw-stat-value' }, formatNumber(s.optimizations)), h('div', { className: 'vw-stat-label' }, '提示词优化次数')),
            h('div', { className: 'vw-stat' }, h('div', { className: 'vw-stat-value' }, formatNumber(s.templateUses)), h('div', { className: 'vw-stat-label' }, '模板使用次数')),
            h('div', { className: 'vw-stat' }, h('div', { className: 'vw-stat-value', title: `${formatNumber(s.tokensIn)} 输入 / ${formatNumber(s.tokensOut)} 输出` }, formatNumber(totalTokens)), h('div', { className: 'vw-stat-label' }, '辅助模型 tokens')),
            h('div', { className: 'vw-stat' }, h('div', { className: 'vw-stat-value' }, formatDuration(s.averageDurationMs)), h('div', { className: 'vw-stat-label' }, '平均优化耗时'))),
          statsError ? h('div', { className: 'vw-error-box', style: { marginBottom: 12 } }, statsError) : null,
          h('div', { className: 'vw-panel-card' },
            h('div', { className: 'vw-panel-head' },
              h('div', null,
                h('div', { className: 'vw-panel-title' }, '模板库'),
                h('div', { className: 'vw-small', style: { marginTop: 3 } }, '点击「注入」回到输入框；点击「优化」把当前草稿交给对应技能生成候选结果。')),
              h('div', { className: 'vw-panel-actions' },
                h('button', { type: 'button', className: 'vw-btn vw-btn-sm', onClick: () => loadStats().catch(() => {}) }, '刷新统计'))),
            h(TemplateBrowser, {
              onInject: (template) => queue('inject', template),
              onOptimize: (template) => queue('optimize', template),
              onEdit: openEditor, onDelete: deleteUserTemplate, onDuplicate: duplicateUserTemplate,
              onNew: () => setEditor({ id: '', name: '', content: '' }),
            }),
            h('div', { className: 'vw-footnote' }, '轻量统计只记录本插件自己的优化次数、模板使用次数、辅助模型 tokens 和平均耗时。模板和统计只保存在 DSH 主机侧插件存储目录中，不写入浏览器 localStorage。')),
          studio.showResult && studio.result ? h(ResultDialog, {
            result: studio.result,
            busy: studio.busy,
            draft: studio.result.original || studio.text,
            surface: 'studio',
            onClose: closeStudioResult,
            onReplace: () => confirmStudio(false),
            onAppend: () => confirmStudio(true),
            onRetry: retryStudioResult,
            onCopy: copyStudio,
            onRegenerate: regenerateStudioResult,
            onModeChange: changeStudioResultMode,
          }) : null,
          studio.clarify ? h(ClarifyDialog, {
            clarify: studio.clarify,
            busy: studio.busy,
            activeRequest: studio.activeRequest,
            onPick: pickStudioSkill,
            onClose: closeStudioClarify,
          }) : null,
          editor ? h(SaveTemplateDialog, { initial: editor, onClose: () => setEditor(null) }) : null,
          backgroundDialog ? h(BackgroundDialog, {
            backgrounds,
            onClose: () => { if (!store.state.backgrounds.busy) setBackgroundDialog(false) },
            onChoose: chooseBackground,
            onUpload: uploadBackground,
            onDelete: removeBackground,
          }) : null,
          h(ToastHost, { simple: true })))
    }

    // ------------------------------------------------------------------ apply
    function apply(ctx) {
      let layout = null
      // layout is optional so the buttons still render if another plugin owns
      // the panel navigation service. The official web shell provides it.
      try {
        if (typeof ctx.get === 'function') layout = ctx.get('layout')
      } catch { /* optional */ }
      if (!layout && typeof ctx.inject === 'function') {
        try { ctx.inject(['layout'], (scoped) => { layout = scoped.layout || (typeof scoped.get === 'function' ? scoped.get('layout') : null) }) } catch { /* optional */ }
      }
      const getLayout = () => {
        if (layout) return layout
        try {
          if (typeof ctx.get === 'function') return ctx.get('layout') || null
          return ctx.layout || null
        } catch { return null }
      }
      if (typeof document !== 'undefined') {
        ctx.effect(() => {
          const style = document.createElement('style')
          style.setAttribute('data-voyageur-workshop', 'style')
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        })
      }
      ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
        name: 'conversation.input.left', id: 'voyageur-workshop-tools', order: 30,
      }, InputTools))
      ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
        name: 'conversation.input.overlay', id: 'voyageur-workshop-dialog', order: 20,
      }, InputOverlay))
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist', id: PANEL_ID, order: 30, label: '提示词工坊',
      }, PanelIcon))
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main', key: PANEL_ID,
      }, () => h(PanelErrorBoundary, null, h(MainPanel, { getLayout }))))
    }

    return { inject: ['slots', 'layout'], apply }
  },
})
