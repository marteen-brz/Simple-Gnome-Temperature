# CPU & GPU Temperature (GNOME Shell extension)

Shows the CPU and NVIDIA GPU temperatures in the GNOME top bar, updated every second.

```
CPU 52°C | GPU 41°C
```

## Requirements

- GNOME Shell 45 to 51
- NVIDIA proprietary driver (the GPU temperature comes from `nvidia-smi`)
- A CPU driver that exposes temperatures in `/sys/class/hwmon`: `k10temp` (AMD), `coretemp` (Intel) or `zenpower`
- `make` (`sudo dnf install make` / `sudo apt install make`)

## Install

```bash
git clone https://github.com/<your-user>/<your-repo>.git
cd <your-repo>
make install
```

The first time you install it, GNOME Shell may not see the new extension until you **log out and back in**. After that, run:

```bash
make enable
```

## Other commands

| Command          | What it does                                           |
| ---------------- | ------------------------------------------------------ |
| `make uninstall` | Disable and remove the extension                       |
| `make enable`    | Enable the extension                                   |
| `make disable`   | Disable the extension                                  |
| `make pack`      | Build a `.zip` in `dist/` (for extensions.gnome.org)   |
| `make logs`      | Follow GNOME Shell logs to debug errors                |

## Troubleshooting

- Shows `GPU N/A`: run `nvidia-smi` in a terminal. If it fails, the NVIDIA driver is not installed or not loaded.
- Shows `CPU N/A`: run `cat /sys/class/hwmon/hwmon*/name` and check that one of `k10temp`, `coretemp` or `zenpower` is listed.
- Extension does not appear: log out and back in, then `make enable`. Check errors with `make logs`.
- Your GNOME version is newer than 51: add it to `shell-version` in `metadata.json`.

## Customizing

Thresholds, colors and the update interval are in `extension.js` (`UPDATE_INTERVAL_SECONDS` at the top, and `_update()` for the label text).
