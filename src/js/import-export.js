import { stateManager } from './state.js';
import { getVideoId, parseTimestampList } from './utils.js';
import { renderPins } from './pins.js';
import { renderSidebar } from './sidebar.js';
import { updateUndoButton } from './bookmarks.js';

// Add bookmarks from pasted "1:23:45 Label" lines. Times already bookmarked
// (to the second) are skipped. Undo restores the list from before the import.
// Returns the number of bookmarks added.
export function importTimestampText(text) {
  const bookmarks = stateManager.get('bookmarks') || [];
  const existing = new Set(bookmarks.map(bm => Math.floor(bm.time)));
  const added = parseTimestampList(text).filter(({ time }) => {
    if (existing.has(time)) return false;
    existing.add(time);
    return true;
  });
  if (!added.length) return 0;

  stateManager.set('lastDeleted', { bookmarks: [...bookmarks], type: 'import' });
  stateManager.set('bookmarks', [...bookmarks, ...added]);
  stateManager.saveBookmarks();
  renderPins();
  renderSidebar();
  updateUndoButton();
  return added.length;
}

export function exportBookmarks() {
  const vidId = getVideoId();
  const currentBookmarks = stateManager.get('bookmarks') || [];
  const payload = { videoId: vidId, bookmarks: currentBookmarks };
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const fname = prompt('Filename to save as:', `yt-bookmarks-${vidId}.json`);
  if (!fname) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fname;
  a.click();
  URL.revokeObjectURL(url);
}

export function importBookmarks() {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'application/json';
  inp.onchange = () => {
    const file = inp.files[0];
    const r = new FileReader();
    r.onload = e => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.videoId !== getVideoId()) {
          return alert('⚠️ This file is for a different video.');
        }
        stateManager.set('bookmarks', data.bookmarks);
        stateManager.saveBookmarks();
        renderPins();
        renderSidebar();
      } catch {
        alert('⚠️ Invalid bookmarks file.');
      }
    };
    r.readAsText(file);
  };
  inp.click();
}
