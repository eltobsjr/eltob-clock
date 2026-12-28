// SPDX-License-Identifier: MIT
// O clima do próprio GNOME (libgweather e GeoClue). Esta extensão não acessa a rede nem guarda a sua localização.
import GLib from 'gi://GLib';
import GWeather from 'gi://GWeather';

const HORAS = 5;
const limpo = t => {
    const s = String(t ?? '').trim();
    return !s || /^(unknown|desconhecid)/i.test(s) ? '' : s;
};
const graus = ([ok, v]) => (ok ? `${Math.round(v)}°` : null);
const PADRAO = GWeather.TemperatureUnit.DEFAULT;

function cidade(l) {
    const nome = l?.get_name() ?? '';
    if (!l || l.get_level() === GWeather.LocationLevel.CITY || !l.has_coords())
        return nome;
    const perto = GWeather.Location.get_world().find_nearest_city(...l.get_coords())?.get_name() ?? nome;
    return nome.includes(perto) ? perto : nome;
}

/** {cidade, temp, ceu, max, min}, ou null quando não há clima para mostrar. */
export function agora(cliente) {
    try {
        if (!cliente?.available || !cliente.hasLocation || cliente.loading || !cliente.info?.is_valid())
            return null;
        const i = cliente.info, temp = graus(i.get_value_temp(PADRAO));
        return temp && {cidade: cidade(i.location) || 'Clima', temp, ceu: limpo(i.get_conditions()) || limpo(i.get_sky()),
            max: graus(i.get_value_temp_max(PADRAO)), min: graus(i.get_value_temp_min(PADRAO))};
    } catch {
        return null;
    }
}

/** Por que não há clima. */
export function motivo(cliente) {
    if (!cliente?.available)
        return 'O aplicativo Clima não está instalado';
    if (!cliente.hasLocation)
        return 'Sem cidade definida';
    return cliente.loading ? 'Carregando' : cliente.info?.network_error() ? 'Sem rede agora' : 'Sem previsão agora';
}

/** As próximas horas: [["14h", "26°"], …], no máximo uma previsão por hora. */
export function proximas(cliente) {
    const out = [], ja = GLib.DateTime.new_now_local();
    let antes = GLib.DateTime.new_from_unix_local(0);
    try {
        for (const p of cliente.info.get_forecast_list()) {
            const [ok, t] = p.get_value_update(), d = ok && t ? GLib.DateTime.new_from_unix_local(t) : null;
            if (!d || ja.difference(d) > 0 || d.difference(antes) < GLib.TIME_SPAN_HOUR)
                continue;
            out.push([d.format('%Hh'), graus(p.get_value_temp(PADRAO)) ?? '—']);
            if (out.length === HORAS)
                break;
            antes = d;
        }
    } catch { /* sem previsão */ }
    return out;
}
