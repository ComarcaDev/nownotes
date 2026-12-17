<script lang="ts">
  import { onMount } from "svelte";
  import { enable, disable, isEnabled } from "@tauri-apps/plugin-autostart";
  import { open, save } from "@tauri-apps/plugin-dialog";
  import { openUrl } from "@tauri-apps/plugin-opener";
  import Icon from "./Icon.svelte";
  import ShortcutsSettings from "./ShortcutsSettings.svelte";
  import AppearanceSettings from "./AppearanceSettings.svelte";
  import { api, type BackupInfo, type Info, type Settings } from "../api";
  import { SOUNDS, playSound, parseVolume } from "../sound";
  import { checkForUpdate, type UpdateInfo } from "../updates";
  import { listen } from "@tauri-apps/api/event";
  import ResetButton from "./ResetButton.svelte";
  import { confirmDanger } from "../confirm";
  import { getInfo } from "../info";
  import { ALL_RESETTABLE, isModified, resetWithUndo, SETTING_DEFAULTS, type ResettableKey } from "../defaults";

  let { onclose }: { onclose: () => void } = $props();

  let s = $state<Settings>({});
  let info = $state<Info | null>(null);
  let autostart = $state(false);
  let backups = $state<BackupInfo[]>([]);
  let message = $state("");
  let error = $state("");
  let checking = $state(false);
  let update = $state<UpdateInfo | null | undefined>(undefined);
  let closeBtn = $state<HTMLButtonElement>();

  onMount(() => {
    closeBtn?.focus(); // el foco entra en el diálogo
    // Cada carga es independiente: si una falla, las demás siguen.
    api.settings().then((v) => (s = v)).catch((e) => (error = String(e)));
    getInfo().then((v) => (info = v)).catch(() => {});
    api.listBackups().then((v) => (backups = v)).catch(() => {});
    isEnabled().then((v) => (autostart = v)).catch(() => (autostart = false));
    // Restablecer, «Deshacer» u otra ventana: los controles reflejan el valor guardado.
    let unlisten: (() => void) | undefined;
    listen<[string, string]>("settings-changed", (e) => {
      const [key, value] = e.payload;
      s[key] = value;
    }).then((u) => (unlisten = u));
    return () => unlisten?.();
  });

  // ---------- restablecer ----------

  const volumeChanged = $derived(parseVolume(s.volume) !== parseVolume(SETTING_DEFAULTS.volume));
  const mod = (k: ResettableKey) => (k === "volume" ? volumeChanged : isModified(k, s[k]));
  // El archivo de sonido propio solo cuenta si está en uso; al restablecer también se olvida.
  const REMINDER_KEYS: ResettableKey[] = ["sound", "volume", "native_toast"];
  const GENERAL_KEYS: ResettableKey[] = ["close_to_tray", "update_check"];
  const defaultsOf = (keys: ResettableKey[]) => Object.fromEntries(keys.map((k) => [k, SETTING_DEFAULTS[k]]));

  function reset(what: string, ...keys: ResettableKey[]) {
    clearMessages();
    resetWithUndo(what, defaultsOf(keys));
  }

  async function resetAll() {
    const ok = await confirmDanger(
      "¿Restablecer todos los ajustes?",
      "Todo volverá a como estaba al instalar NowNotes: apariencia, sonidos, opciones generales y atajos.\n\nTus tareas, notas, listas y copias de seguridad no se tocan.",
      "Sí, restablecer",
      "No"
    );
    if (!ok) return;
    clearMessages();
    await resetWithUndo("todos los ajustes", defaultsOf(ALL_RESETTABLE));
  }

  function clearMessages() {
    error = "";
    message = "";
  }

  async function setKey(key: string, value: string): Promise<boolean> {
    clearMessages();
    try {
      await api.setSetting(key, value);
      s[key] = value;
      return true;
    } catch (e) {
      error = String(e);
      return false;
    }
  }

  async function toggleAutostart() {
    clearMessages();
    try {
      if (autostart) await disable(); else await enable();
      autostart = await isEnabled();
    } catch (e) {
      error = String(e);
    }
  }

  /** Elige un archivo de sonido. Devuelve false si se canceló. */
  async function pickSound(): Promise<boolean> {
    const path = await open({ multiple: false, filters: [{ name: "Audio", extensions: ["wav", "mp3", "ogg"] }] });
    if (typeof path !== "string") return false;
    return (await setKey("sound_path", path)) && (await setKey("sound", "custom"));
  }

  async function onSoundChange(sel: HTMLSelectElement) {
    const v = sel.value;
    if (v === "custom" && !s.sound_path) {
      if (!(await pickSound())) sel.value = s.sound; // cancelado: vuelve a la opción anterior
    } else {
      await setKey("sound", v);
    }
  }

  async function doExport() {
    clearMessages();
    const date = new Date().toISOString().slice(0, 10);
    const path = await save({ defaultPath: `nownotes-${date}.json`, filters: [{ name: "JSON", extensions: ["json"] }] });
    if (!path) return;
    try { await api.exportData(path); message = "Copia exportada."; } catch (e) { error = String(e); }
  }

  async function doImport() {
    clearMessages();
    const path = await open({ multiple: false, filters: [{ name: "JSON", extensions: ["json"] }] });
    if (typeof path !== "string") return;
    try {
      const r = await api.importData(path);
      message = `Importados ${r.imported} elementos.` + (r.skipped ? ` ${r.skipped} ya estaban y no se duplicaron.` : "");
    } catch (e) { error = String(e); }
  }

  function backupLabel(b: BackupInfo): string {
    const when = new Date(b.modified).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    const kind = b.name.includes("antes-de-restaurar") ? " · antes de restaurar" : "";
    return `${when}${kind}`;
  }

  async function restore(b: BackupInfo) {
    const ok = await confirmDanger(
      "¿Restaurar esta copia?",
      `Los datos actuales se sustituirán por los de la copia del ${backupLabel(b)}. Antes se guarda una copia del estado actual, por si quieres volver.`,
      "Restaurar"
    );
    if (!ok) return;
    clearMessages();
    try {
      await api.restoreBackup(b.name);
      location.reload(); // recarga la interfaz con los datos restaurados
    } catch (e) {
      error = String(e);
    }
  }

  async function checkNow() {
    checking = true;
    clearMessages();
    try {
      update = await checkForUpdate(info?.version ?? "0.0.0");
    } catch {
      error = "No se pudo comprobar: revisa la conexión a internet.";
    } finally {
      checking = false;
    }
  }
