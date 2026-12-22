#!/bin/bash
# todo.sh carpeta_escaneos carpeta_salida fuente.woff [fechas...]
cd "$(dirname "$0")"; e=$1 s=$2 f=$3; shift 3
[ $# = 0 ] && set -- $(ls textos | sed 's/\.json//')
for d in "$@"; do echo "$d" | tr '\n' ' '; python3 rotular.py textos/$d.json $e/$d.jpg $s "n${d//-/}" $f; done
