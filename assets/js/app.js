/* =========================================================
   Nexo · comportamiento compartido por todas las páginas
   ========================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var objectURLs = [];

  /* ---------- Utilidades ---------- */
  function byId(id) {
    return document.getElementById(id);
  }
  function all(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function normalize(value) {
    return String(value)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function formatSize(bytes) {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function makeURL(blob) {
    var url = URL.createObjectURL(blob);
    objectURLs.push(url);
    return url;
  }

  function showToast(message, iconName) {
    var container = byId('toast-container');
    if (!container || !window.bootstrap) return;
    var toast = document.createElement('div');
    toast.className = 'toast align-items-center border-0';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.innerHTML =
      '<div class="toast-body d-flex align-items-center gap-2">' +
      '<svg class="ico text-primary" aria-hidden="true"><use href="#i-' +
      escapeHTML(iconName || 'check') +
      '"></use></svg>' +
      '<span>' +
      escapeHTML(message) +
      '</span>' +
      '</div>' +
      '<button type="button" class="toast-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Cerrar"><svg class="ico" aria-hidden="true"><use href="#i-x"></use></svg></button>';
    container.appendChild(toast);
    var instance = bootstrap.Toast.getOrCreateInstance(toast, { delay: 3400 });
    toast.addEventListener('hidden.bs.toast', function () {
      toast.remove();
    });
    instance.show();
  }

  /* ---------- Almacenamiento local de imágenes y documentos ---------- */
  var dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB no disponible'));
        return;
      }
      var request = indexedDB.open('nexo-media', 1);
      request.onupgradeneeded = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains('archivos')) db.createObjectStore('archivos');
      };
      request.onsuccess = function () {
        resolve(request.result);
      };
      request.onerror = function () {
        reject(request.error || new Error('No se pudo abrir la base de datos'));
      };
    });
    return dbPromise;
  }

  function saveRecord(key, record) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var transaction = db.transaction('archivos', 'readwrite');
        transaction.objectStore('archivos').put(record, key);
        transaction.oncomplete = function () {
          resolve();
        };
        transaction.onerror = function () {
          reject(transaction.error);
        };
      });
    });
  }

  function loadRecord(key) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var request = db.transaction('archivos', 'readonly').objectStore('archivos').get(key);
        request.onsuccess = function () {
          resolve(request.result || null);
        };
        request.onerror = function () {
          reject(request.error);
        };
      });
    });
  }

  /* ---------- Tema claro / oscuro ---------- */
  var themeToggle = byId('theme-toggle');
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeToggle) {
      themeToggle.setAttribute(
        'aria-label',
        theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
      );
      themeToggle.setAttribute('data-bs-title', theme === 'dark' ? 'Modo claro' : 'Modo oscuro');
      var activeTip = document.querySelector('.nexo-tooltip');
      if (activeTip && themeToggle.getAttribute('aria-describedby') === activeTip.id) {
        activeTip.textContent = themeToggle.getAttribute('data-bs-title');
      }
    }
    if (themeMeta) themeMeta.setAttribute('content', theme === 'dark' ? '#080e1c' : '#f6f7fb');
  }

  applyTheme(root.getAttribute('data-theme') || 'light');

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem('adso-theme', next);
      } catch (error) {
        /* almacenamiento no disponible */
      }
    });
  }

  if (window.matchMedia) {
    var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function (event) {
      var saved = null;
      try {
        saved = localStorage.getItem('adso-theme');
      } catch (error) {
        /* noop */
      }
      if (!saved && !new URLSearchParams(location.search).get('theme'))
        applyTheme(event.matches ? 'dark' : 'light');
    };
    if (darkQuery.addEventListener) darkQuery.addEventListener('change', onSystemChange);
    else if (darkQuery.addListener) darkQuery.addListener(onSystemChange);
  }

  /* ---------- Componentes Bootstrap ---------- */
  all('[data-bs-toggle="tooltip"]').forEach(function (element) {
    if (window.bootstrap) bootstrap.Tooltip.getOrCreateInstance(element);
  });

  var navbarCollapse = byId('navbarCollapse');
  if (navbarCollapse) {
    all('a.nav-link', navbarCollapse).forEach(function (link) {
      link.addEventListener('click', function () {
        if (window.innerWidth >= 1200 || !window.bootstrap || link.closest('.dropdown')) return;
        var collapse = bootstrap.Collapse.getInstance(navbarCollapse);
        if (collapse) collapse.hide();
      });
    });
  }

  /* ---------- Progreso, cabecera, botón de subida y parallax ---------- */
  var progressBar = document.querySelector('[data-progress-bar]');
  var header = document.querySelector('.site-header');
  var backToTop = byId('back-to-top');
  var parallaxItems = all('[data-parallax]');
  var spyRoot = document.querySelector('[data-bs-spy="scroll"]');
  var spyLinks = spyRoot
    ? all(
        'a[href*="#"]',
        byId(spyRoot.getAttribute('data-bs-target')?.replace('#', '') || '') || document
      ).filter(function (link) {
        var url = new URL(link.href, location.href);
        return (
          !link.closest('.dropdown') &&
          url.pathname === location.pathname &&
          byId(url.hash.slice(1))
        );
      })
    : [];
  var ticking = false;

  function updateScrollSpy() {
    if (!spyLinks.length) return;
    var active = spyLinks[0];
    spyLinks.forEach(function (link) {
      var section = byId(new URL(link.href, location.href).hash.slice(1));
      if (section && section.getBoundingClientRect().top <= 160) active = link;
    });
    spyLinks.forEach(function (link) {
      var isActive = link === active;
      link.classList.toggle('active', isActive);
      if (isActive) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function onScrollFrame() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var percent = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    if (progressBar) progressBar.style.width = percent + '%';
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 14);
    if (backToTop) backToTop.classList.toggle('is-visible', window.scrollY > 520);
    updateScrollSpy();

    if (!reducedMotion) {
      parallaxItems.forEach(function (element) {
        var rect = element.getBoundingClientRect();
        var distance = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
        var strength = parseFloat(element.dataset.parallax) || 0.05;
        var offset = Math.max(-18, Math.min(18, distance * -100 * strength));
        element.style.setProperty('--parallax-y', offset.toFixed(1) + 'px');
      });
    }
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    function () {
      if (!ticking) {
        window.requestAnimationFrame(onScrollFrame);
        ticking = true;
      }
    },
    { passive: true }
  );

  updateScrollSpy();

  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Animación de entrada ---------- */
  var reveals = all('[data-reveal]');
  reveals.forEach(function (element) {
    var delay = parseInt(element.dataset.revealDelay || '0', 10);
    if (delay) element.style.transitionDelay = delay + 'ms';
  });

  if ('IntersectionObserver' in window && !reducedMotion) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );
    reveals.forEach(function (element) {
      revealObserver.observe(element);
    });
  } else {
    reveals.forEach(function (element) {
      element.classList.add('is-visible');
    });
  }

  /* ---------- Buscador global (funciona entre páginas) ---------- */
  var GLOBAL_SEARCH = [
    {
      title: 'Inicio',
      section: 'Portada',
      keywords: 'nexo portada inicio adso equipo presentacion',
      target: 'index.html#inicio',
      icon: 'house',
    },
    {
      title: 'Introducción',
      section: 'Introducción',
      keywords: 'que es comunicar entender mensaje escucha palabras contexto asertividad',
      target: 'index.html#introduccion',
      icon: 'message-square-quote',
    },
    {
      title: 'Formas de comunicación',
      section: 'Formación',
      keywords: 'tipos asertiva pasiva agresiva pasivo agresiva estilos diferencia ejemplo',
      target: 'index.html#tipos',
      icon: 'layout-panel-top',
    },
    {
      title: 'Temática vista en formación',
      section: 'Temática',
      keywords:
        'rol comunicacion asertiva desempeno tecnologo beneficios requisitos colaboracion plazos clientes',
      target: 'pages/tematica.html',
      icon: 'network',
    },
    {
      title: 'Reflexión del reto: tipos de comunicación',
      section: 'Formación',
      keywords: 'reto taller reflexion caso sarcasmo dolor de cabeza actividad características',
      target: 'pages/formacion.html',
      icon: 'puzzle',
    },
    {
      title: 'Características de la comunicación asertiva',
      section: 'Formación',
      keywords:
        'diez caracteristicas claridad respeto honestidad empatia escucha seguridad limites',
      target: 'pages/formacion.html#caracteristicas',
      icon: 'list-ordered',
    },
    {
      title: 'Nuestro equipo',
      section: 'Equipo',
      keywords: 'integrantes aprendices fotos perfiles adso',
      target: 'pages/equipo.html',
      icon: 'users',
    },
    {
      title: 'Carlos Arturo Narvaez',
      section: 'Equipo · integrante',
      keywords: 'carlos arturo narvaez foto perfil claridad preguntas',
      target: 'pages/equipo.html#carlos',
      icon: 'circle-user',
    },
    {
      title: 'Alejandro Mesa Gutiérres',
      section: 'Equipo · integrante',
      keywords: 'alejandro mesa gutierres foto perfil escucha analisis',
      target: 'pages/equipo.html#alejandro',
      icon: 'circle-user',
    },
    {
      title: 'Farid Daniel Cotera Higuita',
      section: 'Equipo · integrante',
      keywords: 'farid daniel cotera higuita foto perfil documentacion respeto',
      target: 'pages/equipo.html#farid',
      icon: 'circle-user',
    },
    {
      title: 'Evidencias de formación',
      section: 'Evidencias',
      keywords: 'documentos archivos taller comunicacion no verbal pdf docx cargar subir',
      target: 'pages/evidencias.html',
      icon: 'folder-open',
    },
    {
      title: 'Espacios para subir documentos',
      section: 'Evidencias',
      keywords: 'upload cargar archivo evidencia documento espacio',
      target: 'pages/evidencias.html',
      icon: 'cloud-upload',
    },
    {
      title: 'Evidencia taller tipos de comunicación',
      section: 'Evidencias',
      keywords: 'taller asertiva pasiva agresiva estilos',
      target: 'pages/evidencias.html#ev-taller',
      icon: 'file-type',
    },
    {
      title: 'Cuento la sapa caramelo',
      section: 'Evidencias',
      keywords: 'cuento sapa caramelo personajes dialogo',
      target: 'pages/evidencias.html#ev-cuento',
      icon: 'book-open',
    },
    {
      title: 'Presentación funciones de lenguaje',
      section: 'Evidencias',
      keywords: 'presentacion funciones lenguaje informativa apelativa',
      target: 'pages/evidencias.html#ev-presentacion',
      icon: 'presentation',
    },
    {
      title: 'Investigación comunicación no verbal',
      section: 'Evidencias',
      keywords: 'investigacion no verbal gestos postura mirada tono',
      target: 'pages/evidencias.html#ev-investigacion',
      icon: 'search',
    },
    {
      title: 'Reflexiones finales',
      section: 'Reflexiones',
      keywords: 'cierre trimestre aprendizaje conclusion equipo aplicacion proyectos',
      target: 'pages/reflexiones.html',
      icon: 'notebook-text',
    },
    {
      title: 'Reflexión de Carlos Arturo Narvaez',
      section: 'Reflexiones',
      keywords: 'carlos reflexion claridad confirmar acuerdos',
      target: 'pages/reflexiones.html#carlos',
      icon: 'quote',
    },
    {
      title: 'Reflexión de Alejandro Mesa Gutiérres',
      section: 'Reflexiones',
      keywords: 'alejandro reflexion escucha sarcasmo revision de codigo',
      target: 'pages/reflexiones.html#alejandro',
      icon: 'quote',
    },
    {
      title: 'Reflexión de Farid Daniel Cotera Higuita',
      section: 'Reflexiones',
      keywords: 'farid reflexion documentacion primera persona respeto',
      target: 'pages/reflexiones.html#farid',
      icon: 'quote',
    },
    {
      title: 'Conclusión del equipo',
      section: 'Reflexiones',
      keywords: 'calidad software claridad acuerdos cierre',
      target: 'pages/reflexiones.html',
      icon: 'circle-check',
    },
  ];

  var searchModalEl = byId('searchModal');
  var searchInput = byId('hot-search-input');
  var searchResults = byId('search-results');
  var searchModal =
    window.bootstrap && searchModalEl ? bootstrap.Modal.getOrCreateInstance(searchModalEl) : null;
  var selectedIndex = 0;
  var visibleResults = [];

  function highlight(text, query) {
    var safe = escapeHTML(text);
    var term = normalize(query);
    if (!term) return safe;
    var plain = normalize(text);
    var position = plain.indexOf(term);
    if (position < 0) return safe;
    return (
      escapeHTML(text.slice(0, position)) +
      '<mark>' +
      escapeHTML(text.slice(position, position + query.length)) +
      '</mark>' +
      escapeHTML(text.slice(position + query.length))
    );
  }

  function renderResults(query) {
    if (!searchResults) return;
    var term = normalize(query);
    var featured = [
      'index.html#inicio',
      'index.html#introduccion',
      'index.html#tipos',
      'pages/tematica.html',
      'pages/formacion.html',
      'pages/equipo.html',
      'pages/evidencias.html',
      'pages/reflexiones.html',
    ];
    var matches = GLOBAL_SEARCH.map(function (item) {
      var haystack = normalize(item.title + ' ' + item.section + ' ' + item.keywords);
      var score = 0;
      if (!term) score = featured.indexOf(item.target) > -1 ? 2 : 1;
      else if (normalize(item.title).indexOf(term) === 0) score = 6;
      else if (normalize(item.title).indexOf(term) > -1) score = 5;
      else if (normalize(item.section).indexOf(term) > -1) score = 4;
      else if (haystack.indexOf(term) > -1) score = 3;
      else if (
        term.split(' ').every(function (word) {
          return haystack.indexOf(word) > -1;
        })
      )
        score = 2;
      return { item: item, score: score };
    })
      .filter(function (entry) {
        return entry.score > 0;
      })
      .sort(function (a, b) {
        return b.score - a.score;
      })
      .slice(0, 8)
      .map(function (entry) {
        return entry.item;
      });

    visibleResults = matches;
    selectedIndex = 0;

    if (!matches.length) {
      searchResults.innerHTML =
        '<div class="search-empty"><svg class="ico " aria-hidden="true"><use href="#i-search"></use></svg><strong>Sin resultados</strong><p class="small mb-0">Prueba con «asertiva», «equipo» o «evidencias».</p></div>';
      return;
    }

    var html =
      '<div class="search-group-title">' +
      (term ? 'Resultados en todo el sitio' : 'Secciones destacadas') +
      '</div>';
    matches.forEach(function (item, index) {
      html +=
        '<button type="button" class="search-result' +
        (index === 0 ? ' is-selected' : '') +
        '" data-target="' +
        escapeHTML(item.target) +
        '" data-index="' +
        index +
        '">' +
        '<span class="search-result-icon"><svg class="ico" aria-hidden="true"><use href="#i-' +
        item.icon +
        '"></use></svg></span>' +
        '<span class="search-result-text"><strong>' +
        highlight(item.title, query) +
        '</strong><small>' +
        escapeHTML(item.section) +
        '</small></span>' +
        '<svg class="ico " aria-hidden="true"><use href="#i-corner-down-left"></use></svg>' +
        '</button>';
    });
    searchResults.innerHTML = html;
  }

  function siteRoot() {
    return location.pathname.indexOf('/pages/') > -1 ? '../' : './';
  }

  function currentPage() {
    var name = location.pathname.split('/').pop() || 'index.html';
    return location.pathname.indexOf('/pages/') > -1 ? 'pages/' + name : name;
  }

  function goToResult(target) {
    var hashIndex = target.indexOf('#');
    var file = hashIndex > -1 ? target.slice(0, hashIndex) : target;
    var hash = hashIndex > -1 ? target.slice(hashIndex + 1) : '';
    var samePage = !file || file === currentPage();

    if (!samePage) {
      if (searchModal) searchModal.hide();
      window.location.href = siteRoot() + target;
      return;
    }

    if (searchModal) searchModal.hide();
    if (hash) {
      try {
        history.replaceState(null, '', '#' + hash);
      } catch (error) {
        /* hash opcional */
      }
    }
    window.setTimeout(
      function () {
        var destination = hash
          ? byId(hash) || document.querySelector('#' + hash)
          : document.querySelector('main') || document.body;
        if (!destination) return;
        destination.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        destination.classList.remove('search-hit');
        void destination.offsetWidth;
        destination.classList.add('search-hit');
        window.setTimeout(function () {
          destination.classList.remove('search-hit');
        }, 1600);
      },
      searchModal ? 180 : 0
    );
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      renderResults(searchInput.value);
    });
    searchInput.addEventListener('keydown', function (event) {
      if (!visibleResults.length) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        selectedIndex =
          (selectedIndex + (event.key === 'ArrowDown' ? 1 : -1) + visibleResults.length) %
          visibleResults.length;
        all('.search-result', searchResults).forEach(function (button, index) {
          button.classList.toggle('is-selected', index === selectedIndex);
        });
        var active = searchResults.querySelector('.search-result.is-selected');
        if (active) active.scrollIntoView({ block: 'nearest' });
      } else if (event.key === 'Enter') {
        event.preventDefault();
        goToResult(visibleResults[selectedIndex].target);
      }
    });
  }

  if (searchResults) {
    searchResults.addEventListener('click', function (event) {
      var button = event.target.closest('.search-result');
      if (button) goToResult(button.dataset.target);
    });
  }

  all('.hot-chips button').forEach(function (chip) {
    chip.addEventListener('click', function () {
      if (!searchInput) return;
      searchInput.value = chip.dataset.query;
      renderResults(searchInput.value);
      searchInput.focus();
    });
  });

  if (searchModalEl) {
    searchModalEl.addEventListener('shown.bs.modal', function () {
      if (searchInput) {
        searchInput.value = '';
        renderResults('');
        searchInput.focus();
      }
    });
  }

  document.addEventListener('keydown', function (event) {
    var isShortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
    if (!isShortcut || !searchModal) return;
    event.preventDefault();
    searchModal.show();
  });

  renderResults('');

  /* ---------- Fotos del equipo (persistentes en este navegador) ---------- */
  function setMemberPhoto(member, url) {
    var image = byId('foto-preview-' + member);
    var placeholder = byId('foto-placeholder-' + member);
    if (image) {
      image.src = url;
      image.hidden = false;
      var label = image.closest('.photo-upload');
      if (label) label.classList.add('has-photo');
    }
    if (placeholder) placeholder.hidden = true;
    all('[data-photo-for="' + member + '"]').forEach(function (avatar) {
      avatar.src = url;
      avatar.hidden = false;
      var initial = document.querySelector('[data-initial-for="' + member + '"]');
      if (initial) initial.hidden = true;
    });
  }

  all('[data-photo-input]').forEach(function (input) {
    var member = input.dataset.photoInput;

    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      if (file.type.indexOf('image/') !== 0) {
        showToast('Selecciona un archivo de imagen.', 'triangle-alert');
        input.value = '';
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        showToast('La foto debe pesar menos de 8 MB.', 'triangle-alert');
        input.value = '';
        return;
      }
      setMemberPhoto(member, makeURL(file));
      saveRecord('foto-' + member, {
        blob: file,
        name: file.name,
        type: file.type,
        size: file.size,
      })
        .then(function () {
          showToast('Foto guardada en este navegador.', 'camera');
        })
        .catch(function () {
          showToast('Foto visible en esta sesión.', 'camera');
        });
    });
  });

  /* Si una foto no carga, mostramos la inicial en lugar de un icono roto. */
  all('[data-photo-for]').forEach(function (avatar) {
    avatar.addEventListener('error', function () {
      avatar.hidden = true;
      var initial = document.querySelector('[data-initial-for="' + avatar.dataset.photoFor + '"]');
      if (initial) initial.hidden = false;
    });
  });

  /* Restaura las fotos en cualquier página (equipo y reflexiones). */
  var photoMembers = all('[data-photo-input]')
    .map(function (input) {
      return input.dataset.photoInput;
    })
    .concat(
      all('[data-photo-for]').map(function (avatar) {
        return avatar.dataset.photoFor;
      })
    )
    .filter(function (value, index, values) {
      return value && values.indexOf(value) === index;
    });

  photoMembers.forEach(function (member) {
    loadRecord('foto-' + member)
      .then(function (record) {
        var blob = record && (record.blob || record);
        if (blob && blob.size) setMemberPhoto(member, makeURL(blob));
      })
      .catch(function () {
        /* sin persistencia: la carga sigue funcionando */
      });
  });

  /* ---------- Evidencias: filtros y espacios de carga ---------- */
  var filterButtons = all('.evidence-filters .nav-link');
  var evidenceColumns = all('.evidence-col');

  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var filter = button.dataset.filter;
      filterButtons.forEach(function (item) {
        var isActive = item === button;
        item.classList.toggle('active', isActive);
        item.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      evidenceColumns.forEach(function (column) {
        column.hidden = !(filter === 'todos' || column.dataset.evidenceOwner === filter);
      });
    });
  });

  all('[data-file-input]').forEach(function (input) {
    var key = input.dataset.fileInput;
    var card = input.closest('.evidence-card');
    if (!card) return;
    var slot = input.closest('.upload-slot');
    var label = card.querySelector('[data-upload-label="' + key + '"]');
    var thumb = card.querySelector('.evidence-thumb');

    var openLink = document.createElement('a');
    openLink.className = 'file-open';
    openLink.target = '_blank';
    openLink.rel = 'noopener';
    openLink.textContent = 'Abrir';
    openLink.hidden = true;
    if (slot) slot.insertAdjacentElement('afterend', openLink);

    function applyFile(name, url, type, preserveThumb) {
      if (label) label.textContent = name;
      if (slot) slot.classList.add('is-filled');
      openLink.href = url;
      openLink.hidden = false;
      if (!thumb || preserveThumb) return;
      if (type && type.indexOf('image/') === 0) {
        thumb.classList.add('is-image');
        thumb.innerHTML = '<img src="' + url + '" alt="Vista previa de ' + escapeHTML(name) + '">';
      } else {
        thumb.classList.remove('is-image');
        thumb.innerHTML =
          '<svg class="ico " aria-hidden="true"><use href="#i-file-check-2"></use></svg>';
      }
    }

    /* Un archivo guardado por el usuario prevalece sobre el documento de ejemplo. */
    var restorePromise = loadRecord('doc-' + key)
      .then(function (record) {
        var blob = record && (record.blob || record);
        if (!blob || !blob.size) return false;
        applyFile(
          record.name || blob.name || 'Documento',
          makeURL(blob),
          record.type || blob.type || ''
        );
        return true;
      })
      .catch(function () {
        return false;
      });

    if (card.dataset.file) {
      var path = card.dataset.file;
      restorePromise.then(function (restored) {
        if (!restored) applyFile(decodeURIComponent(path.split('/').pop()), path, '', true);
      });
    }

    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      if (file.size > 15 * 1024 * 1024) {
        showToast('El documento supera los 15 MB.', 'triangle-alert');
        input.value = '';
        return;
      }
      applyFile(file.name, makeURL(file), file.type);
      saveRecord('doc-' + key, { blob: file, name: file.name, type: file.type, size: file.size })
        .then(function () {
          showToast('Documento guardado en este navegador.', 'file-check-2');
        })
        .catch(function () {
          showToast('Documento listo en esta sesión.', 'file-check-2');
        });
    });
  });

  /* ---------- Pie ---------- */
  all('[data-year]').forEach(function (element) {
    element.textContent = new Date().getFullYear();
  });

  window.addEventListener('pagehide', function () {
    objectURLs.forEach(function (url) {
      URL.revokeObjectURL(url);
    });
  });
})();
