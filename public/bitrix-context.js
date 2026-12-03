/* Loaded before the Bitrix24 form. Synchronizes its visible configuration field. */
(function () {
  'use strict';
  const title = 'конфигурация генератора';
  const normalize = value => String(value ?? '').replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  let context = '';
  const managed = new WeakMap();
  let queued = false;

  function findField(container) {
    const candidates = [...container.querySelectorAll('input:not([type="hidden"]), textarea')].filter(field => {
      if (field.tagName === 'INPUT' && !['text', 'url', 'search'].includes(field.type)) return false;
      const wrapper = field.closest('.b24-form-field');
      const labels = [field.getAttribute('aria-label'), field.placeholder,
        ...Array.from(field.labels || [], label => label.textContent),
        ...Array.from(wrapper?.querySelectorAll('.b24-form-control-label, .b24-form-field-label, label') || [], label => label.textContent)];
      if (labels.some(label => normalize(label) === title)) return true;
      // Some Bitrix24 renderers expose the label only as wrapper text.
      return normalize(wrapper?.textContent) === title;
    });
    return candidates.length === 1 ? candidates[0] : null;
  }

  function sync() {
    for (const container of document.querySelectorAll('.bitrix-form-container')) {
      const field = findField(container);
      if (!field) continue;
      if (!context && !managed.has(field)) continue;
      if (!managed.has(field)) managed.set(field, field.readOnly);
      const originalReadOnly = managed.get(field);
      field.readOnly = context ? true : originalReadOnly;
      if (field.value !== context) {
        const prototype = field.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(prototype, 'value').set.call(field, context);
        field.dispatchEvent(new Event('input', {bubbles: true}));
        field.dispatchEvent(new Event('change', {bubbles: true}));
      }
      if (!context) managed.delete(field);
    }
  }

  function schedule() {
    if (queued) return;
    queued = true;
    queueMicrotask(() => { queued = false; sync(); });
  }

  window.bitrixLeadContext = {
    set(value) { context = String(value ?? '').trim(); sync(); schedule(); }
  };
  // Form initialization may precede rendering; observe asynchronous insertion/replacement.
  window.addEventListener('b24:form:init', schedule);
  const observer = new MutationObserver(records => {
    if (records.some(record => record.target.closest?.('.bitrix-form-container') ||
      [...record.addedNodes].some(node => node.nodeType === 1 &&
        (node.matches('.bitrix-form-container') || node.querySelector('.bitrix-form-container'))))) schedule();
  });
  observer.observe(document.documentElement, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'for', 'id']});
  document.addEventListener('DOMContentLoaded', schedule, {once: true});
  schedule();
})();
