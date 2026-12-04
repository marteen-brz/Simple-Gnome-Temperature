UUID        := simple-temperature@marteen-brz
INSTALL_DIR := $(HOME)/.local/share/gnome-shell/extensions/$(UUID)
FILES       := extension.js metadata.json

.PHONY: help install uninstall enable disable pack logs

help:
	@echo "Targets:"
	@echo "  make install    Copy the extension to $(INSTALL_DIR) and try to enable it"
	@echo "  make uninstall  Disable and remove the extension"
	@echo "  make enable     Enable the extension"
	@echo "  make disable    Disable the extension"
	@echo "  make pack       Build dist/$(UUID).shell-extension.zip"
	@echo "  make logs       Follow GNOME Shell logs (to debug errors)"

install:
	@mkdir -p $(INSTALL_DIR)
	@cp $(FILES) $(INSTALL_DIR)/
	@echo "Installed to $(INSTALL_DIR)"
	@gnome-extensions enable $(UUID) 2>/dev/null \
		&& echo "Extension enabled." \
		|| echo "Could not enable yet. Log out and back in, then run: make enable"

uninstall:
	@gnome-extensions disable $(UUID) 2>/dev/null || true
	@rm -rf $(INSTALL_DIR)
	@echo "Removed $(UUID)"

enable:
	@gnome-extensions enable $(UUID)

disable:
	@gnome-extensions disable $(UUID)

pack:
	@mkdir -p dist
	@gnome-extensions pack --force --out-dir=dist .
	@echo "Built dist/$(UUID).shell-extension.zip"

logs:
	@journalctl -f -o cat /usr/bin/gnome-shell
