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
        busy: false,
        busySession: null,
        activeRequest: null,
        result: null,
        clarify: null,
        picker: null,
        saveDialog: null,
        pending: null,
        toast: null,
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
          body: { text: request.text, skill: request.skill, templateName: request.templateName, templateContent: request.templateContent, answers: request.answers },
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
    .vw-backdrop{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(15,23,42,.42);backdrop-filter:blur(3px);box-sizing:border-box}
    .vw-modal{width:min(920px,100%);max-height:min(88vh,920px);display:flex;flex-direction:column;background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1,#ffffff));color:var(--dsw-alias-label-primary,#111827);border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.3));border-radius:16px;box-shadow:0 24px 80px rgba(15,23,42,.28);overflow:hidden;box-sizing:border-box;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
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
    .vw-compare{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:14px;align-items:start}
    .vw-pane{min-width:0;border:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.28));border-radius:12px;background:var(--dsw-alias-bg-layer-1,rgba(148,163,184,.04));overflow:hidden}
    .vw-pane-optimized{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 42%,var(--dsw-alias-border-l1,transparent));box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 10%,transparent)}
    .vw-pane-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 13px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.22));font-size:12px;font-weight:650;color:var(--dsw-alias-label-secondary,#6b7280);letter-spacing:.02em}
    .vw-pane-body{padding:13px;font-size:13px;line-height:1.72;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere;max-height:44vh;overflow:auto;margin:0;font-family:inherit}
    .vw-pane-meta{padding:11px 13px;border-top:1px solid var(--dsw-alias-border-l1,rgba(148,163,184,.22));display:flex;flex-direction:column;gap:9px}
    .vw-block-title{font-size:11px;font-weight:700;letter-spacing:.04em;color:var(--dsw-alias-label-secondary,#6b7280);margin-bottom:5px}
    .vw-list{margin:0;padding:0 0 0 18px;font-size:12.5px;line-height:1.7}
    .vw-list li{margin:2px 0;word-break:break-word}
    .vw-defaults{display:flex;flex-direction:column;gap:5px}
    .vw-default{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.55}
    .vw-default-key{flex:0 0 auto;color:var(--dsw-alias-label-secondary,#6b7280)}
    .vw-question{border-left:3px solid var(--dsw-alias-state-warn-primary,#d97706);padding:8px 10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent);border-radius:7px;font-size:12.5px;line-height:1.6;margin-top:8px}
    .vw-question-list{display:flex;flex-direction:column;gap:8px}
    .vw-question-card{display:flex;flex-direction:column;gap:8px;padding:10px 11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 32%,var(--dsw-alias-border-l1,transparent));border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 6%,transparent)}
    .vw-question-text{font-size:12.5px;font-weight:600;line-height:1.6;word-break:break-word}
    .vw-choice-row{display:flex;flex-wrap:wrap;gap:6px}
    .vw-choice{display:inline-flex;align-items:center;min-height:27px;padding:4px 10px;border:1px solid var(--dsw-alias-border-l2,rgba(148,163,184,.45));border-radius:999px;background:var(--dsw-alias-bg-layer-1,transparent);color:var(--dsw-alias-label-primary,#111827);font:inherit;font-size:12px;line-height:1.35;text-align:left;cursor:pointer}
    .vw-choice:hover{border-color:var(--dsw-alias-brand-primary,#2563eb)}
    .vw-choice:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#2563eb);outline-offset:1px}
    .vw-choice:disabled{opacity:.5;cursor:default}
    .vw-choice-active{border-color:var(--dsw-alias-brand-primary,#2563eb);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2563eb) 14%,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-brand-primary,#2563eb);font-weight:650}
    .vw-question-input{height:32px;padding:0 10px;font-size:12.5px}
    .vw-answer-summary{font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary,#6b7280);margin-top:5px;word-break:break-word}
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
    @media (max-width:720px){.vw-compare{grid-template-columns:1fr}.vw-options{grid-template-columns:1fr}.vw-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.vw-page-inner{padding:18px 14px 60px}.vw-hero{padding:18px 16px}.vw-hero-title{font-size:23px}.vw-modal-head,.vw-modal-body,.vw-modal-foot{padding-left:16px;padding-right:16px}.vw-backdrop{padding:10px}.vw-pane-body{max-height:30vh}}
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

    function ResultDialog({ result, busy, draft, onClose, onReplace, onAppend, onRetry, onCopy, onRegenerate }) {
      const [responses, setResponses] = useState({})
      useEffect(() => { setResponses({}) }, [result])
      const modeLabel = result.mode === 'expand' ? '短句骨架扩写' : '结构整理'
      const skillTitle = result.skill && (result.skill.title || result.skill.name) || result.skill && result.skill.name || '通用'
      const totalTokens = result.usage ? (result.usage.totalTokens || ((result.usage.inputTokens || 0) + (result.usage.outputTokens || 0))) : 0
      const modelText = result.provider && result.model ? `${result.provider} / ${result.model}` : ''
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
      const setResponse = (index, value) => setResponses((previous) => ({ ...previous, [index]: value }))
      return h(Modal, {
        title: [h('span', { key: 't' }, '提示词优化结果'), h('span', { key: 's', className: 'vw-badge' }, result.skill && result.skill.title ? result.skill.title : skillTitle)],
        subtitle: `${modeLabel} · ${modelText}${modelText ? ' · ' : ''}${formatDuration(result.durationMs)}${totalTokens ? ` · ${formatNumber(totalTokens)} tokens` : ''}`,
        onClose: busy ? null : onClose, busy,
        footer: [
          questions.length > 0 ? h('button', { key: 'regenerate', type: 'button', className: `vw-btn${answerCount > 0 ? ' vw-btn-primary' : ''}`, onClick: () => onRegenerate(answerPayload), disabled: busy || answerCount === 0, title: answerCount === 0 ? '请先选择一个选项或输入回答' : '把已填写的回答作为硬性约束重新生成' }, busy ? [h('span', { key: 'sp', className: 'vw-spinner', style: { width: 12, height: 12 } }), '正在重新生成…'] : answerCount > 0 ? `按回答重新生成（${answerCount}）` : '按回答重新生成') : null,
          h('button', { key: 'replace', type: 'button', className: `vw-btn${answerCount === 0 ? ' vw-btn-primary' : ''}`, onClick: onReplace, disabled: busy }, '替换输入框'),
          h('button', { key: 'append', type: 'button', className: 'vw-btn', onClick: onAppend, disabled: busy }, '追加到末尾'),
          h('button', { key: 'retry', type: 'button', className: 'vw-btn', onClick: onRetry, disabled: busy }, busy ? [h('span', { key: 'sp', className: 'vw-spinner', style: { width: 12, height: 12 } }), '重新生成中…'] : '重新生成'),
          h('button', { key: 'copy', type: 'button', className: 'vw-btn', onClick: onCopy, disabled: busy }, '复制'),
          h('button', { key: 'close', type: 'button', className: 'vw-btn vw-btn-ghost', onClick: onClose, disabled: busy }, '关闭'),
        ],
      }, h('div', null,
        result.parseFallback ? h('div', { className: 'vw-error-box', style: { marginBottom: 12 } }, '模型没有返回约定的 JSON，下面按原文显示结果，结构化字段可能不完整。你可以重新生成。') : null,
        result.truncated && !result.parseFallback ? h('div', { className: 'vw-error-box', style: { marginBottom: 12 } }, '模型输出达到上限，已保留完整返回的部分；建议重新生成，或把需求拆短后重试。') : null,
        h('div', { className: 'vw-compare' },
          h('div', { className: 'vw-pane' },
            h('div', { className: 'vw-pane-head' }, h('span', null, '原文'), h('span', { className: 'vw-badge vw-badge-muted' }, `${String(result.original || draft || '').length} 字符`)),
            h('pre', { className: 'vw-pane-body' }, result.original || draft || '')),
          h('div', { className: 'vw-pane vw-pane-optimized' },
            h('div', { className: 'vw-pane-head' }, h('span', null, '优化结果'), h('span', { className: 'vw-badge' }, '可直接使用')),
            h('pre', { className: 'vw-pane-body' }, result.optimized),
            h('div', { className: 'vw-pane-meta' },
              result.anchors && result.anchors.length > 0 ? h('div', null,
                h('div', { className: 'vw-block-title' }, '原意与硬性约束'),
                h('ul', { className: 'vw-list' }, result.anchors.map((item, index) => h('li', { key: index }, item)))) : null,
              result.defaults && result.defaults.length > 0 ? h('div', null,
                h('div', { className: 'vw-block-title' }, 'AI 默认补全项（可替换，不代表你的原意）'),
                h('div', { className: 'vw-defaults' }, result.defaults.map((item, index) => h('div', { key: index, className: 'vw-default' },
                  h('span', { className: 'vw-default-key' }, `${item.item || '补全'}：`), h('span', null, item.value))))) : null,
              previousAnswers.length > 0 ? h('div', null,
                h('div', { className: 'vw-block-title' }, '本次已纳入的回答'),
                previousAnswers.map((item, index) => h('div', { key: index, className: 'vw-answer-summary' }, `${item.question} → ${item.answer}`))) : null,
              questions.length > 0 ? h('div', null,
                h('div', { className: 'vw-block-title' }, `仍需确认（${questions.length}）`),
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
                h('div', { className: 'vw-small', style: { marginTop: 6 } }, answerCount > 0
                  ? '选好或填好后，点下方「按回答重新生成」；新版结果仍会先显示在预览里，不会自动替换或发送。'
                  : '直接点选项，或输入你自己的回答；只有点击「按回答重新生成」后才会把回答交给辅助模型。未回答的问题不会自动替你决定。')
              ) : null))),
        h('div', { className: 'vw-footnote' }, '提示词规则来自所选 Voyageur 技能的原文；优化不会自动发送消息，点击「替换输入框」或「追加到末尾」后仍需你确认发送。替换后 9 秒内可撤销，恢复为优化前的草稿。')))
    }

    function ClarifyDialog({ clarify, busy, activeRequest, onPick, onClose }) {
      const skillTitle = activeRequest && activeRequest.skill && activeRequest.skill !== 'auto' ? (activeRequest.skill) : ''
      return h(Modal, {
        title: '请选择要调用的技能',
        subtitle: clarify.question || '这个需求比较短或比较模糊，请选择一个技能来处理。',
        onClose: busy ? null : onClose, busy,
      }, h('div', null,
        busy ? h('div', { className: 'vw-loading' }, h('span', { className: 'vw-spinner' }), h('div', null, h('div', { className: 'vw-loading-title' }, '正在用所选技能生成优化结果…'), h('div', { className: 'vw-loading-sub' }, '这次会按技能原文补全骨架，输入框原文不会被改动。'))) : null,
        h('div', { className: 'vw-small', style: { marginTop: 2 } }, '如果你只是想让文字变整齐，可以选择「通用整理」；不确定就选一个最接近的，之后可以重新生成。'),
        h('div', { className: 'vw-options' },
          (clarify.options || []).map((option) => h('button', {
            key: option.skill, type: 'button', className: 'vw-option', disabled: busy,
            onClick: () => onPick(option),
          }, h('span', { className: 'vw-option-title' }, option.label || option.skill), option.description ? h('span', { className: 'vw-option-desc' }, option.description) : null))),
        h('div', { className: 'vw-footnote' }, '原文已保留。选择技能后会调用辅助模型，结果先显示在对比窗口中，只有你确认后才会回填输入框。')))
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
      const closeResult = () => { if (!busy) store.set({ result: null }) }
      const replace = () => {
        if (!result) return
        const previous = draft
        applying(result.optimized)
        store.set({ result: null })
        showToast('success', '已替换输入框内容', { sessionId, previous, applied: result.optimized })
      }
      const append = () => {
        if (!result) return
        const previous = draft
        const next = draft.trim() ? `${draft.replace(/\s+$/, '')}\n\n${result.optimized}` : result.optimized
        applying(next)
        store.set({ result: null })
        showToast('success', '已追加到输入框末尾', { sessionId, previous, applied: next })
      }
      const retry = () => {
        if (!result || busy) return
        runOptimize({ ...result.request, sessionId, inputActions, keepResult: true })
      }
      const regenerateWithAnswers = (answers) => {
        if (!result || busy) return
        const merged = []
        for (const item of [...(result.request.answers || []), ...(Array.isArray(answers) ? answers : [])]) {
          if (!item || typeof item.question !== 'string' || typeof item.answer !== 'string') continue
          const question = item.question.trim()
          const answer = item.answer.trim()
          if (!question || !answer) continue
          const existing = merged.findIndex((entry) => entry.question === question)
          if (existing >= 0) merged[existing] = { question, answer }
          else merged.push({ question, answer })
        }
        if (merged.length === 0) return
        runOptimize({ ...result.request, answers: merged, sessionId, inputActions, keepResult: true })
      }
      const copy = async () => {
        if (!result) return
        try { await copyText(result.optimized); showToast('success', '已复制优化结果') }
        catch { showToast('error', '复制失败，请手动选择文本复制') }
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
        result ? h(ResultDialog, { result, busy, draft, onClose: closeResult, onReplace: replace, onAppend: append, onRetry: retry, onCopy: copy, onRegenerate: regenerateWithAnswers }) : null,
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

    function MainPanel({ getLayout }) {
      const library = useStore((s) => s.library)
      const stats = useStore((s) => s.stats)
      const statsError = useStore((s) => s.statsError)
      const [editor, setEditor] = useState(null)
      useEffect(() => {
        ensureLibrary().catch(() => {})
        loadStats()
      }, [])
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
      return h('div', { className: 'vw-page', 'data-voyageur-workshop': 'page' },
        h('div', { className: 'vw-page-inner' },
          h('div', { className: 'vw-hero' },
            h('div', { className: 'vw-hero-kicker' }, 'VOYAGEUR · PROMPT WORKSHOP'),
            h('div', { className: 'vw-hero-title' }, h('span', { className: 'vw-hero-star', 'aria-hidden': 'true' }, '✦'), 'Voyageur 提示词工坊'),
            h('div', { className: 'vw-hero-desc' }, '把你已有的 Voyageur 技能与提示词卡，接到 DSH 输入框里：一句话也能扩写成可执行的提示词，长草稿只整理结构不改原意。规则来自技能原文，结果由你确认后再回填。'),
            h('div', { className: 'vw-hero-meta' },
              h('span', { className: 'vw-badge' }, `${skillsCount} 个技能入口`),
              h('span', { className: 'vw-badge' }, `${cardsCount} 张提示词卡`),
              h('span', { className: 'vw-badge vw-badge-muted' }, `内容快照 ${snapshotText}`),
              h('span', { className: 'vw-badge vw-badge-muted' }, 'v0.2.1'))),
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
                h('button', { type: 'button', className: 'vw-btn vw-btn-sm', onClick: () => loadStats().catch(() => {}) }, '刷新统计'),
                h('button', { type: 'button', className: 'vw-btn vw-btn-sm', onClick: () => {
                  const layout = getLayout ? getLayout() : null
                  if (layout) layout.selectPanel('dsh-context')
                  else showToast('error', '未找到上下文洞察插件（dsh-context）')
                } }, '打开上下文洞察 →'))),
            h(TemplateBrowser, {
              onInject: (template) => queue('inject', template),
              onOptimize: (template) => queue('optimize', template),
              onEdit: openEditor, onDelete: deleteUserTemplate, onDuplicate: duplicateUserTemplate,
              onNew: () => setEditor({ id: '', name: '', content: '' }),
            }),
            h('div', { className: 'vw-footnote' }, '轻量统计只记录本插件自己的优化次数、模板使用次数、辅助模型 tokens 和平均耗时；完整的上下文、工具调用与费用洞察继续由已安装的 dsh-context 提供。模板和统计只保存在 DSH 主机侧插件存储目录中，不写入浏览器 localStorage。')),
          editor ? h(SaveTemplateDialog, { initial: editor, onClose: () => setEditor(null) }) : null,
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
