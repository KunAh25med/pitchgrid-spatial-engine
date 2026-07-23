var map = L.map('map', { 
    crs: L.CRS.Simple, 
    minZoom: -1, 
    maxZoom: 2, 
    zoomControl: false, 
    attributionControl: false 
});

var bounds = [[0, 0], [68, 105]];
map.fitBounds(bounds);

// Custom Controls
var customControls = L.control({ position: 'topleft' });
customControls.onAdd = function() {
    var div = L.DomUtil.create('div', 'leaflet-control-custom-group');
    div.innerHTML = `
        <button class="leaflet-control-btn" title="Zoom In" onclick="map.zoomIn()">+</button>
        <button class="leaflet-control-btn" title="Zoom Out" onclick="map.zoomOut()">−</button>
        <button class="leaflet-control-btn" title="Reset Extent" onclick="map.fitBounds([[0, 0], [68, 105]])" style="font-size:16px;">⤢</button>
    `;
    return div;
};
customControls.addTo(map);

// PostGIS Badge
var postgisBadge = L.control({ position: 'topright' });
postgisBadge.onAdd = function() {
    var div = L.DomUtil.create('div', 'postgis-badge-control');
    div.innerHTML = `<span class="postgis-icon"></span> PostGIS Engine • SRID 0`;
    return div;
};
postgisBadge.addTo(map);

var lineStyle = { color: '#0f172a', weight: 2, fill: false };
var markStyle = { color: '#0f172a', weight: 1.5 };

// Pitch Drawing
L.rectangle([[0, 0], [68, 105]], { color: '#0f172a', weight: 2.5, fillColor: '#ffffff', fillOpacity: 1 }).addTo(map);
L.polyline([[0, 52.5], [68, 52.5]], lineStyle).addTo(map);
L.circle([34, 52.5], { radius: 9.15, ...lineStyle }).addTo(map);
L.circle([34, 52.5], { radius: 0.3, fillColor: '#0f172a', fill: true, color: '#0f172a' }).addTo(map);

// Penalty Areas
L.rectangle([[13.85, 0], [54.15, 16.5]], lineStyle).addTo(map);
L.rectangle([[24.85, 0], [43.15, 5.5]], lineStyle).addTo(map);
L.circle([34, 11], { radius: 0.3, fillColor: '#0f172a', fill: true, color: '#0f172a' }).addTo(map);

var leftArcCoords = [];
for (var angle = -53; angle <= 53; angle++) {
    var rad = angle * Math.PI / 180;
    leftArcCoords.push([34 + 9.15 * Math.sin(rad), 11 + 9.15 * Math.cos(rad)]);
}
L.polyline(leftArcCoords, lineStyle).addTo(map);

L.rectangle([[13.85, 88.5], [54.15, 105]], lineStyle).addTo(map);
L.rectangle([[24.85, 99.5], [43.15, 105]], lineStyle).addTo(map);
L.circle([34, 94], { radius: 0.3, fillColor: '#0f172a', fill: true, color: '#0f172a' }).addTo(map);

var rightArcCoords = [];
for (var angle = 127; angle <= 233; angle++) {
    var rad = angle * Math.PI / 180;
    rightArcCoords.push([34 + 9.15 * Math.sin(rad), 94 + 9.15 * Math.cos(rad)]);
}
L.polyline(rightArcCoords, lineStyle).addTo(map);

// Goals & Corners
L.rectangle([[30.34, -2], [37.66, 0]], { color: '#0f172a', weight: 1.8, fillColor: '#f1f5f9', fillOpacity: 0.8 }).addTo(map);
L.rectangle([[30.34, 105], [37.66, 107]], { color: '#0f172a', weight: 1.8, fillColor: '#f1f5f9', fillOpacity: 0.8 }).addTo(map);

L.polyline([[1, 0], [0, 1]], { color: '#0f172a', weight: 1.5 }).addTo(map);
L.polyline([[67, 0], [68, 1]], { color: '#0f172a', weight: 1.5 }).addTo(map);
L.polyline([[0, 104], [1, 105]], { color: '#0f172a', weight: 1.5 }).addTo(map);
L.polyline([[68, 104], [67, 105]], { color: '#0f172a', weight: 1.5 }).addTo(map);

L.polyline([[-1.5, 9.15], [0, 9.15]], markStyle).addTo(map);
L.polyline([[68, 9.15], [69.5, 9.15]], markStyle).addTo(map);
L.polyline([[-1.5, 95.85], [0, 95.85]], markStyle).addTo(map);
L.polyline([[68, 95.85], [69.5, 95.85]], markStyle).addTo(map);

