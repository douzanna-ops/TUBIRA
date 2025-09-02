async function loadPlaylist(id) {
  const res = await fetch(`/api/playlist?playlistId=${id}`);
  const playlist = await res.json();
  const progressRes = await fetch(`/api/progress?playlistId=${id}`);
  const progress = await progressRes.json();
  const list = document.getElementById('videos');
  list.innerHTML = '';
  playlist.items.forEach(v => {
    const li = document.createElement('li');
    li.innerHTML = `<a href="https://www.youtube.com/watch?v=${v.videoId}" target="_blank">${v.title}</a>
      <input type="checkbox" class="complete" data-id="${v.videoId}" />
      <input type="number" class="timestamp" data-id="${v.videoId}" placeholder="seconds" />
      <input type="date" class="schedule" data-id="${v.videoId}" />`;
    list.appendChild(li);
  });
  // apply progress
  Object.entries(progress.videos || {}).forEach(([id, data]) => {
    const checkbox = document.querySelector(`.complete[data-id="${id}"]`);
    const ts = document.querySelector(`.timestamp[data-id="${id}"]`);
    const sched = document.querySelector(`.schedule[data-id="${id}"]`);
    if (checkbox && data.completed) checkbox.checked = true;
    if (ts && data.lastTimestamp) ts.value = data.lastTimestamp;
    if (sched && data.scheduleDate) sched.value = data.scheduleDate;
  });
  attachHandlers(id);
  updateStats(id);
}

function attachHandlers(playlistId) {
  document.querySelectorAll('.complete').forEach(el => {
    el.addEventListener('change', () => saveProgress(playlistId, el.dataset.id, {
      completed: el.checked,
      dateCompleted: el.checked ? new Date().toISOString().slice(0,10) : null
    }));
  });
  document.querySelectorAll('.timestamp').forEach(el => {
    el.addEventListener('change', () => saveProgress(playlistId, el.dataset.id, {
      lastTimestamp: Number(el.value)
    }));
  });
  document.querySelectorAll('.schedule').forEach(el => {
    el.addEventListener('change', () => saveProgress(playlistId, el.dataset.id, {
      scheduleDate: el.value
    }));
  });
}

async function saveProgress(playlistId, videoId, data) {
  await fetch('/api/progress', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playlistId, videoId, ...data })
  });
  updateStats(playlistId);
}

async function updateStats(id) {
  const res = await fetch(`/api/stats?playlistId=${id}`);
  const stats = await res.json();
  const div = document.getElementById('stats');
  div.textContent = `Completed ${stats.completed}/${stats.total} (${stats.percentage}%), Streak: ${stats.streak}`;
}

document.getElementById('loadBtn').addEventListener('click', () => {
  const id = document.getElementById('playlistId').value.trim();
  if (id) loadPlaylist(id);
});