</script>

<svelte:window onkeydown={(e) => { if (e.key === "Escape") onclose(); }} />

<div class="backdrop" role="presentation" onclick={(e) => { if (e.target === e.currentTarget) onclose(); }}>
  <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="settings-title">
    <header>
      <h2 id="settings-title">Ajustes</h2>
      <button class="icon-btn" title="Cerrar (Esc)" aria-label="Cerrar ajustes" bind:this={closeBtn} onclick={onclose}><Icon name="x" /></button>
    </header>

    <div class="content">
      <AppearanceSettings onerror={(m) => (error = m)} />
      <ShortcutsSettings />

      <section>
        <div class="head">
          <h3>Recordatorios</h3>
          {#if REMINDER_KEYS.some(mod)}
            <button class="btn subtle small-btn" onclick={() => reset("los recordatorios", ...REMINDER_KEYS, "sound_path")}><Icon name="restore" size={13} />Restablecer</button>
          {/if}
        </div>
        <div class="row">
          <div class="lbl">Sonido<ResetButton show={mod("sound")} label="el sonido (Campanilla)" onclick={() => reset("el sonido", "sound")} /></div>
          <div class="ctl">
            <select aria-label="Sonido del aviso" value={s.sound} onchange={(e) => onSoundChange(e.currentTarget)}>
              {#each SOUNDS as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
            </select>
            <button class="icon-btn" title="Probar" aria-label="Probar sonido" onclick={() => playSound(s.sound, parseVolume(s.volume), s.sound_path)}>
              <Icon name="play" />
            </button>
          </div>
        </div>
        {#if s.sound === "custom"}
          <div class="row">
            <div class="faint small path" title={s.sound_path}>{s.sound_path || "Ningún archivo"}</div>
            <button class="btn" onclick={pickSound}>Elegir archivo…</button>
          </div>
        {/if}
        <div class="row">
          <div class="lbl">Volumen<ResetButton show={volumeChanged} label="el volumen (70 %)" onclick={() => reset("el volumen", "volume")} /></div>
          <input type="range" min="0" max="1" step="0.05" aria-label="Volumen" value={parseVolume(s.volume)} onchange={(e) => setKey("volume", e.currentTarget.value)} />
        </div>
        <label class="row">
          <div><div class="lbl">Notificación de Windows<ResetButton show={mod("native_toast")} label="la notificación de Windows (activada)" onclick={() => reset("la notificación de Windows", "native_toast")} /></div><div class="faint small">Además de la ventana de aviso, enviar una notificación al centro de actividades.</div></div>
          <input type="checkbox" class="toggle" checked={s.native_toast !== "0"} onchange={(e) => setKey("native_toast", e.currentTarget.checked ? "1" : "0")} />
        </label>
      </section>

      <section>
        <div class="head">
          <h3>General</h3>
          {#if GENERAL_KEYS.some(mod)}
            <button class="btn subtle small-btn" onclick={() => reset("las opciones generales", ...GENERAL_KEYS)}><Icon name="restore" size={13} />Restablecer</button>
          {/if}
        </div>
        <label class="row">
          <div><div class="lbl">Seguir en la bandeja al cerrar<ResetButton show={mod("close_to_tray")} label="seguir en la bandeja (activado)" onclick={() => reset("seguir en la bandeja", "close_to_tray")} /></div><div class="faint small">Necesario para recibir avisos con la ventana cerrada.</div></div>
          <input type="checkbox" class="toggle" checked={s.close_to_tray !== "0"} onchange={(e) => setKey("close_to_tray", e.currentTarget.checked ? "1" : "0")} />
        </label>
        <label class="row">
          <div><div>Iniciar con Windows</div><div class="faint small">Arranca minimizada en la bandeja.</div></div>
          <input type="checkbox" class="toggle" checked={autostart} onchange={toggleAutostart} />
        </label>
        <label class="row">
          <div><div class="lbl">Buscar actualizaciones<ResetButton show={mod("update_check")} label="buscar actualizaciones (activado)" onclick={() => reset("buscar actualizaciones", "update_check")} /></div><div class="faint small">Una vez al día, consulta en GitHub si hay una versión nueva. No descarga nada.</div></div>
          <input type="checkbox" class="toggle" checked={s.update_check !== "0"} onchange={(e) => setKey("update_check", e.currentTarget.checked ? "1" : "0")} />
        </label>
        <div class="row">
          <div>
            <div>NowNotes {info?.version ?? ""}</div>
            {#if update === null}<div class="faint small">Tienes la última versión.</div>
            {:else if update}<div class="small accent">Versión {update.version} disponible.</div>{/if}
          </div>
          {#if update}
            <button class="btn primary" onclick={() => openUrl(update!.url)}>Ver novedades</button>
          {:else}
            <button class="btn" disabled={checking} onclick={checkNow}>{checking ? "Comprobando…" : "Buscar ahora"}</button>
          {/if}
        </div>
      </section>

      <section>
        <h3>Datos</h3>
        <div class="row">
          <div class="info">
            <div>{info?.portable ? "Modo portable" : "Instalada"}</div>
            <div class="faint small path" title={info?.dataDir}>{info?.dataDir}</div>
          </div>
        </div>
        <div class="row buttons">
          <button class="btn" onclick={doExport}>Exportar copia…</button>
          <button class="btn" onclick={doImport}>Importar…</button>
        </div>

        <div class="sub">
          <span>Copias de seguridad automáticas</span>
          <button class="btn subtle" onclick={() => api.openBackupsDir()}><Icon name="list" size={13} />Abrir carpeta</button>
        </div>
        {#if backups.length === 0}
          <div class="faint small empty">Se crea una copia al día; se conservan las últimas {info?.backupKeep ?? 7}.</div>
        {:else}
          {#each backups as b (b.name)}
            <div class="row slim">
              <div class="small">{backupLabel(b)} <span class="faint">· {Math.max(1, Math.round(b.size / 1024))} KB</span></div>
              <button class="btn subtle" onclick={() => restore(b)}><Icon name="restore" size={13} />Restaurar</button>
            </div>
          {/each}
        {/if}
      </section>

      {#if error}<div class="msg error">{error}</div>{/if}
      {#if message}<div class="msg">{message}</div>{/if}

      <div class="reset-all">
        <div>
          <div>Restablecer todos los ajustes</div>
          <div class="faint small">Apariencia, sonidos, opciones generales y atajos. No afecta a tus tareas ni notas.</div>
        </div>
        <button class="btn" onclick={resetAll}><Icon name="restore" size={13} />Restablecer todo…</button>
      </div>
    </div>
  </div>
</div>

<style>
  .backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.3); display: grid; place-items: center; z-index: 10; }
  .dialog {
    width: min(580px, calc(100vw - 24px)); max-height: calc(100vh - 32px); display: flex; flex-direction: column;
    background: var(--solid); border-radius: var(--radius); box-shadow: var(--shadow);
  }
  header { display: flex; align-items: center; justify-content: space-between; padding: 16px 16px 4px 24px; }
  h2 { margin: 0; font-family: var(--font-display); font-size: 20px; font-weight: 600; }
  .content { overflow-y: auto; padding: 0 24px 20px; }
  h3 { font-size: 13px; font-weight: 600; margin: 16px 0 6px; }
  .row {
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    background: var(--card); border: 1px solid var(--border); padding: 12px 14px; margin-bottom: 3px; border-radius: 6px;
  }
  .row.slim { padding: 6px 6px 6px 14px; }
  .row.buttons { justify-content: flex-start; gap: 8px; }
  .info { min-width: 0; }
  .head { display: flex; align-items: center; justify-content: space-between; min-height: 38px; }
  .small-btn { font-size: 12px; padding: 3px 8px; margin-top: 10px; }
  .lbl { display: inline-flex; align-items: center; min-height: 20px; }
  .reset-all {
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    margin-top: 22px; padding: 14px; border-radius: 6px; border: 1px dashed var(--border-strong);
  }
  .sub { display: flex; align-items: center; justify-content: space-between; margin: 12px 2px 4px; font-size: 12px; color: var(--text-2); }
  .empty { padding: 4px 2px; }
  .ctl { display: flex; align-items: center; gap: 4px; }
  .small { font-size: 12px; }
  .accent { color: var(--accent); }
  .path { max-width: 400px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; user-select: text; }
  .toggle { appearance: none; width: 40px; height: 20px; border-radius: 10px; border: 1px solid var(--text-2); position: relative; flex: none; margin: 0; }
  .toggle::after { content: ""; position: absolute; width: 12px; height: 12px; border-radius: 50%; background: var(--text-2); top: 3px; left: 4px; transition: left 0.15s; }
  .toggle:checked { background: var(--accent); border-color: var(--accent); }
  .toggle:checked::after { left: 22px; background: var(--accent-text); }
  input[type="range"] { accent-color: var(--accent); width: 180px; }
  .msg { margin-top: 12px; padding: 8px 12px; border-radius: 6px; background: var(--accent-soft); }
  .msg.error { background: rgba(196, 43, 28, 0.12); color: var(--danger); }
</style>
