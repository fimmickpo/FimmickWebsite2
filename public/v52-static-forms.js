// Static draft only: no network calls, submission or success confirmation.
document.querySelectorAll('form[data-static="true"]').forEach(form => {
  form.addEventListener('submit', event => { event.preventDefault(); event.stopImmediatePropagation(); }, true);
  form.submit = () => false;
});
document.querySelectorAll('[data-unwired]').forEach(link => {
  link.addEventListener('click', event => { event.preventDefault(); event.stopImmediatePropagation(); });
});
