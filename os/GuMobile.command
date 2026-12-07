#!/bin/sh
# Doppelklick im Finder startet das GuOS in einem Terminal-Fenster.
# So fragt macOS beim ersten Mal, ob das Terminal das Mikrofon benutzen darf.
exec "$(dirname "$0")/starten.sh"
