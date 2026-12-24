/**
 * Hybrid Save Store:
 *  - Mode A: Automatically syncs all save slots with Python server (/api/saves/* -> c:\Projects\REKO3\saves\*.json)
 *            so Mobile & PC browsers share saves seamlessly.
 *  - Mode B: Export / Import JSON backup files for portable offline backups.
 *  - Fallback: Works seamlessly with localStorage on static hosts when /api/saves is unavailable.
 */

export const SAVE_KEYS = [
  'reko3_web_save_v1',
  'reko3_web_save_v1_slot_2',
  'reko3_web_save_v1_slot_3',
  'reko3_web_save_v1_slot_4',
  'reko3_web_save_v1_slot_5',
  'reko3_web_save_v1_slot_6',
  'reko3_web_save_v1_slot_7',
  'reko3_web_battle_quick',
];

export class SaveStore {
  constructor() {
    this.serverOnline = false;
  }

  async syncFromServer() {
    try {
      const resp = await fetch('/api/saves', { cache: 'no-store' });
      if (resp.ok) {
        const json = await resp.json();
        if (json && json.ok && json.saves) {
          this.serverOnline = true;
          for (const [key, data] of Object.entries(json.saves)) {
            try {
              localStorage.setItem(key, JSON.stringify(data));
            } catch {
              // ignore storage quota
            }
          }
        }
      }
    } catch {
      this.serverOnline = false;
    }
    // Always ensure Slot 7 is pre-populated with authentic original MSAVE0.R3S (二周目 Lv.99 滿神裝存檔) if empty
    try {
      if (!localStorage.getItem('reko3_web_save_v1_slot_7')) {
        const ngResp = await fetch('./assets/data/msave0_ngplus.json?v=1', { cache: 'no-store' });
        if (ngResp.ok) {
          const ngData = await ngResp.json();
          localStorage.setItem('reko3_web_save_v1_slot_7', JSON.stringify(ngData));
        }
      }
    } catch {
      // ignore if unavailable
    }
    return this.serverOnline;
  }

  save(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // ignore localStorage failure if server succeeds
    }
    fetch(`/api/saves/${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
      .then((r) => {
        if (r.ok) this.serverOnline = true;
      })
      .catch(() => {});
  }

  load(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  hasAnySave() {
    return SAVE_KEYS.some((k) => {
      try {
        return Boolean(localStorage.getItem(k));
      } catch {
        return false;
      }
    });
  }

  exportAllToFile() {
    const bundle = {
      format: 'reko3_web_backup_v1',
      exportedAt: new Date().toISOString(),
      slots: {},
    };
    for (const k of SAVE_KEYS) {
      const d = this.load(k);
      if (d) bundle.slots[k] = d;
    }
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reko3_saves_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return Object.keys(bundle.slots).length;
  }

  importFromFile(onResult) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const slots = parsed?.slots && typeof parsed.slots === 'object' ? parsed.slots : null;
        if (!slots) {
          onResult?.(false, '檔案格式不符（非英傑傳存檔備份檔）。');
          return;
        }
        let count = 0;
        for (const [k, v] of Object.entries(slots)) {
          if (SAVE_KEYS.includes(k) && v && typeof v === 'object') {
            this.save(k, v);
            count++;
          }
        }
        onResult?.(true, `成功匯入 ${count} 筆存檔紀錄！`);
      } catch {
        onResult?.(false, '匯入失敗：無法解析 JSON 檔案。');
      }
    };
    input.click();
  }
}

export const saveStore = new SaveStore();
