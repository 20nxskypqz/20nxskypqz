import { THAI_MONTHS, formatDateKey } from './thai-calendar.js';
import { el, parseDateKey, shiftDateKey } from './calendar-views.js';

export function formatDurationClock(totalSec) {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDurationThai(totalSec) {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) return `${h} ชม. ${m} นาที`;
  if (m > 0) return `${m} นาที ${s} วิ`;
  return `${s} วินาที`;
}

export function renderTodoView(container, state, handlers) {
  container.replaceChildren();

  const layout = el('div', 'grid grid-cols-1 lg:grid-cols-12 gap-5');

  const sidebar = el('aside', 'lg:col-span-4 space-y-4');

  const listsCard = el('div', 'p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800');
  const listsHead = el('div', 'flex items-center justify-between mb-3');
  listsHead.appendChild(el('h2', 'font-bold text-base', 'ลิสต์ทั้งหมด'));
  const addListBtn = el('button', 'px-2.5 py-1 rounded-lg bg-brand text-white text-xs font-medium hover:bg-brandSoft', '+ สร้างลิสต์');
  addListBtn.type = 'button';
  addListBtn.addEventListener('click', () => handlers.onCreateTodoList());
  listsHead.appendChild(addListBtn);
  listsCard.appendChild(listsHead);

  if (state.todoLists.length === 0) {
    listsCard.appendChild(el('p', 'text-xs text-neutral-400 py-4 text-center', 'ยังไม่มีลิสต์ กดสร้างลิสต์ใหม่ได้เลย'));
  } else {
    const listWrap = el('div', 'space-y-1.5');
    for (const list of state.todoLists) {
      const count = state.todoItems.filter((t) => t.listId === list.id && !t.completed).length;
      const active = state.selectedTodoListId === list.id;
      const row = el(
        'button',
        `w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition ${
          active
            ? 'border-brand bg-brand/10 font-semibold'
            : 'border-neutral-200 dark:border-neutral-800 hover:border-brand'
        }`
      );
      row.type = 'button';
      const left = el('div', 'flex items-center gap-2 min-w-0');
      const dot = el('span', 'w-3 h-3 rounded-full shrink-0');
      dot.style.backgroundColor = list.color || state.profile.brandColor || '#FF6411';
      left.appendChild(dot);
      left.appendChild(el('span', 'text-sm thai-truncate min-w-0 flex-1', list.name));
      row.appendChild(left);
      row.appendChild(el('span', 'text-xs text-neutral-500 shrink-0', String(count)));
      row.addEventListener('click', () => handlers.onSelectTodoList(list.id));
      listWrap.appendChild(row);
    }
    listsCard.appendChild(listWrap);
  }
  sidebar.appendChild(listsCard);

  const subjCard = el('div', 'p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800');
  const subjHead = el('div', 'flex items-center justify-between mb-3');
  subjHead.appendChild(el('h3', 'font-bold text-sm', 'วิชาของฉัน'));
  const addSubjBtn = el('button', 'text-xs text-brand font-semibold hover:underline', '+ เพิ่มวิชา');
  addSubjBtn.type = 'button';
  addSubjBtn.addEventListener('click', () => handlers.onOpenSubjectModal(null));
  subjHead.appendChild(addSubjBtn);
  subjCard.appendChild(subjHead);

  if (state.subjects.length === 0) {
    subjCard.appendChild(el('p', 'text-xs text-neutral-400 text-center py-2', 'ยังไม่มีรายวิชา'));
  } else {
    const chips = el('div', 'flex flex-wrap gap-1.5');
    for (const s of state.subjects) {
      const chip = el('button', 'px-2.5 py-1 rounded-lg text-xs text-white font-medium flex items-center gap-1 hover:opacity-90');
      chip.type = 'button';
      chip.style.backgroundColor = s.color || state.profile.brandColor || '#FF6411';
      chip.appendChild(el('span', 'thai-text', s.name));
      chip.addEventListener('click', () => handlers.onOpenSubjectModal(s));
      chips.appendChild(chip);
    }
    subjCard.appendChild(chips);
  }
  sidebar.appendChild(subjCard);
  layout.appendChild(sidebar);

  const main = el('section', 'lg:col-span-8');
  const activeList = state.todoLists.find((l) => l.id === state.selectedTodoListId);

  if (!activeList) {
    main.appendChild(
      el('div', 'p-10 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center text-sm text-neutral-400', 'เลือกลิสต์ทางด้านซ้าย หรือสร้างลิสต์ใหม่เพื่อเริ่มจดงาน')
    );
    layout.appendChild(main);
    container.appendChild(layout);
    return;
  }

  const headBar = el('div', 'flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-neutral-200 dark:border-neutral-800');
  const titleSide = el('div', 'flex items-center gap-2.5 min-w-0');
  const listDot = el('span', 'w-4 h-4 rounded-full shrink-0');
  listDot.style.backgroundColor = activeList.color || state.profile.brandColor || '#FF6411';
  titleSide.appendChild(listDot);
  titleSide.appendChild(el('h2', 'text-2xl font-bold thai-truncate', activeList.name));
  headBar.appendChild(titleSide);

  const actionSide = el('div', 'flex items-center gap-2');
  const addSecBtn = el('button', 'px-3 py-1.5 rounded-xl bg-brand text-white text-xs sm:text-sm font-medium hover:bg-brandSoft flex items-center gap-1');
  addSecBtn.type = 'button';
  addSecBtn.appendChild(el('span', 'material-symbols-outlined text-[17px]', 'create_new_folder'));
  addSecBtn.appendChild(el('span', '', 'เพิ่มหัวข้อย่อย'));
  addSecBtn.addEventListener('click', () => handlers.onAddTodoSection(activeList));

  const delListBtn = el('button', 'px-2.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 hover:text-brand', 'ลบลิสต์');
  delListBtn.type = 'button';
  delListBtn.addEventListener('click', () => handlers.onDeleteTodoList(activeList));

  actionSide.append(addSecBtn, delListBtn);
  headBar.appendChild(actionSide);
  main.appendChild(headBar);

  if (state.subjects.length > 0) {
    const filterBar = el('div', 'flex items-center gap-1.5 flex-wrap mb-4');
    const allChip = el(
      'button',
      `px-2.5 py-1 rounded-lg text-xs border transition ${
        state.todoSubjectFilter === 'all' ? 'bg-brand text-white border-brand font-semibold' : 'border-neutral-200 dark:border-neutral-800'
      }`,
      'ทุกวิชา'
    );
    allChip.type = 'button';
    allChip.addEventListener('click', () => handlers.onFilterTodoSubject('all'));
    filterBar.appendChild(allChip);

    for (const subj of state.subjects) {
      const selected = state.todoSubjectFilter === subj.id;
      const btn = el(
        'button',
        `px-2.5 py-1 rounded-lg text-xs border transition flex items-center gap-1.5 ${
          selected ? 'text-white border-transparent font-semibold' : 'border-neutral-200 dark:border-neutral-800'
        }`
      );
      btn.type = 'button';
      if (selected) {
        btn.style.backgroundColor = subj.color || '#FF6411';
      } else {
        const d = el('span', 'w-2 h-2 rounded-full');
        d.style.backgroundColor = subj.color || '#FF6411';
        btn.appendChild(d);
      }
      btn.appendChild(el('span', 'thai-text', subj.name));
      btn.addEventListener('click', () => handlers.onFilterTodoSubject(subj.id));
      filterBar.appendChild(btn);
    }
    main.appendChild(filterBar);
  }

  const sections = Array.isArray(activeList.sections) && activeList.sections.length > 0
    ? activeList.sections
    : [{ id: 'general', title: 'รายการทั่วไป' }];

  const sectionsWrap = el('div', 'space-y-4');
  for (const sec of sections) {
    const secCard = el('div', 'p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800');
    const secHead = el('div', 'flex items-center justify-between gap-2 pb-2 mb-3 border-b border-neutral-100 dark:border-neutral-800');
    secHead.appendChild(el('h3', 'font-bold text-base thai-truncate', sec.title));
    if (sections.length > 1 || sec.id !== 'general') {
      const delSec = el('button', 'text-xs text-neutral-400 hover:text-brand shrink-0', 'ลบหัวข้อ');
      delSec.type = 'button';
      delSec.addEventListener('click', () => handlers.onDeleteTodoSection(activeList, sec.id));
      secHead.appendChild(delSec);
    }
    secCard.appendChild(secHead);

    const secItems = state.todoItems.filter((item) => {
      if (item.listId !== activeList.id) return false;
      const itemSec = item.sectionId || 'general';
      if (itemSec !== sec.id) return false;
      if (state.todoSubjectFilter !== 'all' && item.subjectId !== state.todoSubjectFilter) return false;
      return true;
    });

    const itemsList = el('div', 'space-y-2 mb-3');
    if (secItems.length === 0) {
      itemsList.appendChild(el('p', 'text-xs text-neutral-400 py-1', 'ยังไม่มีรายการในหัวข้อนี้'));
    } else {
      for (const item of secItems) {
        const subj = state.subjects.find((s) => s.id === item.subjectId);
        const row = el('div', 'p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2');
        const left = el('div', 'flex items-center gap-2.5 min-w-0 flex-1');
        const cb = el('input', 'accent-brand w-4 h-4 shrink-0 cursor-pointer');
        cb.type = 'checkbox';
        cb.checked = Boolean(item.completed);
        cb.addEventListener('change', () => handlers.onToggleTodoItem(item));
        left.appendChild(cb);

        const txt = el('div', 'min-w-0 flex-1');
        txt.appendChild(el('div', `text-sm thai-truncate ${item.completed ? 'line-through text-neutral-400' : 'font-medium'}`, item.title));
        const subMeta = el('div', 'flex items-center gap-1.5 flex-wrap mt-0.5');
        if (subj) {
          const pill = el('span', 'text-[10px] px-2 py-0.5 rounded-md text-white font-medium', subj.name);
          pill.style.backgroundColor = subj.color || '#FF6411';
          subMeta.appendChild(pill);
        }
        if (item.dueDate) {
          const dObj = parseDateKey(item.dueDate);
          subMeta.appendChild(el('span', 'text-[11px] text-neutral-400', `${dObj.getDate()} ${THAI_MONTHS[dObj.getMonth()]}`));
        }
        if (subMeta.childNodes.length > 0) txt.appendChild(subMeta);
        left.appendChild(txt);
        row.appendChild(left);

        const delBtn = el('button', 'text-neutral-400 hover:text-brand flex items-center shrink-0');
        delBtn.type = 'button';
        delBtn.appendChild(el('span', 'material-symbols-outlined text-[18px]', 'delete'));
        delBtn.addEventListener('click', () => handlers.onDeleteTodoItem(item.id));
        row.appendChild(delBtn);

        itemsList.appendChild(row);
      }
    }
    secCard.appendChild(itemsList);

    const addForm = el('form', 'pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-2');
    let pickedSubjectId = state.todoSubjectFilter !== 'all' ? state.todoSubjectFilter : '';

    const inputRow = el('div', 'flex gap-2');
    const titleInput = el('input', 'flex-1 px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-transparent text-sm focus:outline-none focus:border-brand');
    titleInput.type = 'text';
    titleInput.placeholder = 'เพิ่มรายการใหม่...';
    titleInput.required = true;

    const dateInput = el('input', 'w-32 px-2 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs');
    dateInput.type = 'date';

    const submitBtn = el('button', 'px-3.5 py-1.5 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold shrink-0', 'เพิ่ม');
    submitBtn.type = 'submit';
    inputRow.append(titleInput, dateInput, submitBtn);
    addForm.appendChild(inputRow);

    if (state.subjects.length > 0) {
      const subjPickRow = el('div', 'flex items-center gap-1.5 flex-wrap');
      subjPickRow.appendChild(el('span', 'text-[11px] text-neutral-400', 'วิชา :'));
      const renderPickButtons = () => {
        while (subjPickRow.childNodes.length > 1) subjPickRow.removeChild(subjPickRow.lastChild);
        for (const s of state.subjects) {
          const isPicked = pickedSubjectId === s.id;
          const b = el(
            'button',
            `px-2 py-0.5 rounded-md text-[11px] border transition ${
              isPicked ? 'text-white border-transparent font-semibold' : 'border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
            }`,
            s.name
          );
          b.type = 'button';
          if (isPicked) b.style.backgroundColor = s.color || '#FF6411';
          b.addEventListener('click', () => {
            pickedSubjectId = isPicked ? '' : s.id;
            renderPickButtons();
          });
          subjPickRow.appendChild(b);
        }
      };
      renderPickButtons();
      addForm.appendChild(subjPickRow);
    }

    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!titleInput.value.trim()) return;
      handlers.onAddTodoItem({
        listId: activeList.id,
        sectionId: sec.id,
        title: titleInput.value.trim(),
        subjectId: pickedSubjectId,
        dueDate: dateInput.value || ''
      });
      titleInput.value = '';
      dateInput.value = '';
    });

    secCard.appendChild(addForm);
    sectionsWrap.appendChild(secCard);
  }

  main.appendChild(sectionsWrap);
  layout.appendChild(main);
  container.appendChild(layout);
}

