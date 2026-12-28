// SPDX-License-Identifier: MIT
// Eltob Clock. Fork do Numeric Clock (MIT, Nick Otmazgin). Troca o painel do relógio do GNOME pelo da família Eltob, com
// calendário, notificações, clima, timer e cronômetro, e desenha relógios na área de trabalho.
import Shell from 'gi://Shell';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import {WeatherClient} from 'resource:///org/gnome/shell/misc/weather.js';
import {ClockState} from './clockstate.js';
import {DesktopWidgets} from './desktopwidgets.js';
import {horaCurta, naBarra} from './hora.js';
import {Janela} from './janela.js';
import {painel} from './painel.js';
import {Tema} from './tema.js';
import {formatDuration} from './timerlogic.js';
import {ajustesDe} from './base.js';

export default class EltobClockExtension extends Extension {
    enable() {
        const s = this._settings = ajustesDe(this), dm = Main.panel.statusArea.dateMenu;
        this._tema = new Tema('eltob-clock', () => this._pinta());
        this._state = new ClockState(s);
        // o mesmo cliente de clima do GNOME: nada de rede nem de localização por conta própria
        this._client = dm?._weatherItem?._weatherClient ?? new WeatherClient();
        this._localiza();
        this._desk = new DesktopWidgets(s, this._state, this._client);
        if (!dm?.menu) {
            console.warn('[Eltob Clock] o botão do relógio do GNOME não foi encontrado; só os widgets ficam ligados');
            return;
        }
        this._dm = dm;
        this._janela = new Janela({dono: dm, id: 'eltob-clock', nome: 'Relógio', cores: this._tema.cores, contrato: () => painel(this,
            dm)});
        this._rotulo = dm._clockDisplay ?? null;
        // o GNOME escreve a hora dele no rótulo a cada minuto; a nossa entra logo em seguida
        this._rotulo?.clutter_text.connectObject('notify::text', () => this._escreve(), this);
        this._escreve();
        this._solta = this._state.connectChange(() => this._escreve());
        for (const k of ['hora-24', 'mostra-dia', 'mostra-data', 'relogio-grande', 'timer-meu', 'painel-blocos', 'painel-vao'])
            s.connectObject(`changed::${k}`, () => {
                this._escreve();
                this._pinta();
            }, this);
        s.connectObject('changed::weather-auto-location', () => this._localiza(), this);
    }

    disable() {
        this._solta?.();
        this._settings.disconnectObject(this);
        this._rotulo?.clutter_text.disconnectObject(this);
        if (this._rotulo && typeof this._dm._clock?.clock === 'string')
            this._rotulo.text = this._dm._clock.clock;
        this._janela?.destroy();
        this._desk.destroy();
        this._state.destroy();
        this._tema.destroy();
        this._janela = this._desk = this._state = this._tema = this._client = this._rotulo = this._dm = this._settings = this._solta = null;
    }

    /** O que decide como a hora aparece. */
    get gosto() {
        const s = this._settings, on = k => s.get_boolean(k);
        return {h24: on('hora-24'), dia: on('mostra-dia'), data: on('mostra-data')};
    }

    _pinta() {
        this._janela?.pinta(this._tema.cores);
        this._desk?.refaz();
    }

    _escreve() {
        if (!this._rotulo?.get_stage())
            return;
        const st = this._state, conta = st.tm.state !== 'idle' ? st.tmRemainingShown() : st.sw.running ? st.swElapsed() : null;
        const t = naBarra(new Date(), this.gosto) + (conta === null ? '' : `, ${formatDuration(conta)}`);
        if (this._rotulo.text !== t)
            this._rotulo.text = t;
    }

    copiaHora() {
        St.Clipboard.get_default().set_text(St.ClipboardType.CLIPBOARD, horaCurta(new Date(), this.gosto.h24));
        Main.notify('Relógio', 'Hora copiada');
    }

    /** Abre as configurações numa página. */
    abreAjustes(pagina = 'relogio') {
        this._settings.set_string('ajustes-pagina', pagina);
        this.openPreferences()?.catch?.(e => logError(e, 'Eltob Clock: configurações'));
    }

    /** A cidade é escolhida no aplicativo Clima, do GNOME. */
    abreClima() {
        const app = Shell.AppSystem.get_default().lookup_app('org.gnome.Weather.desktop');
        if (app)
            app.activate();
        else
            this.abreAjustes('tempo');
    }

    /** Liga a localização automática do clima do GNOME quando pedida. Desligar, só nas configurações do GNOME. */
    _localiza() {
        if (!this._settings.get_boolean('weather-auto-location'))
            return;
        try {
            // guardado: descartar logo depois de gravar pode travar o Shell (corrida do GJS com o dconf)
            this._clima ??= ajustesDe('org.gnome.shell.weather');
            if (!this._clima.get_boolean('automatic-location'))
                this._clima.set_boolean('automatic-location', true);
        } catch (e) {
            logError(e, 'Eltob Clock: localização automática');
        }
    }
}
