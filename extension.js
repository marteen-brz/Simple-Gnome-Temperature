import GObject from 'gi://GObject';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import St from 'gi://St';
import Clutter from 'gi://Clutter';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const UPDATE_INTERVAL_SECONDS = 1;
const HWMON_DIR = '/sys/class/hwmon';
const CPU_DRIVERS = ['k10temp', 'coretemp', 'zenpower'];
const CPU_LABELS = ['Tctl', 'Tdie', 'Package id 0'];

const decoder = new TextDecoder();

function readFile(path) {
    try {
        const [ok, bytes] = GLib.file_get_contents(path);
        return ok ? decoder.decode(bytes).trim() : null;
    } catch (_e) {
        return null;
    }
}

// Finds the sysfs file that holds the CPU package temperature (millidegrees C).
function findCpuSensorPath() {
    for (let i = 0; i < 32; i++) {
        const dir = `${HWMON_DIR}/hwmon${i}`;
        const name = readFile(`${dir}/name`);
        if (!name || !CPU_DRIVERS.includes(name))
            continue;

        // Prefer a sensor whose label matches the package/die temperature.
        for (let j = 1; j <= 16; j++) {
            const label = readFile(`${dir}/temp${j}_label`);
            if (label && CPU_LABELS.includes(label))
                return `${dir}/temp${j}_input`;
        }
        return `${dir}/temp1_input`;
    }
    return null;
}

const Indicator = GObject.registerClass(
class Indicator extends PanelMenu.Button {
    _init() {
        super._init(0.0, 'CPU & GPU Temperature', true);

        this._label = new St.Label({
            text: 'CPU --°C | GPU --°C',
            y_align: Clutter.ActorAlign.CENTER,
        });
        this.add_child(this._label);

        this._cpuPath = findCpuSensorPath();
        this._cancellable = new Gio.Cancellable();
        this._gpuTemp = null;
        this._gpuBusy = false;

        this._update();
        this._timeoutId = GLib.timeout_add_seconds(
            GLib.PRIORITY_DEFAULT, UPDATE_INTERVAL_SECONDS, () => {
                this._update();
                return GLib.SOURCE_CONTINUE;
            });
    }

    _readCpuTemp() {
        if (!this._cpuPath)
            return null;
        const raw = readFile(this._cpuPath);
        const value = parseInt(raw, 10);
        return Number.isNaN(value) ? null : Math.round(value / 1000);
    }

    // Async so the shell never blocks while nvidia-smi runs.
    _queryGpuTemp() {
        if (this._gpuBusy)
            return;
        this._gpuBusy = true;

        try {
            const proc = Gio.Subprocess.new(
                ['nvidia-smi', '--query-gpu=temperature.gpu',
                    '--format=csv,noheader,nounits'],
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_SILENCE);

            proc.communicate_utf8_async(null, this._cancellable, (p, res) => {
                this._gpuBusy = false;
                try {
                    const [, stdout] = p.communicate_utf8_finish(res);
                    const value = parseInt(stdout.trim().split('\n')[0], 10);
                    this._gpuTemp = Number.isNaN(value) ? null : value;
                } catch (_e) {
                    this._gpuTemp = null;
                }
            });
        } catch (_e) {
            this._gpuBusy = false;
            this._gpuTemp = null;
        }
    }

    _update() {
        this._queryGpuTemp();

        const cpu = this._readCpuTemp();
        const cpuText = cpu !== null ? `${cpu}°C` : 'N/A';
        const gpuText = this._gpuTemp !== null ? `${this._gpuTemp}°C` : 'N/A';
        this._label.set_text(`CPU ${cpuText} | GPU ${gpuText}`);

        const hot = (cpu !== null && cpu > 85) || (gpu !== null && gpu > 80);
        this._label.set_style(hot ? 'color: #ff5555;' : '');
    }

    destroy() {
        if (this._timeoutId) {
            GLib.source_remove(this._timeoutId);
            this._timeoutId = null;
        }
        this._cancellable?.cancel();
        this._cancellable = null;
        super.destroy();
    }
});

export default class CpuGpuTempExtension extends Extension {
    enable() {
        this._indicator = new Indicator();
        Main.panel.addToStatusArea(this.uuid, this._indicator);
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
    }
}
