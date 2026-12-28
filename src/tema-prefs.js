// As cores do tema e a escolha de tema, para as janelas de configurações (ajustes.js).
// Arquivo compartilhado: a origem é ~/dev/linux/eltob-ui/ui (copiado por `eltob sincroniza`).
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

const ARQUIVO = GLib.build_filenamev([GLib.get_user_config_dir(), 'eltob-theme', 'tema.json']);
// Moldura de fábrica: vale quando não há tema gravado
const MOLDURA = {mantle: '#1e2030', crust: '#181a28', text: '#dfe5fa', subtext0: '#aeb7d6', accent: '#eeb572', accent_ink: '#1d1406',
    veu: '#cad3f5', green: '#a6da95', yellow: '#eed49f', red: '#ed8796', sky: '#a9b8ef', peach: '#f5a97f'};

function le() {
    try {
        return JSON.parse(new TextDecoder().decode(GLib.file_get_contents(ARQUIVO)[1])) ?? {};
    } catch {
        return {};
    }
}

/** As cores de uma extensão: as do tema dela, senão as do geral. */
export function coresDe(id) {
    const d = le(), c = d.cores_de?.[id] ?? d.cores ?? {};
    return Object.fromEntries(Object.entries(MOLDURA).map(([k, v]) => [k, /^#[0-9a-f]{6}$/i.test(c[k] ?? '') ? c[k] : v]));
}

/** Chama `fn` quando o tema muda. Devolve a função que para de vigiar. */
export function aoTrocarTema(fn) {
    const v = Gio.File.new_for_path(ARQUIVO).monitor_file(Gio.FileMonitorFlags.WATCH_MOVES, null), id = v.connect('changed', () => fn());
    return () => {
        v.disconnect(id);
        v.cancel();
    };
}

// sem a Central instalada (comando `eltob`), só existe o tema de fábrica
const central = GLib.build_filenamev([GLib.get_home_dir(), '.local', 'bin', 'eltob']);
const temCentral = GLib.file_test(central, GLib.FileTest.IS_EXECUTABLE);

function chama(...args) {
    try {
        Gio.Subprocess.new([central, ...args], Gio.SubprocessFlags.STDOUT_SILENCE);
    } catch (e) {
        console.error(`eltob: ${e.message}`);
    }
}

/** O tema de uma extensão. null quando não há o que escolher. */
export function escolhaTema(id) {
    if (!temCentral)
        return null;
    const d = le(), lista = [['', 'Seguir o geral'], ...d.temas ?? []];
    const w = new Gtk.DropDown({model: Gtk.StringList.new(lista.map(o => o[1])),
        selected: Math.max(0, lista.findIndex(o => o[0] === (d.escolhas?.[id] ?? '')))});
    w.connect('notify::selected', () => chama('tema', lista[w.selected][0] || 'seguir', '--extensao', id));
    return w;
}
export const abreCentral = temCentral ? () => chama('central') : null;
