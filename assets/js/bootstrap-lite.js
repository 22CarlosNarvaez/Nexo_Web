/* =========================================================
   Nexo · componentes mínimos de interfaz
   Sustituye al bundle completo de Bootstrap: solo implementa
   el modal de búsqueda, el menú, los desplegables, las pestañas,
   los avisos y los tooltips que realmente usa el sitio.
   ========================================================= */
(function () {
  'use strict';

  var instances = new WeakMap();
  var backdrop = null;
  var activeModal = null;

  function fire(element, type) {
    element.dispatchEvent(new Event(type, { bubbles: true }));
  }

  function targetFrom(trigger) {
    var selector = trigger.getAttribute('data-bs-target') || trigger.getAttribute('href');
    return selector && selector.charAt(0) === '#' ? document.querySelector(selector) : null;
  }

  /* ---------- Modal ---------- */

  function Modal(element) {
    this.element = element;
    this.options = { backdrop: true };
  }

  Modal.prototype.show = function () {
    if (activeModal && activeModal !== this) activeModal.hide();
    activeModal = this;
    this.element.style.display = 'block';
    this.element.classList.add('show');
    this.element.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    document.body.style.overflow = 'hidden';
    if (this.options.backdrop && !backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop fade show';
      document.body.appendChild(backdrop);
      backdrop.addEventListener('click', this.hide.bind(this));
    }
    var input = this.element.querySelector('input, button:not([data-bs-dismiss])');
    if (input) input.focus();
    fire(this.element, 'shown.bs.modal');
  };

  Modal.prototype.hide = function () {
    if (!this.element.classList.contains('show')) return;
    this.element.classList.remove('show');
    this.element.style.display = '';
    this.element.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
    if (backdrop) {
      backdrop.remove();
      backdrop = null;
    }
    activeModal = null;
    fire(this.element, 'hidden.bs.modal');
  };

  Modal.prototype.toggle = function () {
    if (this.element.classList.contains('show')) this.hide();
    else this.show();
  };

  /* ---------- Collapse ---------- */

  function Collapse(element) {
    this.element = element;
  }

  Collapse.prototype.show = function () {
    this.element.classList.add('show');
    var trigger = document.querySelector('[data-bs-target="#' + this.element.id + '"]');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
  };

  Collapse.prototype.hide = function () {
    this.element.classList.remove('show');
    var trigger = document.querySelector('[data-bs-target="#' + this.element.id + '"]');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  };

  Collapse.prototype.toggle = function () {
    if (this.element.classList.contains('show')) this.hide();
    else this.show();
  };

  /* ---------- Dropdown ---------- */

  function closeDropdowns(except) {
    document.querySelectorAll('.dropdown-menu.show').forEach(function (menu) {
      if (menu === except) return;
      menu.classList.remove('show');
      var trigger = menu.parentElement.querySelector('[data-bs-toggle="dropdown"]');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    });
  }

  /* ---------- Pestañas ---------- */

  function activateTab(trigger) {
    var target = targetFrom(trigger);
    if (!target) return;
    var container = trigger.closest('nav, .nav');
    if (container) {
      container.querySelectorAll('[data-bs-toggle="tab"]').forEach(function (item) {
        item.classList.toggle('active', item === trigger);
        item.setAttribute('aria-selected', item === trigger ? 'true' : 'false');
      });
    }
    document.querySelectorAll('.tab-pane').forEach(function (pane) {
      var active = pane === target;
      pane.classList.toggle('active', active);
      pane.classList.toggle('show', active);
    });
  }

  /* ---------- Tooltips ---------- */

  var tooltipCounter = 0;

  function Tooltip(element) {
    this.element = element;
    this.popover = null;
    var self = this;
    element.addEventListener('mouseenter', function () {
      self.show();
    });
    element.addEventListener('mouseleave', function () {
      self.hide();
    });
    element.addEventListener('focus', function () {
      self.show();
    });
    element.addEventListener('blur', function () {
      self.hide();
    });
  }

  Tooltip.prototype.show = function () {
    if (this.popover) return;
    var title =
      this.element.getAttribute('data-bs-title') || this.element.getAttribute('title') || '';
    if (!title) return;
    var popover = document.createElement('div');
    popover.className = 'nexo-tooltip';
    popover.id = 'nexo-tooltip-' + ++tooltipCounter;
    popover.setAttribute('role', 'tooltip');
    popover.textContent = title;
    document.body.appendChild(popover);
    var rect = this.element.getBoundingClientRect();
    popover.style.left = Math.round(rect.left + rect.width / 2 + window.scrollX) + 'px';
    popover.style.top = Math.round(rect.top + window.scrollY - 8) + 'px';
    this.element.setAttribute('aria-describedby', popover.id);
    this.popover = popover;
  };

  Tooltip.prototype.hide = function () {
    if (!this.popover) return;
    this.element.removeAttribute('aria-describedby');
    this.popover.remove();
    this.popover = null;
  };

  /* ---------- Avisos (toasts) ---------- */

  function Toast(element, options) {
    this.element = element;
    this.options = options || {};
  }

  Toast.prototype.show = function () {
    var self = this;
    this.element.classList.add('show');
    fire(this.element, 'shown.bs.toast');
    window.setTimeout(function () {
      self.hide();
    }, this.options.delay || 3400);
  };

  Toast.prototype.hide = function () {
    if (!this.element.classList.contains('show')) return;
    this.element.classList.remove('show');
    fire(this.element, 'hidden.bs.toast');
  };

  /* ---------- API compatible con el código del sitio ---------- */

  function instance(Constructor, element, options) {
    if (!instances.has(element)) instances.set(element, new Constructor(element, options));
    return instances.get(element);
  }

  window.bootstrap = {
    Modal: {
      getOrCreateInstance: function (element) {
        return instance(Modal, element);
      },
      getInstance: function (element) {
        return instances.get(element) || null;
      },
    },
    Collapse: {
      getOrCreateInstance: function (element) {
        return instance(Collapse, element);
      },
      getInstance: function (element) {
        return instances.get(element) || null;
      },
    },
    Toast: {
      getOrCreateInstance: function (element, options) {
        return instance(Toast, element, options);
      },
      getInstance: function (element) {
        return instances.get(element) || null;
      },
    },
    Tooltip: {
      getOrCreateInstance: function (element) {
        return instance(Tooltip, element);
      },
      getInstance: function (element) {
        return instances.get(element) || null;
      },
    },
  };

  /* ---------- Delegación de los atributos data-bs-* ---------- */

  document.addEventListener('click', function (event) {
    var trigger = event.target.closest('[data-bs-toggle], [data-bs-dismiss]');
    if (!trigger) return;

    var dismiss = trigger.getAttribute('data-bs-dismiss');
    if (dismiss === 'modal' && activeModal) {
      activeModal.hide();
      return;
    }
    if (dismiss === 'toast') {
      var toast = trigger.closest('.toast');
      if (toast && instances.has(toast)) instances.get(toast).hide();
      return;
    }

    var toggle = trigger.getAttribute('data-bs-toggle');

    if (toggle === 'dropdown') {
      event.preventDefault();
      var menu = trigger.parentElement.querySelector('.dropdown-menu');
      if (!menu) return;
      var willOpen = !menu.classList.contains('show');
      closeDropdowns(willOpen ? menu : null);
      menu.classList.toggle('show', willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      return;
    }

    var target = targetFrom(trigger);
    if (!target) return;

    if (toggle === 'modal') {
      event.preventDefault();
      instance(Modal, target).toggle();
    } else if (toggle === 'collapse') {
      event.preventDefault();
      instance(Collapse, target).toggle();
    } else if (toggle === 'tab') {
      event.preventDefault();
      activateTab(trigger);
    }
  });

  document.addEventListener('click', function (event) {
    if (!event.target.closest('.dropdown') || event.target.closest('.dropdown-menu a')) {
      closeDropdowns(null);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    closeDropdowns(null);
    if (activeModal) activeModal.hide();
  });
})();
