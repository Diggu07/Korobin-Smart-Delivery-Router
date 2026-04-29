const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function attachAutocomplete(inputEl, onSelect) {
  const container = document.createElement('div');
  container.className = 'autocomplete-container';
  container.style.position = 'relative';
  container.style.width = '100%';
  inputEl.parentNode.insertBefore(container, inputEl);
  container.appendChild(inputEl);

  const resultsList = document.createElement('ul');
  resultsList.className = 'autocomplete-results';
  resultsList.style.cssText = `
    display: none;
    position: absolute;
    top: 100%;
    left: 0;
    width: 100%;
    background: #1c1f2b;
    border: 1px solid rgba(255,255,255,0.1);
    border-radius: 8px;
    z-index: 9999;
    max-height: 250px;
    overflow-y: auto;
    margin-top: 5px;
    padding: 0;
    list-style: none;
    box-shadow: 0 10px 30px rgba(0,0,0,0.5);
  `;
  container.appendChild(resultsList);

  const search = debounce(async (query) => {
    if (!query || query.length < 2) {
      resultsList.style.display = 'none';
      return;
    }

    try {
      const res = await fetch(`${NOMINATIM_URL}?q=${encodeURIComponent(query)}&format=json&limit=8&addressdetails=1&featuretype=settlement,road,city`, {
        headers: { 'User-Agent': 'Korobin-DAA-Project' }
      });
      const data = await res.json();
      
      resultsList.innerHTML = '';
      if (data.length === 0) {
        resultsList.style.display = 'none';
        return;
      }

      data.forEach(item => {
        const li = document.createElement('li');
        li.style.cssText = `
          padding: 12px 16px;
          cursor: pointer;
          border-bottom: 1px solid rgba(255,255,255,0.05);
          font-size: 13px;
          color: #a0a6b9;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        `;
        li.textContent = item.display_name;
        
        li.onmouseenter = () => li.style.background = 'rgba(79, 142, 247, 0.1)';
        li.onmouseleave = () => li.style.background = 'transparent';

        // Use mousedown to prevent input blur from closing list before click registers
        li.onmousedown = (e) => {
          e.preventDefault();
          const name = item.address.city || item.address.town || item.address.suburb || item.address.road || item.display_name.split(',')[0];
          inputEl.value = name;
          inputEl.dataset.lat = item.lat;
          inputEl.dataset.lng = item.lon;
          resultsList.style.display = 'none';
          if (onSelect) onSelect(name, item.lat, item.lon, item);
        };
        resultsList.appendChild(li);
      });
      resultsList.style.display = 'block';
    } catch (e) {
      console.error(e);
    }
  }, 400);

  inputEl.oninput = (e) => search(e.target.value);
  
  // Hide on focus out
  inputEl.onblur = () => {
    setTimeout(() => { resultsList.style.display = 'none'; }, 200);
  };
}
