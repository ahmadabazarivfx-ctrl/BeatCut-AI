/* BeatCut AI - Premiere Pro ExtendScript bridge (CEP) */
#target premierepro
function BeatCutAI_addMarkers(csv, bpm) {
    try {
        if (!app.project) return "ERROR: No project is open.";
        var seq = app.project.activeSequence;
        if (!seq) return "ERROR: Activate a sequence first.";
        var markers = seq.markers;
        if (!markers) return "ERROR: Cannot access sequence markers.";
        var values = csv.split(",");
        if (values.length > 500) return "ERROR: More than 500 markers requested.";
        var added = 0;
        for (var i = 0; i < values.length; i++) {
            var seconds = Number(values[i]);
            if (isNaN(seconds) || seconds < 0) continue;
            var marker = markers.createMarker(seconds);
            if (marker) {
                added++;
                marker.name = "Beat " + ("000" + (i + 1)).slice(-3);
                marker.comments = "BeatCut AI | Estimated BPM: " + bpm;
            }
        }
        return "OK:" + added;
    } catch (e) { return "ERROR: " + e.toString(); }
}
function BeatCutAI_getActiveSequenceName() {
    try {
        if (!app.project || !app.project.activeSequence) return "NO_SEQUENCE";
        return app.project.activeSequence.name;
    } catch (e) { return "ERROR:" + e.toString(); }
}