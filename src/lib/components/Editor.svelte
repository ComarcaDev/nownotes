<script lang="ts">
  import { onDestroy } from "svelte";
  import { openUrl } from "@tauri-apps/plugin-opener";
  import Icon from "./Icon.svelte";
  import ReminderPicker from "./ReminderPicker.svelte";
  import { api, type Item, type Kind, type List, type Recur } from "../api";
  import { fmt, fromInput, toDateInput, RECUR_LABEL } from "../dates";
  import { renderMarkdown, toggleCheckLine, checkLineFromEvent } from "../markdown";
  import { parseTags } from "../items";
  import { safe } from "../safe";

  let {
    item,
    lists,
    onclose,
    onremove,
    compact = false,
  }: { item: Item; lists: List[]; onclose: () => void; onremove: (it: Item) => void; compact?: boolean } = $props();

  let titleEl = $state<HTMLTextAreaElement>();
  let menuOpen = $state(false);

  export function focusTitle() {
    titleEl?.focus();
    titleEl?.select();
  }

  type Draft = {
    kind: Kind; title: string; body: string; listId: number; dueAt: number | null;
    remindAt: number | null; recur: Recur; pinned: boolean; tagsText: string;
  };
  const load = (it: Item): Draft => ({
    kind: it.kind, title: it.title, body: it.body, listId: it.listId, dueAt: it.dueAt,
    remindAt: it.remindAt, recur: it.recur, pinned: it.pinned, tagsText: it.tags.join(", "),
  });

  // svelte-ignore state_referenced_locally
  let d = $state<Draft>(load(item));
  // Un aviso que se repite mueve sus fechas al sonar sin contar como edición: también se miran.
  const stamp = (it: Item) => `${it.updatedAt}|${it.dueAt}|${it.remindAt}`;
  // svelte-ignore state_referenced_locally
  let lastSeen = stamp(item);
  let version = 0;
  let savedVersion = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Los guardados se encadenan: uno no empieza hasta que termina el anterior.
  let queue: Promise<void> = Promise.resolve();
  // svelte-ignore state_referenced_locally
  let preview = $state(item.kind === "note" && item.body.trim() !== "");

  // Si el elemento cambia desde fuera (aviso pospuesto, marcado en la lista…) y no hay cambios sin guardar, se recarga.
  $effect(() => {
    const u = stamp(item);
    if (u !== lastSeen && version === savedVersion) {
      lastSeen = u;
      d = load(item);
    }
  });

  function changed() {
    version++;
    clearTimeout(timer);
    timer = setTimeout(save, 400);
  }

  async function persist() {
    if (version === savedVersion) return;
    const v = version;
    const saved = await safe(() =>
      api.saveItem({
        id: item.id,
        kind: d.kind,
        title: d.title,
        body: d.body,
        listId: d.listId,
        dueAt: d.dueAt,
        remindAt: d.remindAt,
        recur: d.recur,
        pinned: d.pinned,
        tags: parseTags(d.tagsText),
      })
    );
    if (!saved) return; // el toast ya avisó; se reintentará con el siguiente cambio
    lastSeen = stamp(saved);
    savedVersion = v;
  }

  function save(): Promise<void> {
    clearTimeout(timer);
    queue = queue.then(persist);
    return queue;
  }

  onDestroy(() => { save(); });

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    d[key] = value;
    changed();
  }

  async function remove() {
    menuOpen = false;
    await save(); // se guarda lo último para que «Deshacer» lo recupere completo
    onremove({ ...item, ...d, tags: parseTags(d.tagsText) });
  }

  function convert() {
    menuOpen = false;
    if (d.kind === "task") {
      d.kind = "note";
      d.dueAt = null; // las notas no tienen fecha límite
      preview = d.body.trim() !== "";
    } else {
      d.kind = "task";
    }
    changed();
  }

  function clickPreview(e: MouseEvent) {
    // Casilla «- [ ]»: se marca sin salir de la vista previa.
    const line = checkLineFromEvent(e);
    if (line !== null) {
      set("body", toggleCheckLine(d.body, line));
      return;
    }
    const a = (e.target as HTMLElement).closest("a");
    if (a) {
      e.preventDefault();
      openUrl(a.href);
    }
  }

  function autosize(node: HTMLTextAreaElement) {
    const fit = () => { node.style.height = "auto"; node.style.height = node.scrollHeight + "px"; };
    fit();
    node.addEventListener("input", fit);
    return { destroy: () => node.removeEventListener("input", fit) };
  }
