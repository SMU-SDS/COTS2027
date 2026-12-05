/* Interactive campus map for the Venue & Travel page (pages/venue.md).
   The places, their coordinates and their notes live in the numbered list on
   that page, so add or edit places there. Coordinates come from OpenStreetMap
   and were checked against SMU's own campus map. The map uses Leaflet with
   the standard OpenStreetMap tiles, which need no API key. */
(function () {
  /* The id must differ from the Campus map heading's automatic id (campus-map). */
  var el = document.getElementById('campus-map-canvas');
  var key = document.getElementById('campus-map-key');
  if (!el || !key || !window.L) return;

  var items = Array.prototype.slice.call(key.querySelectorAll('li[data-lat]'));
  if (!items.length) return;

  var map = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.5 });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  var tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  /* If no street tiles can load, say so on the map instead of showing a blank box. */
  var tileShown = false;
  tiles.on('tileload', function () { tileShown = true; el.classList.remove('map-offline'); });
  tiles.on('tileerror', function () { if (!tileShown) el.classList.add('map-offline'); });

  var campus = [];
  var all = [];
  items.forEach(function (li, i) {
    var lat = parseFloat(li.getAttribute('data-lat'));
    var lng = parseFloat(li.getAttribute('data-lng'));
    var kind = li.getAttribute('data-kind') || 'venue';
    var nameEl = li.querySelector('strong');
    var noteEl = li.querySelector('.place-note');
    var name = nameEl ? nameEl.textContent : '';
    var address = li.getAttribute('data-address');
    var number = String(i + 1);

    var icon = L.divIcon({
      className: 'map-pin map-pin-' + kind,
      html: '<span>' + number + '</span>',
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      popupAnchor: [0, -15]
    });
    var marker = L.marker([lat, lng], { icon: icon, title: name, alt: number + '. ' + name, riseOnHover: true }).addTo(map);

    var box = document.createElement('div');
    box.className = 'map-popup';
    var title = document.createElement('strong');
    title.textContent = name;
    box.appendChild(title);
    if (noteEl) {
      var note = document.createElement('span');
      note.textContent = noteEl.textContent;
      box.appendChild(note);
    }
    if (address) {
      var addr = document.createElement('span');
      addr.className = 'map-popup-address';
      addr.textContent = address;
      box.appendChild(addr);
    }
    var link = document.createElement('a');
    link.href = 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'Directions';
    box.appendChild(link);
    marker.bindPopup(box);

    all.push([lat, lng]);
    if (kind !== 'transit') campus.push([lat, lng]);

    function focusPlace() {
      map.setView([lat, lng], 18);
      marker.openPopup();
      var r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    li.tabIndex = 0;
    li.setAttribute('role', 'button');
    li.addEventListener('click', focusPlace);
    li.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); focusPlace(); }
    });
  });

  /* The opening view fits the campus places. The DART station is one tap away in the list. */
  var bounds = L.latLngBounds(campus.length ? campus : all);
  function showAll() {
    map.closePopup();
    map.fitBounds(bounds, { padding: [30, 30], maxZoom: 17 });
  }

  var Reset = L.Control.extend({
    options: { position: 'topright' },
    onAdd: function () {
      var b = L.DomUtil.create('button', 'map-reset');
      b.type = 'button';
      b.textContent = 'Show all places';
      L.DomEvent.disableClickPropagation(b);
      L.DomEvent.on(b, 'click', showAll);
      return b;
    }
  });
  map.addControl(new Reset());

  if (el.clientWidth > 0) showAll(); else map.setView(bounds.getCenter(), 16);

  /* The map can start hidden or change size, so refit the first time it gets a size. */
  if (window.ResizeObserver) {
    var sized = el.clientWidth > 0;
    new ResizeObserver(function () {
      if (!el.clientWidth) return;
      map.invalidateSize();
      if (!sized) { sized = true; showAll(); }
    }).observe(el);
  }
})();
