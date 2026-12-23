// Copy: the word gives way to a check that draws itself. Without a clipboard the command is selected instead.
document.querySelectorAll('.cmd button').forEach((b) => {
  const word = b.querySelector('span'), code = b.previousElementSibling; let back; b.hidden = false;
  b.onclick = async () => {
    clearTimeout(back);
    try { await navigator.clipboard.writeText(code.textContent); b.classList.add('done'); b.setAttribute('aria-label', 'Copied'); } catch { getSelection().selectAllChildren(code); word.textContent = 'Selected'; }
    back = setTimeout(() => { b.classList.remove('done'); b.removeAttribute('aria-label'); word.textContent = 'Copy'; }, 1800);
  };
});