export function renderStudyTimerView(container, state, handlers) {
  container.replaceChildren();
  const t = state.timer;
  const todayKey = formatDateKey(new Date());

  const layout = el('div', 'grid grid-cols-1 lg:grid-cols-12 gap-5');

  const leftCol = el('section', 'lg:col-span-6 p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col gap-4');

  const modeBar = el('div', 'grid grid-cols-2 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800');
  const swBtn = el(
    'button',
    `py-2 rounded-lg text-sm font-semibold transition ${
      t.mode === 'stopwatch' ? 'bg-brand text-white' : 'text-neutral-600 dark:text-neutral-300'
    }`,
    'จับเวลาเดินหน้า'
  );
  swBtn.type = 'button';
  swBtn.addEventListener('click', () => handlers.onSetTimerMode('stopwatch'));

  const cdBtn = el(
    'button',
    `py-2 rounded-lg text-sm font-semibold transition ${
      t.mode === 'countdown' ? 'bg-brand text-white' : 'text-neutral-600 dark:text-neutral-300'
    }`,
    'นับเวลาถอยหลัง'
  );
  cdBtn.type = 'button';
  cdBtn.addEventListener('click', () => handlers.onSetTimerMode('countdown'));
  modeBar.append(swBtn, cdBtn);
  leftCol.appendChild(modeBar);

  const subjSection = el('div');
  const subjTop = el('div', 'flex items-center justify-between mb-2');
  subjTop.appendChild(el('span', 'text-xs font-semibold text-neutral-500', 'เลือกวิชาที่กำลังอ่าน'));
  const addSubjBtn = el('button', 'text-xs text-brand font-semibold hover:underline', '+ เพิ่ม / แก้ไขวิชา');
  addSubjBtn.type = 'button';
  addSubjBtn.addEventListener('click', () => handlers.onOpenSubjectModal(null));
  subjTop.appendChild(addSubjBtn);
  subjSection.appendChild(subjTop);

  const subjPills = el('div', 'flex flex-wrap gap-1.5');
  const generalBtn = el(
    'button',
    `px-3 py-1 rounded-xl text-xs border transition ${
      !t.subjectId ? 'bg-brand text-white border-brand font-semibold' : 'border-neutral-300 dark:border-neutral-700'
    }`,
    'ทั่วไป'
  );
  generalBtn.type = 'button';
  generalBtn.addEventListener('click', () => handlers.onSelectTimerSubject(''));
  subjPills.appendChild(generalBtn);

  for (const s of state.subjects) {
    const active = t.subjectId === s.id;
    const b = el(
      'button',
      `px-3 py-1 rounded-xl text-xs border transition flex items-center gap-1.5 ${
        active ? 'text-white border-transparent font-semibold' : 'border-neutral-300 dark:border-neutral-700'
      }`
    );
    b.type = 'button';
    if (active) {
      b.style.backgroundColor = s.color || '#FF6411';
    } else {
      const dot = el('span', 'w-2 h-2 rounded-full');
      dot.style.backgroundColor = s.color || '#FF6411';
      b.appendChild(dot);
    }
    b.appendChild(el('span', 'thai-text', s.name));
    b.addEventListener('click', () => handlers.onSelectTimerSubject(s.id));
    subjPills.appendChild(b);
  }
  subjSection.appendChild(subjPills);
  leftCol.appendChild(subjSection);

  if (t.mode === 'countdown' && !t.running && t.elapsedSec === 0) {
    const cdSetRow = el('div', 'flex items-center justify-center gap-2 flex-wrap');
    for (const mins of [15, 25, 45, 60]) {
      const pBtn = el(
        'button',
        `px-3 py-1 rounded-lg text-xs border ${
          t.targetSec === mins * 60 ? 'bg-brand text-white border-brand font-semibold' : 'border-neutral-300 dark:border-neutral-700'
        }`,
        `${mins} นาที`
      );
      pBtn.type = 'button';
      pBtn.addEventListener('click', () => handlers.onSetCountdownMinutes(mins));
      cdSetRow.appendChild(pBtn);
    }
    const customMin = el('input', 'w-24 px-2 py-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs text-center');
    customMin.type = 'number';
    customMin.min = '1';
    customMin.max = '600';
    customMin.placeholder = 'กำหนดนาที';
    customMin.addEventListener('change', () => {
      const v = parseInt(customMin.value, 10);
      if (v > 0) handlers.onSetCountdownMinutes(v);
    });
    cdSetRow.appendChild(customMin);
    leftCol.appendChild(cdSetRow);
  }

  const displaySec = t.mode === 'countdown' ? Math.max(0, t.targetSec - t.elapsedSec) : t.elapsedSec;
  const clockBox = el('div', 'py-8 text-center rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800');
  const activeSubj = state.subjects.find((s) => s.id === t.subjectId);
  clockBox.appendChild(el('div', 'text-xs font-semibold text-brand mb-2', activeSubj ? activeSubj.name : 'ทั่วไป'));
  const clockText = el('div', 'text-5xl sm:text-6xl font-bold tracking-wider tabular-nums', formatDurationClock(displaySec));
  clockText.id = 'timerClockDisplay';
  clockBox.appendChild(clockText);
  leftCol.appendChild(clockBox);

  const controls = el('div', 'grid grid-cols-3 gap-2');
  const toggleBtn = el(
    'button',
    'col-span-2 py-3 rounded-xl bg-brand text-white font-semibold hover:bg-brandSoft flex items-center justify-center gap-1.5'
  );
  toggleBtn.type = 'button';
  toggleBtn.appendChild(el('span', 'material-symbols-outlined text-[20px]', t.running ? 'pause' : 'play_arrow'));
  toggleBtn.appendChild(el('span', '', t.running ? 'พักชั่วคราว' : t.elapsedSec > 0 ? 'จับเวลาต่อ' : 'เริ่มจับเวลา'));
  toggleBtn.addEventListener('click', () => handlers.onToggleTimer());

  const resetBtn = el('button', 'py-3 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm font-medium hover:border-brand', 'รีเซ็ต');
  resetBtn.type = 'button';
  resetBtn.addEventListener('click', () => handlers.onResetTimer());
  controls.append(toggleBtn, resetBtn);
  leftCol.appendChild(controls);

  if (t.elapsedSec > 0) {
    const saveBtn = el('button', 'w-full py-2.5 rounded-xl bg-black text-white dark:bg-white dark:text-black font-semibold text-sm hover:opacity-90 flex items-center justify-center gap-1.5');
    saveBtn.type = 'button';
    saveBtn.appendChild(el('span', 'material-symbols-outlined text-[18px]', 'save'));
    saveBtn.appendChild(el('span', '', `บันทึกเวลา (${formatDurationThai(t.elapsedSec)})`));
    saveBtn.addEventListener('click', () => handlers.onSaveTimerSession());
    leftCol.appendChild(saveBtn);
  }

  layout.appendChild(leftCol);

  const rightCol = el('section', 'lg:col-span-6 space-y-4');

  const statsCard = el('div', 'p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800');
  const statsHead = el('div', 'flex items-center justify-between gap-2 mb-4');
  statsHead.appendChild(el('h3', 'font-bold text-base', 'สถิติเวลาอ่านหนังสือ'));

  const periodWrap = el('div', 'flex gap-1');
  for (const p of [
    { id: 'today', label: 'วันนี้' },
    { id: 'week', label: '7 วัน' },
    { id: 'all', label: 'ทั้งหมด' }
  ]) {
    const pb = el(
      'button',
      `px-2.5 py-1 rounded-lg text-xs border ${
        state.studyStatsPeriod === p.id ? 'bg-brand text-white border-brand font-semibold' : 'border-neutral-200 dark:border-neutral-800'
      }`,
      p.label
    );
    pb.type = 'button';
    pb.addEventListener('click', () => handlers.onChangeStudyStatsPeriod(p.id));
    periodWrap.appendChild(pb);
  }
  statsHead.appendChild(periodWrap);
  statsCard.appendChild(statsHead);

  const weekStartKey = shiftDateKey(todayKey, -6);
  const filteredLogs = state.studyLogs.filter((log) => {
    if (state.studyStatsPeriod === 'today') return log.dateKey === todayKey;
    if (state.studyStatsPeriod === 'week') return log.dateKey >= weekStartKey;
    return true;
  });

  const totalSec = filteredLogs.reduce((acc, l) => acc + (Number(l.durationSec) || 0), 0);
  const totalBox = el('div', 'p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-900 mb-4 flex items-center justify-between');
  totalBox.appendChild(el('span', 'text-xs text-neutral-500', 'เวลารวมในช่วงที่เลือก'));
  totalBox.appendChild(el('span', 'text-xl font-bold text-brand', formatDurationThai(totalSec)));
  statsCard.appendChild(totalBox);

  const bySubject = new Map();
  for (const log of filteredLogs) {
    const key = log.subjectId || '__general__';
    bySubject.set(key, (bySubject.get(key) || 0) + (Number(log.durationSec) || 0));
  }

  if (bySubject.size === 0) {
    statsCard.appendChild(el('p', 'text-xs text-neutral-400 text-center py-4', 'ยังไม่มีสถิติในช่วงเวลานี้'));
  } else {
    const barsWrap = el('div', 'space-y-3');
    const sortedEntries = [...bySubject.entries()].sort((a, b) => b[1] - a[1]);
    for (const [sid, sec] of sortedEntries) {
      const sObj = state.subjects.find((s) => s.id === sid);
      const name = sObj ? sObj.name : 'ทั่วไป';
      const color = sObj ? (sObj.color || '#FF6411') : (state.profile.brandColor || '#FF6411');
      const pct = totalSec > 0 ? Math.round((sec / totalSec) * 100) : 0;

      const row = el('div');
      const labelRow = el('div', 'flex items-center justify-between text-xs mb-1');
      labelRow.appendChild(el('span', 'font-semibold thai-text', name));
      labelRow.appendChild(el('span', 'text-neutral-500', `${formatDurationThai(sec)} (${pct}%)`));
      row.appendChild(labelRow);

      const track = el('div', 'w-full h-2.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden');
      const fill = el('div', 'h-full rounded-full');
      fill.style.width = `${pct}%`;
      fill.style.backgroundColor = color;
      track.appendChild(fill);
      row.appendChild(track);
      barsWrap.appendChild(row);
    }
    statsCard.appendChild(barsWrap);
  }
  rightCol.appendChild(statsCard);

  const logsCard = el('div', 'p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800');
  logsCard.appendChild(el('h3', 'font-bold text-base mb-3', 'บันทึกเวลาล่าสุด'));
  if (state.studyLogs.length === 0) {
    logsCard.appendChild(el('p', 'text-xs text-neutral-400 text-center py-4', 'ยังไม่มีบันทึกการอ่านหนังสือ'));
  } else {
    const list = el('div', 'space-y-2 max-h-64 overflow-y-auto');
    for (const log of state.studyLogs.slice(0, 20)) {
      const sObj = state.subjects.find((s) => s.id === log.subjectId);
      const dObj = parseDateKey(log.dateKey || todayKey);
      const row = el('div', 'p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2');
      const left = el('div', 'flex items-center gap-2 min-w-0');
      const dot = el('span', 'w-2.5 h-2.5 rounded-full shrink-0');
      dot.style.backgroundColor = sObj ? sObj.color : (state.profile.brandColor || '#FF6411');
      left.appendChild(dot);
      const info = el('div', 'min-w-0');
      info.appendChild(el('div', 'text-sm font-semibold thai-truncate', sObj ? sObj.name : 'ทั่วไป'));
      info.appendChild(el('div', 'text-[11px] text-neutral-400', `${dObj.getDate()} ${THAI_MONTHS[dObj.getMonth()]} • ${log.mode === 'countdown' ? 'นับถอยหลัง' : 'จับเวลา'}`));
      left.appendChild(info);
      row.appendChild(left);

      const right = el('div', 'flex items-center gap-2 shrink-0');
      right.appendChild(el('span', 'text-xs font-bold text-brand', formatDurationThai(log.durationSec)));
      const del = el('button', 'text-neutral-400 hover:text-brand flex items-center');
      del.type = 'button';
      del.appendChild(el('span', 'material-symbols-outlined text-[16px]', 'delete'));
      del.addEventListener('click', () => handlers.onDeleteStudyLog(log.id));
      right.appendChild(del);
      row.appendChild(right);
      list.appendChild(row);
    }
    logsCard.appendChild(list);
  }
  rightCol.appendChild(logsCard);

  layout.appendChild(rightCol);
  container.appendChild(layout);
}