</script>

<svelte:window onmousedown={() => (menuOpen = false)} />

<section class="editor" class:compact aria-label="Editor">
  <header>
    {#if compact}
      <button class="icon-btn" title="Volver (Esc)" aria-label="Volver" onclick={onclose}><Icon name="back" /></button>
    {/if}
    <span class="kind-badge">
      <Icon name={d.kind === "note" ? "note" : "tasks"} size={13} />{d.kind === "note" ? "Nota" : "Tarea"}
    </span>
    <span class="grow"></span>
    <button
      class="icon-btn"
      class:on={d.pinned}
      title={d.pinned ? "Desfijar" : "Fijar arriba"}
      aria-label={d.pinned ? "Desfijar" : "Fijar arriba"}
      aria-pressed={d.pinned}
      onclick={() => set("pinned", !d.pinned)}
    >
      <Icon name={d.pinned ? "pinned" : "pin"} />
    </button>
    <div class="more">
      <button
        class="icon-btn"
        title="Más opciones"
        aria-label="Más opciones"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onclick={(e) => { e.stopPropagation(); menuOpen = !menuOpen; }}
      >
        <Icon name="more" />
      </button>
      {#if menuOpen}
        <div class="dropdown" role="menu" tabindex="-1" aria-label="Más opciones" onmousedown={(e) => e.stopPropagation()}>
          <button class="menu-item" role="menuitem" onclick={convert}>
            <Icon name={d.kind === "task" ? "note" : "tasks"} size={14} />Convertir en {d.kind === "task" ? "nota" : "tarea"}
          </button>
          <button class="menu-item danger" role="menuitem" onclick={remove}><Icon name="trash" size={14} />Mover a la papelera</button>
        </div>
      {/if}
    </div>
    {#if !compact}
      <button class="icon-btn" title="Cerrar (Esc)" aria-label="Cerrar" onclick={onclose}><Icon name="x" /></button>
    {/if}
  </header>

  <div class="body">
    <textarea
      bind:this={titleEl}
      class="title"
      rows="1"
      placeholder="Título"
      aria-label="Título"
      value={d.title}
      use:autosize
      oninput={(e) => set("title", e.currentTarget.value.replace(/\n/g, " "))}
      onkeydown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
    ></textarea>

    <div class="field">
      <label class="label" for="ed-list">Lista</label>
      <select id="ed-list" value={d.listId} onchange={(e) => set("listId", Number(e.currentTarget.value))}>
        {#each lists as l (l.id)}<option value={l.id}>{l.name}</option>{/each}
      </select>
    </div>

    {#if d.kind === "task"}
      <div class="field">
        <label class="label" for="ed-due">Fecha</label>
        <div class="row">
          <input id="ed-due" type="date" value={toDateInput(d.dueAt)} onchange={(e) => set("dueAt", fromInput(e.currentTarget.value))} />
          {#if d.dueAt != null}
            <button class="icon-btn" title="Quitar fecha" aria-label="Quitar fecha" onclick={() => set("dueAt", null)}><Icon name="x" size={13} /></button>
          {/if}
        </div>
      </div>
    {/if}

    <div class="field">
      <span class="label">Recordatorio</span>
      <div>
        <ReminderPicker value={d.remindAt} onchange={(v) => set("remindAt", v)} />
      </div>
    </div>

    {#if d.remindAt != null || d.dueAt != null}
      <div class="field">
        <label class="label" for="ed-recur">Repetir</label>
        <select id="ed-recur" value={d.recur} onchange={(e) => set("recur", e.currentTarget.value as Recur)}>
          {#each Object.entries(RECUR_LABEL) as [k, label] (k)}<option value={k}>{label}</option>{/each}
        </select>
      </div>
    {/if}

    <div class="field">
      <label class="label" for="ed-tags">Etiquetas</label>
      <input id="ed-tags" type="text" placeholder="trabajo, casa…" value={d.tagsText} oninput={(e) => set("tagsText", e.currentTarget.value)} />
    </div>

    <div class="notes-head">
      <span class="label">{d.kind === "note" ? "Contenido" : "Notas"}</span>
      <button
        class="icon-btn"
        title={preview ? "Editar" : "Vista previa"}
        aria-label={preview ? "Editar" : "Vista previa"}
        onclick={() => (preview = !preview)}
      >
        <Icon name={preview ? "edit" : "eye"} />
      </button>
    </div>
    {#if preview}
      <div class="markdown preview" role="presentation" onclick={clickPreview} ondblclick={(e) => { if (checkLineFromEvent(e) === null) preview = false; }}>
        {#if d.body.trim()}{@html renderMarkdown(d.body)}{:else}<span class="faint">Sin contenido. Doble clic para escribir.</span>{/if}
      </div>
    {:else}
      <textarea
        class="content"
        aria-label={d.kind === "note" ? "Contenido" : "Notas"}
        placeholder={"Escribe aquí… Admite **negrita**, *cursiva*, listas con - y casillas - [ ]"}
        value={d.body}
        oninput={(e) => set("body", e.currentTarget.value)}
      ></textarea>
    {/if}
  </div>

  <footer class="faint">
    Creado {fmt(item.createdAt)} · Modificado {fmt(item.updatedAt)}
  </footer>
</section>

<style>
  .editor { display: flex; flex-direction: column; min-height: 0; background: var(--layer); border-left: 1px solid var(--border); }
  header { display: flex; align-items: center; gap: 2px; padding: 10px 12px; }
  .editor.compact { border-left: none; background: transparent; flex: 1; }
  .compact header { padding: 6px 8px; }
  .compact .body { padding: 2px 14px 14px; }
  .compact .field { grid-template-columns: 82px 1fr; }
  .compact footer { padding: 6px 14px 10px; }
  .kind-badge {
    display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 8px; border-radius: 999px;
    font-size: 12px; font-weight: 600; background: var(--accent-soft); color: var(--accent);
  }
  .more { position: relative; }
  .dropdown {
    position: absolute; right: 0; top: 34px; z-index: 5; width: 210px; padding: 4px; outline: none;
    display: flex; flex-direction: column; background: var(--solid); border-radius: var(--radius); box-shadow: var(--shadow);
  }
  .body { flex: 1; overflow-y: auto; padding: 4px 18px 18px; display: flex; flex-direction: column; gap: 12px; }
  /* Con poca altura (modo mínimo) los campos no deben encogerse: la zona hace scroll. */
  .body > * { flex-shrink: 0; }
  .title {
    font-family: var(--font-display); font-size: 20px; font-weight: 600; border: none; background: transparent;
    padding: 4px 0; overflow: hidden;
  }
  .title:focus { border: none; background: transparent; padding-bottom: 4px; }
  .field { display: grid; grid-template-columns: 96px 1fr; align-items: start; gap: 8px; }
  .field > .label { padding-top: 6px; }
  .label { font-size: 12px; color: var(--text-2); }
  .row { display: flex; align-items: center; gap: 4px; }
  .notes-head { display: flex; align-items: center; justify-content: space-between; margin-top: 4px; }
  .content { flex: 1; min-height: 180px; line-height: 1.5; }
  .preview {
    flex: 1; min-height: 120px; padding: 8px 10px; border-radius: var(--radius-sm);
    background: var(--control); border: 1px solid var(--border);
  }
  footer { font-size: 11.5px; padding: 8px 18px 12px; }
</style>
