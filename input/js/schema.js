// Search and expand/collapse for the metadata schema list
(function (doc) {
  const root = doc.getElementById('schema');
  if (!root) return;

  const search = doc.getElementById('schemaSearch');
  const toggle = doc.getElementById('schemaToggle');
  const count = doc.getElementById('schemaCount');
  const empty = doc.getElementById('schemaEmpty');
  const sections = [...root.querySelectorAll('details')];
  const fields = [...root.querySelectorAll('.schema-field')]
    .map(el => ({ el, text: el.textContent.toLowerCase() }));
  let searching = false;

  const hasClosed = () => sections.some(s => !s.hidden && !s.open);

  function updateToggle() {
    toggle.textContent = hasClosed() ? toggle.dataset.expand : toggle.dataset.collapse;
  }

  function applySearch() {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    let matches = 0;
    fields.forEach(({ el, text }) => {
      el.hidden = !words.every(word => text.includes(word));
      if (!el.hidden) matches++;
    });

    sections.forEach(section => {
      const visible = section.querySelectorAll('.schema-field:not([hidden])').length;
      section.hidden = visible === 0;
      section.querySelector('.schema-count').textContent = visible;
      if (words.length) section.open = true;
      else if (searching) section.open = false; // search was just cleared
    });

    searching = words.length > 0;
    count.textContent = matches;
    empty.hidden = matches > 0;
    updateToggle();
  }

  search.addEventListener('input', applySearch);
  toggle.addEventListener('click', () => {
    const open = hasClosed();
    sections.forEach(section => { section.open = open; });
  });
  sections.forEach(section => section.addEventListener('toggle', updateToggle));

  root.querySelector('.schema-bar').hidden = false;
  if (search.value) applySearch(); // text restored by the browser after going back
})(document);
