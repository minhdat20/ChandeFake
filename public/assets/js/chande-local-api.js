/* =============================================================================
 * CHANDE — Local API Shim for /api/messages & /api/submit
 * Enables full Gallery postcard love-notes & Registration/Partner form flow
 * locally via localStorage without requiring external backend credentials.
 * ========================================================================== */
(() => {
  'use strict';

  const MSG_STORAGE_KEY = 'chande_local_messages_v1';
  const FORM_STORAGE_KEY = 'chande_local_submissions_v1';

  const SEED_MESSAGES = {
    'assets/img/gallery/billy/002-m.webp': [
      {
        image: 'assets/img/gallery/billy/002-m.webp',
        name: 'Mingg',
        avatar: '🐶',
        text: 'Ba ngày ở Ke Retreat thật sự yên bình và ấm áp. Hẹn gặp lại mọi người mùa sau!',
        createdAt: 1760000100000
      },
      {
        image: 'assets/img/gallery/billy/002-m.webp',
        name: 'Kaixa',
        avatar: '🦊',
        text: 'Cảm ơn tất cả anh chị em đã cùng lắng nghe và sẻ chia.',
        createdAt: 1760000200000
      }
    ],
    'assets/img/gallery/billy/003-m.webp': [
      {
        image: 'assets/img/gallery/billy/003-m.webp',
        name: 'HuyP',
        avatar: '🐻',
        text: 'Không khí buổi sáng giữa rừng thông đẹp không quên được.',
        createdAt: 1760000300000
      }
    ],
    'assets/img/gallery/billy/004-m.webp': [
      {
        image: 'assets/img/gallery/billy/004-m.webp',
        name: 'Hanlion',
        avatar: '🐯',
        text: 'Nắng lên rực rỡ — kỷ niệm đáng nhớ nhất năm!',
        createdAt: 1760000400000
      }
    ]
  };

  function loadAllMessages() {
    const out = structuredClone(SEED_MESSAGES);
    try {
      const raw = JSON.parse(localStorage.getItem(MSG_STORAGE_KEY) || '{}');
      if (raw && typeof raw === 'object') {
        for (const [k, list] of Object.entries(raw)) {
          if (!Array.isArray(list)) continue;
          out[k] = [...list, ...(out[k] || [])];
        }
      }
    } catch {}
    return out;
  }

  function saveMessage(entry) {
    try {
      const raw = JSON.parse(localStorage.getItem(MSG_STORAGE_KEY) || '{}');
      const store = raw && typeof raw === 'object' ? raw : {};
      const list = Array.isArray(store[entry.image]) ? store[entry.image] : [];
      list.unshift(entry);
      store[entry.image] = list;
      localStorage.setItem(MSG_STORAGE_KEY, JSON.stringify(store));
    } catch {}
  }

  function jsonResponse(obj, status = 200) {
    return new Response(JSON.stringify(obj), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function chandeLocalFetch(input, init) {
    let urlObj = null;
    try {
      const rawUrl = typeof input === 'string' ? input : input?.url || '';
      urlObj = new URL(rawUrl, window.location.href);
    } catch {
      return origFetch(input, init);
    }

    if (urlObj.origin === window.location.origin) {
      if (urlObj.pathname === '/api/messages') {
        const method = String(init?.method || (typeof input === 'object' && input?.method) || 'GET').toUpperCase();
        if (method === 'POST') {
          let body = {};
          try {
            body = JSON.parse(init?.body || '{}');
          } catch {}
          const image = String(body.image || '').trim();
          const text = String(body.text || '').trim().slice(0, 500);
          const name = String(body.name || '').trim().slice(0, 40) || 'Anonymous';
          const avatar = String(body.avatar || '🐺');
          if (!image || !text) {
            return jsonResponse({ ok: false, error: 'invalid' }, 400);
          }
          saveMessage({ image, name, text, avatar, createdAt: Date.now() });
          return jsonResponse({ ok: true });
        }

        const all = loadAllMessages();
        if (urlObj.searchParams.get('ping')) {
          return jsonResponse({ ok: true });
        }
        if (urlObj.searchParams.get('all')) {
          return jsonResponse({ ok: true, all });
        }
        const imgKey = urlObj.searchParams.get('image') || '';
        return jsonResponse({ ok: true, messages: all[imgKey] || [] });
      }

      if (urlObj.pathname === '/api/submit') {
        try {
          const body = JSON.parse(init?.body || '{}');
          const list = JSON.parse(localStorage.getItem(FORM_STORAGE_KEY) || '[]');
          list.push({ ...body, submittedAt: Date.now() });
          localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(list));
        } catch {}
        await new Promise((r) => setTimeout(r, 180));
        return jsonResponse({ ok: true });
      }
    }

    return origFetch(input, init);
  };
})();