// Scale HUD
var scaleHud = L.control({ position: 'bottomleft' });
scaleHud.onAdd = function() {
    var div = L.DomUtil.create('div', 'scale-hud');
    div.innerHTML = `
        <div style="display:flex; align-items:center; gap:5px;">
            <div class="scale-bar-graphic"></div>
            <span><b>10m</b></span>
        </div>
        <span style="color:#cbd5e1;">|</span>
        <span>Attack ➔</span>
    `;
    return div;
};
scaleHud.addTo(map);

// Coords HUD
var coordsHud = L.control({ position: 'bottomright' });
coordsHud.onAdd = function() {
    var div = L.DomUtil.create('div', 'coords-hud');
    div.id = 'live-coords';
    div.innerHTML = 'X: <b>0.00m</b> | Y: <b>0.00m</b>';
    return div;
};
coordsHud.addTo(map);

map.on('mousemove', function(e) {
    var x = Math.max(0, Math.min(105, e.latlng.lng)).toFixed(2);
    var y = Math.max(0, Math.min(68, e.latlng.lat)).toFixed(2);
    document.getElementById('live-coords').innerHTML = `X: <b>${x}m</b> | Y: <b>${y}m</b>`;
});

// Layers & Tools Logic
var zonesLayer = L.layerGroup();
var gridActive = false;

[13.85, 24.85, 43.15, 54.15].forEach(y => L.polyline([[y, 0], [y, 105]], { color: '#94a3b8', weight: 1, dashArray: '3, 3' }).addTo(zonesLayer));
[16.5, 33.0, 52.5, 72.0, 88.5].forEach(x => L.polyline([[0, x], [68, x]], { color: '#94a3b8', weight: 1, dashArray: '3, 3' }).addTo(zonesLayer));

function toggleTacticalGrid() {
    gridActive = !gridActive;
    document.getElementById('gridBtn').classList.toggle('active', gridActive);
    if (gridActive) map.addLayer(zonesLayer); else map.removeLayer(zonesLayer);
}

var channelsLayer = L.layerGroup();
var channelsActive = false;

[13.85, 24.85, 43.15, 54.15].forEach(y => L.polyline([[y, 0], [y, 105]], { color: '#0284c7', weight: 1.5, dashArray: '4, 4' }).addTo(channelsLayer));
L.rectangle([[24.85, 72], [43.15, 88.5]], { color: '#0284c7', fillColor: '#38bdf8', fillOpacity: 0.25, weight: 1.5 }).addTo(channelsLayer);
L.marker([34, 80.25], { icon: L.divIcon({ className: 'zone-highlight-label', html: 'Zone 14' }) }).addTo(channelsLayer);

L.marker([60, 52.5], { icon: L.divIcon({ className: 'zone-label', html: 'Left Wing' }) }).addTo(channelsLayer);
L.marker([48.65, 52.5], { icon: L.divIcon({ className: 'zone-label', html: 'Left Half-Space' }) }).addTo(channelsLayer);
L.marker([34, 52.5], { icon: L.divIcon({ className: 'zone-label', html: 'Central Channel' }) }).addTo(channelsLayer);
L.marker([19.35, 52.5], { icon: L.divIcon({ className: 'zone-label', html: 'Right Half-Space' }) }).addTo(channelsLayer);
L.marker([8, 52.5], { icon: L.divIcon({ className: 'zone-label', html: 'Right Wing' }) }).addTo(channelsLayer);

function toggle5Channels() {
    channelsActive = !channelsActive;
    document.getElementById('channelsBtn').classList.toggle('active', channelsActive);
    if (channelsActive) map.addLayer(channelsLayer); else map.removeLayer(channelsLayer);
}

var shotConeLayer = L.layerGroup().addTo(map);
var shotConeActive = false;

function toggleShotCone() {
    shotConeActive = !shotConeActive;
    document.getElementById('coneBtn').classList.toggle('active', shotConeActive);
    if (!shotConeActive) shotConeLayer.clearLayers();
}

map.on('click', function(e) {
    if (!shotConeActive) return;
    shotConeLayer.clearLayers();

    var x = e.latlng.lng;
    var y = e.latlng.lat;

    var targetGoalX = (x >= 52.5) ? 105 : 0;
    var goalName = (targetGoalX === 105) ? "Right Goal" : "Left Goal";
    var goalY1 = 30.34;
    var goalY2 = 37.66;
    var goalCenterY = 34.0;

    var dist = Math.sqrt(Math.pow(targetGoalX - x, 2) + Math.pow(goalCenterY - y, 2)).toFixed(2);

    var a = Math.sqrt(Math.pow(targetGoalX - x, 2) + Math.pow(goalY1 - y, 2));
    var b = Math.sqrt(Math.pow(targetGoalX - x, 2) + Math.pow(goalY2 - y, 2));
    var c = 7.32;
    var angleRad = Math.acos((Math.pow(a, 2) + Math.pow(b, 2) - Math.pow(c, 2)) / (2 * a * b));
    var angleDeg = (angleRad * (180 / Math.PI)).toFixed(1);

    L.polygon([[y, x], [goalY1, targetGoalX], [goalY2, targetGoalX]], {
        color: '#0284c7', fillColor: '#38bdf8', fillOpacity: 0.35, weight: 2
    }).addTo(shotConeLayer);

    var marker = L.circleMarker([y, x], {
        radius: 6, fillColor: '#f43f5e', color: '#ffffff', weight: 2, fillOpacity: 1
    }).addTo(shotConeLayer);

    var popupContent = `
        <div class="shot-popup-content">
            <div class="shot-popup-title">🎯 Shot Metrics (${goalName})</div>
            <div>Coordinates: <b>X: ${x.toFixed(1)}m, Y: ${y.toFixed(1)}m</b></div>
            <div>Dist to Goal: <span class="shot-val">${dist} m</span></div>
            <div>Shot Angle (θ): <span class="shot-val">${angleDeg}°</span></div>
        </div>
    `;

    marker.bindPopup(popupContent, { className: 'shot-popup' }).openPopup();
});

function clearPitchCanvas() {
    shotConeLayer.clearLayers();
    if (shotConeActive) toggleShotCone();
    if (gridActive) toggleTacticalGrid();
    if (channelsActive) toggle5Channels();
}

function exportPitchImage() {
    var captureElement = document.getElementById('captureFrame');
    
    map.invalidateSize();
    map.fitBounds([[0, 0], [68, 105]]);

    setTimeout(function() {
        html2canvas(captureElement, {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            backgroundColor: "#ffffff",
            width: captureElement.offsetWidth,
            height: captureElement.offsetHeight,
            scrollX: 0,
            scrollY: 0
        }).then(function(canvas) {
            var link = document.createElement('a');
            link.download = `PitchGrid_Tactical_Analysis_${Date.now()}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        });
    }, 200);
}

function toggleCodePanel() {
    var btn = document.getElementById('toggleCodeBtn');
    var content = document.getElementById('codeContent');
    btn.classList.toggle('active');
    content.classList.toggle('show');
}

var sqlSnippets = {
    schema: `<span style="color:#64748b;">-- 1. Create spatial table for player tracking & events</span>
<span style="color:#38bdf8;">CREATE TABLE</span> pitch_events (
    id <span style="color:#f43f5e;">SERIAL PRIMARY KEY</span>,
    player_id <span style="color:#f43f5e;">INT</span>,
    event_type <span style="color:#f43f5e;">VARCHAR(50)</span>,
    geom <span style="color:#f43f5e;">geometry(Point, 0)</span> <span style="color:#64748b;">-- Metric 2D Plane</span>
);

<span style="color:#64748b;">-- 2. Define pitch bounds envelope (105m x 68m)</span>
<span style="color:#38bdf8;">SELECT</span> ST_MakeEnvelope(0, 0, 105, 68, 0) <span style="color:#38bdf8;">AS</span> pitch_bounds;`,

    halfspace: `<span style="color:#64748b;">-- Query passes received in Left Half-Space zone</span>
<span style="color:#38bdf8;">SELECT</span> player_id, event_type, geom 
<span style="color:#38bdf8;">FROM</span> pitch_events 
<span style="color:#38bdf8;">WHERE</span> ST_Within(
    geom, 
    ST_MakeEnvelope(16.5, 43.15, 88.5, 54.15, 0)
);`,

    shot: `<span style="color:#64748b;">-- Measure shot distance (m) to goal center (105, 34)</span>
<span style="color:#38bdf8;">SELECT</span> id, 
       ST_Distance(geom, ST_MakePoint(105, 34)) <span style="color:#38bdf8;">AS</span> dist_to_goal
<span style="color:#38bdf8;">FROM</span> pitch_events
<span style="color:#38bdf8;">WHERE</span> event_type = <span style="color:#f43f5e;">'Shot'</span>;`
};

function switchSql(type, btn) {
    document.querySelectorAll('.sql-tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('sqlBox').innerHTML = sqlSnippets[type];
}